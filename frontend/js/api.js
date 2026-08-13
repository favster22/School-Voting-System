// api.js — shared helper for talking to the backend and managing the
// logged-in session. Included on every page.

const API_BASE = ''; // same-origin, since the backend serves this frontend

const Session = {
  getToken() { return localStorage.getItem('sovs_token'); },
  getUser() {
    const raw = localStorage.getItem('sovs_user');
    return raw ? JSON.parse(raw) : null;
  },
  save(token, user) {
    localStorage.setItem('sovs_token', token);
    localStorage.setItem('sovs_user', JSON.stringify(user));
  },
  clear() {
    localStorage.removeItem('sovs_token');
    localStorage.removeItem('sovs_user');
  },
  isLoggedIn() { return !!this.getToken(); },
  // Redirects away if the wrong kind of user (or nobody) is signed in.
  requireRole(role) {
    const user = this.getUser();
    if (!this.isLoggedIn() || !user) {
      window.location.href = 'index.html';
      return null;
    }
    if (role && user.role !== role) {
      window.location.href = user.role === 'management' ? 'admin.html' : 'vote.html';
      return null;
    }
    return user;
  },
};

async function apiRequest(path, { method = 'GET', body } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = Session.getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(API_BASE + path, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try { data = await res.json(); } catch (_) { /* no body */ }

  if (!res.ok) {
    const message = (data && data.error) || 'Something went wrong. Please try again.';
    throw new Error(message);
  }
  return data;
}

function logout() {
  Session.clear();
  window.location.href = 'index.html';
}
