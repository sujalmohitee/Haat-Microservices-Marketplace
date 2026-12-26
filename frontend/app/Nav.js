'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { getAuth, setAuth } from '../lib/api';

export default function Nav() {
  const [auth, setLocal] = useState(null);
  useEffect(() => {
    const sync = () => setLocal(getAuth());
    sync();
    window.addEventListener('auth-change', sync);
    return () => window.removeEventListener('auth-change', sync);
  }, []);

  return (
    <nav className="nav">
      <Link href="/" className="logo">haat<b>.</b></Link>
      <Link href="/">Market</Link>
      {auth ? (
        <>
          <Link href="/orders">My orders</Link>
          <button className="link" onClick={() => setAuth(null)}>Log out ({auth.name})</button>
        </>
      ) : (
        <Link href="/auth">Log in</Link>
      )}
    </nav>
  );
}
