'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { api, getAuth, NODE, rupees, SPRING } from '../../../lib/api';

export default function ProductPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [auth, setLocalAuth] = useState(null);
  const [bids, setBids] = useState([]);
  const [chat, setChat] = useState([]);
  const [qty, setQty] = useState(1);
  const [card, setCard] = useState('');
  const [bidAmount, setBidAmount] = useState('');
  const [text, setText] = useState('');
  const [buy, setBuy] = useState({ msg: '', error: false, busy: false });
  const [bidError, setBidError] = useState('');
  const socket = useRef(null);
  const chatEnd = useRef(null);

  useEffect(() => {
    setLocalAuth(getAuth());
    api(SPRING, `/api/products/${id}`).then(setProduct).catch((e) => setBuy({ msg: e.message, error: true }));
    api(NODE, `/api/bids/${id}`).then(setBids).catch(() => {});
    api(NODE, `/api/chat/${id}`).then(setChat).catch(() => {});
  }, [id]);

  useEffect(() => {
    const a = getAuth();
    if (!a) return;
    const s = io(NODE, { auth: { token: a.token } });
    socket.current = s;
    s.on('connect', () => s.emit('join', Number(id)));
    s.on('bid', (b) => setBids((prev) => [b, ...prev].sort((x, y) => y.amount - x.amount).slice(0, 10)));
    s.on('chat', (m) => setChat((prev) => [...prev, m]));
    return () => s.disconnect();
  }, [id]);

  useEffect(() => { chatEnd.current?.scrollTo(0, chatEnd.current.scrollHeight); }, [chat]);

  async function purchase(e) {
    e.preventDefault();
    setBuy({ msg: '', error: false, busy: true });
    try {
      const order = await api(SPRING, '/api/orders', { method: 'POST', body: { productId: Number(id), quantity: Number(qty), cardNumber: card } });
      setBuy({ msg: `Paid ${rupees(order.total)}. Reference ${order.paymentRef}`, error: false, busy: false });
      setProduct(await api(SPRING, `/api/products/${id}`));
    } catch (err) {
      setBuy({ msg: err.message, error: true, busy: false });
    }
  }

  function placeBid(e) {
    e.preventDefault();
    setBidError('');
    socket.current?.emit('bid', { productId: Number(id), amount: Number(bidAmount) }, (res) => {
      if (res?.error) setBidError(res.error); else setBidAmount('');
    });
  }

  function send(e) {
    e.preventDefault();
    if (!text.trim()) return;
    socket.current?.emit('chat', { productId: Number(id), text });
    setText('');
  }

  if (!product) return <p className={buy.error ? 'err' : 'empty'}>{buy.msg || 'Loading…'}</p>;

  return (
    <>
      <Link href="/" className="link">← Back to market</Link>
      <h1 style={{ marginTop: 8 }}>{product.name}</h1>
      <p className="lede">{product.description}</p>

      <div className="split">
        <section>
          <div className="panel">
            <span className="big">{rupees(product.price)}</span>
            <p className={'hint'}>{product.stock === 0 ? 'Sold out' : `${product.stock} in stock`}</p>
            {auth ? (
              <form onSubmit={purchase}>
                <label htmlFor="qty">Quantity</label>
                <input id="qty" type="number" min="1" max={product.stock} value={qty} onChange={(e) => setQty(e.target.value)} />
                <label htmlFor="card">Card number</label>
                <input id="card" inputMode="numeric" placeholder="4242 4242 4242 4242" value={card} onChange={(e) => setCard(e.target.value)} />
                <p className="hint">Demo payment. Use 4000 0000 0000 0002 to see a declined card.</p>
                <p><button className="btn" disabled={buy.busy || product.stock === 0}>Pay {rupees(product.price * (Number(qty) || 1))}</button></p>
                {buy.msg && <p className={buy.error ? 'err' : 'ok'} role="status">{buy.msg}</p>}
              </form>
            ) : (
              <p><Link href="/auth" className="btn" style={{ display: 'inline-block', padding: '10px 18px', background: 'var(--green)', color: '#fff', border: '2px solid var(--ink)', fontWeight: 700 }}>Log in to buy</Link></p>
            )}
          </div>
        </section>

        <section>
          <div className="panel">
            <h2><span className="live"><i /> Live bidding</span></h2>
            {bids.length === 0 ? <p className="empty">No bids yet. Opening bid is half the listed price.</p> : (
              <ul className="bids">{bids.map((b) => (<li key={b._id}><span>{b.userName}</span><span>{rupees(b.amount)}</span></li>))}</ul>
            )}
            {auth && (
              <form onSubmit={placeBid} className="inline" style={{ marginTop: 14 }}>
                <input aria-label="Bid amount in rupees" type="number" min="1" placeholder="Your bid in ₹" value={bidAmount} onChange={(e) => setBidAmount(e.target.value)} />
                <button className="btn gold">Place bid</button>
              </form>
            )}
            {bidError && <p className="err" role="alert">{bidError}</p>}
          </div>

          <div className="panel">
            <h2>Chat about this item</h2>
            <div className="chat" ref={chatEnd} aria-live="polite">
              {chat.length === 0 && <p className="empty">Nobody has said anything yet.</p>}
              {chat.map((m) => (<p key={m._id}><b>{m.userName}</b> {m.text}</p>))}
            </div>
            {auth ? (
              <form onSubmit={send} className="inline">
                <input aria-label="Message" value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="Ask the seller or other buyers" />
                <button className="btn">Send</button>
              </form>
            ) : <p className="hint">Log in to bid and chat.</p>}
          </div>
        </section>
      </div>
    </>
  );
}
