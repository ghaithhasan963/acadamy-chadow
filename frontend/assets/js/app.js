const API = 'http://localhost:5000/api';

function getToken() { return localStorage.getItem('token'); }

function showToast(message, type = 'success') {
  const old = document.querySelector('.toast');
  if (old) old.remove();
  const t = document.createElement('div');
  t.className = `toast ${type === 'error' ? 'error' : 'success'}`;
  t.textContent = message;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), 3000);
}

async function api(path, options = {}) {
  const headers = options.headers || {};
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${API}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.message || 'Request failed');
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

function statusBadge(status) {
  const map = {
    pending: 'warning',
    accepted: 'success',
    rejected: 'danger',
    completed: 'success',
    expired: 'danger'
  };
  return `<span class="badge ${map[status] || ''}">${status}</span>`;
}

function initRevealAnimations() {
  const els = document.querySelectorAll('.reveal');
  if (!els.length) return;
  const obs = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  els.forEach((el) => obs.observe(el));
}

document.addEventListener('DOMContentLoaded', initRevealAnimations);
