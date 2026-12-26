'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { api, rupees, SPRING } from '../lib/api';

export default function Market() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(SPRING, '/api/products').then(setProducts).catch((e) => setError(e.message));
  }, []);

  return (
    <>
      <h1>What's on the market today</h1>
      <p className="lede">Buy at the listed price, or open a product to join its live bidding room and chat with other buyers.</p>
      {error && <p className="err">Could not load products: {error}. Is the Spring service running on port 8080?</p>}
      {!products && !error && <p className="empty">Loading products…</p>}
      {products?.map((p) => (
        <Link key={p.id} href={`/products/${p.id}`} className="row">
          <h2>{p.name}</h2>
          <span className="price">{rupees(p.price)}</span>
          <p>{p.description}</p>
          <span className={'stock' + (p.stock <= 2 ? ' low' : '')}>{p.stock === 0 ? 'Sold out' : `${p.stock} left`}</span>
        </Link>
      ))}
    </>
  );
}
