/* ============================================================
   AITUTOR — UTILS
   საერთო დამხმარე ფუნქციები: localStorage, cookies, toast-ები.
   ============================================================ */

const AITUTOR_NS = 'aitutor:';

/* ---------------- Storage (localStorage wrapper) ---------------- */
const Store = {
  get(key, fallback = null) {
    try {
      const raw = localStorage.getItem(AITUTOR_NS + key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch (e) {
      console.warn('Store.get failed for', key, e);
      return fallback;
    }
  },
  set(key, value) {
    try {
      localStorage.setItem(AITUTOR_NS + key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('Store.set failed for', key, e);
      return false;
    }
  },
  remove(key) {
    localStorage.removeItem(AITUTOR_NS + key);
  }
};

/* ---------------- Cookies (real document.cookie — for consent) ---------------- */
const Cookies = {
  set(name, value, days = 365) {
    const d = new Date();
    d.setTime(d.getTime() + days * 24 * 60 * 60 * 1000);
    document.cookie = `${name}=${encodeURIComponent(value)};expires=${d.toUTCString()};path=/;SameSite=Lax`;
  },
  get(name) {
    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
  },
  remove(name) {
    document.cookie = `${name}=;expires=Thu, 01 Jan 1970 00:00:00 UTC;path=/;`;
  }
};

/* ---------------- Toast notifications ---------------- */
function ensureToastStack() {
  let stack = document.querySelector('.toast-stack');
  if (!stack) {
    stack = document.createElement('div');
    stack.className = 'toast-stack';
    stack.setAttribute('aria-live', 'polite');
    document.body.appendChild(stack);
  }
  return stack;
}

function toast(message, type = 'default', title = '') {
  const stack = ensureToastStack();
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  const icon = { success: '✅', error: '⚠️', default: 'ℹ️' }[type] || 'ℹ️';
  el.innerHTML = `<span>${icon}</span><span>${title ? `<strong>${title}</strong><br>` : ''}${message}</span>`;
  stack.appendChild(el);
  setTimeout(() => {
    el.classList.add('is-leaving');
    setTimeout(() => el.remove(), 320);
  }, 3800);
}
window.toast = toast;

/* ---------------- Small helpers ---------------- */
function debounce(fn, wait = 200) {
  let t;
  return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
}

function qs(sel, root = document) { return root.querySelector(sel); }
function qsa(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

function escapeHtml(str = '') {
  return str.replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function initials(first = '', last = '') {
  return `${(first[0] || '').toUpperCase()}${(last[0] || '').toUpperCase()}` || 'AI';
}

function formatDate(ts) {
  return new Date(ts).toLocaleDateString('ka-GE', { year: 'numeric', month: 'long', day: 'numeric' });
}

/* ---------------- Confetti burst (quiz win / certificate) ---------------- */
function confettiBurst(count = 60) {
  const colors = ['#00e5ff', '#9d6bff', '#00ffa8', '#ffb627'];
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti';
    const size = 6 + Math.random() * 6;
    piece.style.left = Math.random() * 100 + 'vw';
    piece.style.width = size + 'px';
    piece.style.height = size * 0.4 + 'px';
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.animationDuration = 2.2 + Math.random() * 1.8 + 's';
    piece.style.animationDelay = Math.random() * 0.4 + 's';
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 4500);
  }
}
window.confettiBurst = confettiBurst;

/* ---------------- Current session helper ---------------- */
const Session = {
  get user() { return Store.get('currentUser', null); },
  set user(u) { Store.set('currentUser', u); },
  logout() { Store.remove('currentUser'); },
  isLecturer() { return this.user?.email === 'sounarbalet@gmail.com'; },
  requireAuth(redirectTo = 'index.html') {
    if (!this.user) { window.location.href = redirectTo; return false; }
    return true;
  }
};
window.Session = Session;
window.Store = Store;
window.Cookies = Cookies;
