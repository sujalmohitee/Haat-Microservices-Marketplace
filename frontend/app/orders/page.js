'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, getAuth, rupees, SPRING } from '../../lib/api';

export default function Orders() {
  const [orders, setOrders] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!getAuth()) { setError('Log in to see your orders.'); return; }
    api(SPRING, '/api/orders').then(setOrders).catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <h1>My orders</h1>
      {error && <p className="err">{error} <Link href="/auth">Log in</Link></p>}
      {orders?.length === 0 && <p className="empty" style={{ marginTop: 20 }}>No orders yet. <Link href="/" style={{ textDecoration: 'underline' }}>Browse the market</Link></p>}
      {orders?.length > 0 && (
        <table style={{ marginTop: 24 }}>
          <thead><tr><th>Item</th><th>Qty</th><th>Total</th><th>Status</th><th>Reference</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}><td>{o.productName}</td><td>{o.quantity}</td><td>{rupees(o.total)}</td><td>{o.status}</td><td>{o.paymentRef}</td></tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
