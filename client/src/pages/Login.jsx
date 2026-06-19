import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, setToken } from '../api.js';

export default function Login() {
  const [mode, setMode] = useState('login'); // 'login' | 'register'
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [error, setError] = useState('');
  const nav = useNavigate();

  async function submit(e) {
    e.preventDefault();
    setError('');
    try {
      if (mode === 'register') {
        await api.register(email, pw);
      }
      const { token } = await api.login(email, pw);
      setToken(token);
      nav('/vault');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="card">
      <h1>SecureVault</h1>
      <p className="muted">{mode === 'login' ? 'Sign in to your vault' : 'Create an account'}</p>
      <form onSubmit={submit}>
        <label>Email
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>Master password
          <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} required />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit">{mode === 'login' ? 'Log in' : 'Register'}</button>
      </form>
      <button className="link" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
        {mode === 'login' ? 'Need an account? Register' : 'Have an account? Log in'}
      </button>
    </div>
  );
}
