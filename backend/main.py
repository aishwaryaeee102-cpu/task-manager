import os
from datetime import datetime
from typing import Optional

import psycopg
from psycopg.rows import dict_row
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

# Load DATABASE_URL from the .env file
load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")

app = FastAPI(title="Task Manager API")

# Allow the Next.js frontend (port 3000) to call this API
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------- Data shapes (what JSON goes in / comes out) ----------

class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = None


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    completed: Optional[bool] = None


class Task(BaseModel):
    id: int
    title: str
    description: Optional[str]
    completed: bool
    created_at: datetime


# ---------- Database connection ----------

def get_conn():
    return psycopg.connect(DATABASE_URL, row_factory=dict_row)


# ---------- REST endpoints ----------

# GET /tasks -> list all tasks
@app.get("/tasks", response_model=list[Task])
def list_tasks():
    with get_conn() as conn:
        return conn.execute("SELECT * FROM tasks ORDER BY id").fetchall()


# GET /tasks/{id} -> get one task
@app.get("/tasks/{task_id}", response_model=Task)
def get_task(task_id: int):
    with get_conn() as conn:
        task = conn.execute(
            "SELECT * FROM tasks WHERE id = %s", (task_id,)
        ).fetchone()
    if task is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return task


# POST /tasks -> create a task
@app.post("/tasks", response_model=Task, status_code=201)
def create_task(task: TaskCreate):
    with get_conn() as conn:
        return conn.execute(
            "INSERT INTO tasks (title, description) VALUES (%s, %s) RETURNING *",
            (task.title, task.description),
        ).fetchone()


# PUT /tasks/{id} -> edit a task or mark it complete
@app.put("/tasks/{task_id}", response_model=Task)
def update_task(task_id: int, task: TaskUpdate):
    with get_conn() as conn:
        updated = conn.execute(
            """
            UPDATE tasks
            SET title       = COALESCE(%s, title),
                description = COALESCE(%s, description),
                completed   = COALESCE(%s, completed)
            WHERE id = %s
            RETURNING *
            """,
            (task.title, task.description, task.completed, task_id),
        ).fetchone()
    if updated is None:
        raise HTTPException(status_code=404, detail="Task not found")
    return updated


# DELETE /tasks/{id} -> delete a task
@app.delete("/tasks/{task_id}", status_code=204)
def delete_task(task_id: int):
    with get_conn() as conn:
        deleted = conn.execute(
            "DELETE FROM tasks WHERE id = %s RETURNING id", (task_id,)
        ).fetchone()
    if deleted is None:
        raise HTTPException(status_code=404, detail="Task not found")