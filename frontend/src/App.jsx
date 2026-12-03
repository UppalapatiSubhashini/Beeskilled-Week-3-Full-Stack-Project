import { useEffect, useState } from "react";
import "./App.css";

const API = "http://localhost:5003";

function App() {
  const [token, setToken] = useState(localStorage.getItem("token") || "");
  const [register, setRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [tasks, setTasks] = useState([]);
  const [title, setTitle] = useState("");
  const [filter, setFilter] = useState("all");
  const [image, setImage] = useState("");
  const [message, setMessage] = useState("");

  const headers = { Authorization: `Bearer ${token}` };

  async function loadTasks() {
    const res = await fetch(`${API}/tasks`, { headers });
    if (res.ok) setTasks(await res.json());
  }

  useEffect(() => {
    if (token) loadTasks();
  }, [token]);

  async function handleAuth(e) {
    e.preventDefault();
    const url = register ? "/register" : "/login";
    const body = register
      ? { name, email, password }
      : { email, password };

    try {
      const res = await fetch(API + url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Request failed");

      if (register) {
        setMessage("Registered! Please log in.");
        setRegister(false);
      } else {
        localStorage.setItem("token", data.token);
        setToken(data.token);
      }
    } catch (err) {
      setMessage(err.message);
    }
  }

  async function addTask(e) {
    e.preventDefault();
    if (!title.trim()) return;
    await fetch(`${API}/tasks`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ title })
    });
    setTitle("");
    loadTasks();
  }

  async function updateTask(task) {
    await fetch(`${API}/tasks/${task._id}`, {
      method: "PUT",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ completed: !task.completed })
    });
    loadTasks();
  }

  async function deleteTask(id) {
    await fetch(`${API}/tasks/${id}`, {
      method: "DELETE",
      headers
    });
    loadTasks();
  }

  async function uploadImage(e) {
    const file = e.target.files[0];
    if (!file) return;
    const data = new FormData();
    data.append("image", file);

    const res = await fetch(`${API}/upload`, {
      method: "POST",
      headers,
      body: data
    });
    const result = await res.json();
    if (res.ok) setImage(API + result.image);
    else setMessage(result.message || "Upload failed");
  }

  function logout() {
    localStorage.removeItem("token");
    setToken("");
    setTasks([]);
    setImage("");
  }

  const filtered = tasks.filter(task =>
    filter === "all" ? true :
    filter === "completed" ? task.completed : !task.completed
  );

  if (!token) {
    return (
      <main className="container">
        <h1>Task Manager</h1>
        <h2>{register ? "Create Account" : "Login"}</h2>
        <form onSubmit={handleAuth}>
          {register && (
            <input placeholder="Name" value={name}
              onChange={e => setName(e.target.value)} required />
          )}
          <input type="email" placeholder="Email" value={email}
            onChange={e => setEmail(e.target.value)} required />
          <input type="password" placeholder="Password" value={password}
            onChange={e => setPassword(e.target.value)} required />
          <button>{register ? "Register" : "Login"}</button>
        </form>
        <p>{message}</p>
        <button onClick={() => setRegister(!register)}>
          {register ? "Go to Login" : "Create Account"}
        </button>
      </main>
    );
  }

  return (
    <main className="container">
      <h1>My Task Manager</h1>
      <button onClick={logout}>Logout</button>

      <form onSubmit={addTask}>
        <input placeholder="Enter a task..." value={title}
          onChange={e => setTitle(e.target.value)} />
        <button>Add Task</button>
      </form>

      <h3>Filter Tasks</h3>
      <select value={filter} onChange={e => setFilter(e.target.value)}>
        <option value="all">All</option>
        <option value="pending">Pending</option>
        <option value="completed">Completed</option>
      </select>

      {filtered.map(task => (
        <div className="task" key={task._id}>
          <span>{task.title} {task.completed ? "✓" : ""}</span>
          <button onClick={() => updateTask(task)}>
            {task.completed ? "Undo" : "Complete"}
          </button>
          <button onClick={() => deleteTask(task._id)}>Delete</button>
        </div>
      ))}

      <h2>Upload Image</h2>
      <input type="file" accept="image/*" onChange={uploadImage} />
      {image && <img src={image} alt="Uploaded preview" width="200" />}
      <p>{message}</p>
    </main>
  );
}

export default App;