// Thin API helper. Stores the session token in memory + sessionStorage.
const BASE = '/api';

export function getToken() {
  return sessionStorage.getItem('sv_token');
}
export function setToken(t) {
  if (t) sessionStorage.setItem('sv_token', t);
  else sessionStorage.removeItem('sv_token');
}

async function request(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

export const api = {
  register: (email, masterPassword) =>
    request('/auth/register', { method: 'POST', body: { email, masterPassword } }),
  login: (email, masterPassword) =>
    request('/auth/login', { method: 'POST', body: { email, masterPassword } }),
  listCredentials: () => request('/vault/credentials'),
  addCredential: (cred) => request('/vault/credentials', { method: 'POST', body: cred }),
  getCredential: (id) => request(`/vault/credentials/${id}`),
  deleteCredential: (id) => request(`/vault/credentials/${id}`, { method: 'DELETE' }),
  generate: (opts) => request('/vault/generate', { method: 'POST', body: opts }),
};
