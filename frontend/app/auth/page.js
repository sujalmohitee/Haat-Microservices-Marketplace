'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { api, setAuth, SPRING } from '../../lib/api';

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const body = mode === 'login' ? { email: form.email, password: form.password } : form;
      setAuth(await api(SPRING, `/api/auth/${mode}`, { method: 'POST', body }));
      router.push('/');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div style={{ maxWidth: 420 }}>
      <h1>{mode === 'login' ? 'Log in' : 'Create your account'}</h1>
      <form onSubmit={submit} className="panel" style={{ marginTop: 24 }}>
        {mode === 'register' && (<><label htmlFor="name">Name</label><input id="name" value={form.name} onChange={set('name')} required /></>)}
        <label htmlFor="email">Email</label>
        <input id="email" type="email" value={form.email} onChange={set('email')} required />
        <label htmlFor="password">Password</label>
        <input id="password" type="password" minLength={6} value={form.password} onChange={set('password')} required />
        {error && <p className="err" role="alert">{error}</p>}
        <p><button className="btn" disabled={busy}>{mode === 'login' ? 'Log in' : 'Create account'}</button></p>
        <button type="button" className="link" onClick={() => { setMode(mode === 'login' ? 'register' : 'login'); setError(''); }}>
          {mode === 'login' ? 'New here? Create an account' : 'Already registered? Log in'}
        </button>
      </form>
    </div>
  );
}
