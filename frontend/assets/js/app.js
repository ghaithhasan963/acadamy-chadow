const API = 'http://localhost:5000/api';

function getToken() {
  return localStorage.getItem('token');
}

function showToast(message, type = 'success') {
  const old = document.querySelector('.toast');
  if (old) old.remove();
  const div = document.createElement('div');
  div.className = `toast ${type === 'error' ? 'error' : 'success'}`;
  div.textContent = message;
  document.body.appendChild(div);
  setTimeout(() => div.remove(), 3000);
}

async function api(path, options = {}) {
  const headers = options.headers || {};
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API}${path}`, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || 'فشل في تنفيذ الطلب');
  return data;
}

function protectPage(role) {
  const token = getToken();
  const currentRole = localStorage.getItem('role');
  if (!token) return (location.href = '/login.html');
  if (role && role !== currentRole) return (location.href = '/login.html');
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('role');
  location.href = '/login.html';
}

async function markNotificationRead(id) {
  try {
    await api(`/notifications/${id}/read`, { method: 'PUT' });
  } catch {
    // ignore
  }
}
