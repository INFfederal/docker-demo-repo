import { useEffect, useState } from "react";

// The browser calls the backend through the port Docker publishes on your machine.
const API = import.meta.env.VITE_API_URL || "http://localhost:8000";

export default function App() {
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [health, setHealth] = useState(null);
  const [error, setError] = useState("");

  async function request(path, options) {
    const res = await fetch(`${API}${path}`, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return res.status === 204 ? null : res.json();
  }

  async function load() {
    try {
      const [list, status] = await Promise.all([
        request("/api/tasks"),
        request("/api/health"),
      ]);
      setTasks(list);
      setHealth(status);
      setError("");
    } catch {
      setHealth(null);
      setError("Can't reach the backend. Is the backend container running?");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function addTask(e) {
    e.preventDefault();
    if (!title.trim()) return;
    await request("/api/tasks", {
      method: "POST",
      body: JSON.stringify({ title }),
    });
    setTitle("");
    load();
  }

  async function toggle(id) {
    await request(`/api/tasks/${id}`, { method: "PATCH" });
    load();
  }

  async function remove(id) {
    await request(`/api/tasks/${id}`, { method: "DELETE" });
    load();
  }

  const open = tasks.filter((t) => !t.done).length;

  return (
    <main className="page">
      <header className="head">
        <h1>Dockyard</h1>
        <p className="sub">
          {tasks.length === 0
            ? "Nothing loaded yet."
            : `${open} open, ${tasks.length - open} done`}
        </p>
      </header>

      <section className={`stack ${health ? "up" : "down"}`} aria-live="polite">
        <div className="layer">
          <span className="layer-name">Frontend</span>
          <span className="layer-val">React, served by Vite</span>
        </div>
        <div className="layer">
          <span className="layer-name">Backend</span>
          <span className="layer-val">
            {health ? `container ${health.container}` : "not responding"}
          </span>
        </div>
        <div className="layer">
          <span className="layer-name">Database</span>
          <span className="layer-val">
            {health ? `Postgres ${health.database}` : "unknown"}
          </span>
        </div>
      </section>

      {error && <p className="error" role="alert">{error}</p>}

      <form className="add" onSubmit={addTask}>
        <label htmlFor="title" className="sr">Task title</label>
        <input
          id="title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add a task"
          autoComplete="off"
        />
        <button type="submit">Add task</button>
      </form>

      {tasks.length === 0 && !error ? (
        <p className="empty">No tasks yet. Add one above, then restart the containers to see it persist.</p>
      ) : (
        <ul className="list">
          {tasks.map((t) => (
            <li key={t.id} className={t.done ? "done" : ""}>
              <label>
                <input
                  type="checkbox"
                  checked={t.done}
                  onChange={() => toggle(t.id)}
                />
                <span>{t.title}</span>
              </label>
              <button className="del" onClick={() => remove(t.id)} aria-label={`Delete ${t.title}`}>
                Delete
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
