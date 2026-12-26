export const SPRING = process.env.NEXT_PUBLIC_SPRING_URL || 'http://localhost:8080';
export const NODE = process.env.NEXT_PUBLIC_NODE_URL || 'http://localhost:4000';

export function getAuth() {
  if (typeof window === 'undefined') return null;
  try { return JSON.parse(localStorage.getItem('auth')); } catch { return null; }
}

export function setAuth(auth) {
  if (auth) localStorage.setItem('auth', JSON.stringify(auth)); else localStorage.removeItem('auth');
  window.dispatchEvent(new Event('auth-change'));
}

export const rupees = (n) => '₹' + Number(n).toLocaleString('en-IN');

export async function api(base, path, { method = 'GET', body } = {}) {
  const auth = getAuth();
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: 'Bearer ' + auth.token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && auth) setAuth(null);
    throw new Error(data.message || data.error || `Request failed (${res.status})`);
  }
  return data;
}
