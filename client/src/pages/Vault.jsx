import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, setToken } from '../api.js';

export default function Vault() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState({ title: '', url: '', username: '', password: '' });
  const [revealed, setRevealed] = useState(null);
  const [error, setError] = useState('');
  const nav = useNavigate();

  async function load() {
    try {
      setItems(await api.listCredentials());
    } catch (err) {
      // Session expired (auto-lock) -> back to login
      setToken(null);
      nav('/login');
    }
  }
  useEffect(() => { load(); }, []);

  async function add(e) {
    e.preventDefault();
    setError('');
    try {
      await api.addCredential(form);
      setForm({ title: '', url: '', username: '', password: '' });
      load();
    } catch (err) { setError(err.message); }
  }

  async function reveal(id) {
    const cred = await api.getCredential(id);
    setRevealed(cred);
  }

  async function generate() {
    const { password } = await api.generate({ length: 16 });
    setForm((f) => ({ ...f, password }));
  }

  function logout() {
    setToken(null);
    nav('/login');
  }

  return (
    <div className="container">
      <header>
        <h1>My Vault</h1>
        <button className="link" onClick={logout}>Lock & log out</button>
      </header>

      <section className="card">
        <h2>Add credential</h2>
        <form onSubmit={add} className="row">
          <input placeholder="Title" value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          <input placeholder="URL" value={form.url}
            onChange={(e) => setForm({ ...form, url: e.target.value })} />
          <input placeholder="Username" value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })} />
          <input placeholder="Password" value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <button type="button" onClick={generate}>Generate</button>
          <button type="submit">Save</button>
        </form>
        {error && <p className="error">{error}</p>}
      </section>

      <section className="card">
        <h2>Stored credentials</h2>
        {items.length === 0 && <p className="muted">No credentials yet.</p>}
        <ul className="list">
          {items.map((it) => (
            <li key={it.item_id}>
              <strong>{it.title}</strong> <span className="muted">{it.username}</span>
              <span className="actions">
                <button onClick={() => reveal(it.item_id)}>Reveal</button>
                <button onClick={async () => { await api.deleteCredential(it.item_id); load(); }}>
                  Delete
                </button>
              </span>
            </li>
          ))}
        </ul>
      </section>

      {revealed && (
        <div className="modal" onClick={() => setRevealed(null)}>
          <div className="card" onClick={(e) => e.stopPropagation()}>
            <h3>{revealed.title}</h3>
            <p>Username: {revealed.username}</p>
            <p>Password: <code>{revealed.password}</code></p>
            <button onClick={() => setRevealed(null)}>Close</button>
          </div>
        </div>
      )}
    </div>
  );
}
