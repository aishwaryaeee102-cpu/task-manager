"use client";

import { useEffect, useState } from "react";

const API_URL = "http://127.0.0.1:8000";

export default function Home() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [error, setError] = useState("");

  // Helper: send a request to the FastAPI backend and return the JSON
  async function request(path, options = {}) {
    try {
      const res = await fetch(`${API_URL}${path}`, {
        headers: { "Content-Type": "application/json" },
        ...options,
      });
      if (!res.ok) throw new Error(`Request failed: ${res.status}`);
      setError("");
      return res.status === 204 ? true : await res.json();
    } catch (err) {
      setError("Something went wrong. Is the backend running?");
      return null;
    }
  }

  // GET /tasks
  async function loadTasks() {
    const data = await request("/tasks");
    if (data) setTasks(data);
  }

  // Load tasks once when the page opens
  useEffect(() => {
    loadTasks();
  }, []);

  // POST /tasks
  async function addTask(e) {
    e.preventDefault();
    if (!title.trim()) return;
    const created = await request("/tasks", {
      method: "POST",
      body: JSON.stringify({ title: title.trim(), description: description.trim() }),
    });
    if (created) {
      setTitle("");
      setDescription("");
      loadTasks();
    }
  }

  // PUT /tasks/{id}  (mark complete / not complete)
  async function toggleComplete(task) {
    await request(`/tasks/${task.id}`, {
      method: "PUT",
      body: JSON.stringify({ completed: !task.completed }),
    });
    loadTasks();
  }

  // DELETE /tasks/{id}
  async function deleteTask(id) {
    await request(`/tasks/${id}`, { method: "DELETE" });
    loadTasks();
  }

  function startEdit(task) {
    setEditingId(task.id);
    setEditTitle(task.title);
    setEditDescription(task.description || "");
  }

  // PUT /tasks/{id}  (edit title / description)
  async function saveEdit(id) {
    if (!editTitle.trim()) return;
    await request(`/tasks/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        title: editTitle.trim(),
        description: editDescription.trim(),
      }),
    });
    setEditingId(null);
    loadTasks();
  }

  return (
    <main className="container">
      <h1>Task Manager</h1>

      <form onSubmit={addTask} className="task-form">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Task title"
          maxLength={200}
          required
        />
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Description (optional)"
        />
        <button type="submit">Add Task</button>
      </form>

      {error && <p className="error">{error}</p>}

      {tasks.length === 0 && !error && (
        <p className="empty">No tasks yet. Add one above!</p>
      )}

      <ul className="task-list">
        {tasks.map((task) => (
          <li key={task.id} className={task.completed ? "task done" : "task"}>
            {editingId === task.id ? (
              <div className="edit-form">
                <input
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  maxLength={200}
                />
                <input
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  placeholder="Description (optional)"
                />
                <div className="actions">
                  <button onClick={() => saveEdit(task.id)}>Save</button>
                  <button className="secondary" onClick={() => setEditingId(null)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              <>
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => toggleComplete(task)}
                />
                <div className="task-text">
                  <strong>{task.title}</strong>
                  {task.description && <p>{task.description}</p>}
                </div>
                <div className="actions">
                  <button className="secondary" onClick={() => startEdit(task)}>
                    Edit
                  </button>
                  <button className="danger" onClick={() => deleteTask(task.id)}>
                    Delete
                  </button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </main>
  );
}