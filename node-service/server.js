// Real-time service: live bidding + per-product chat over Socket.io, stored in MongoDB.
// Verifies the same JWTs the Spring service issues, and asks Spring for a product's price.
const express = require('express');
const http = require('http');
const cors = require('cors');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const { Server } = require('socket.io');

const {
  PORT = 4000,
  MONGO_URL = 'mongodb://localhost:27017/marketplace',
  JWT_SECRET = 'dev-secret-change-me-dev-secret-change-me',
  SPRING_URL = 'http://localhost:8080',
  CORS_ORIGIN = 'http://localhost:3000',
} = process.env;

const opts = { timestamps: true };
const Bid = mongoose.model('Bid', new mongoose.Schema(
  { productId: { type: Number, index: true }, userId: Number, userName: String, amount: Number }, opts));
const Message = mongoose.model('Message', new mongoose.Schema(
  { productId: { type: Number, index: true }, userId: Number, userName: String, text: String }, opts));

const app = express();
app.use(cors({ origin: CORS_ORIGIN }));
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: CORS_ORIGIN } });

// One bid at a time per product, so two simultaneous bids can't both win.
// (Single instance only. Use a Redis lock or a Mongo conditional update to scale out.)
const locks = new Map();
function withLock(key, fn) {
  const prev = locks.get(key) || Promise.resolve();
  const next = prev.then(() => fn());
  locks.set(key, next.catch(() => {}));
  return next;
}

async function listPrice(productId) {
  const res = await fetch(`${SPRING_URL}/api/products/${productId}`);
  return res.ok ? Number((await res.json()).price) : null;
}

app.get('/health', (_req, res) => res.json({ status: 'UP' }));

app.get('/api/bids/:productId', async (req, res) => {
  const bids = await Bid.find({ productId: Number(req.params.productId) }).sort({ amount: -1 }).limit(10);
  res.json(bids);
});

app.get('/api/chat/:productId', async (req, res) => {
  const msgs = await Message.find({ productId: Number(req.params.productId) }).sort({ createdAt: -1 }).limit(50);
  res.json(msgs.reverse());
});

io.use((socket, next) => {
  try {
    const p = jwt.verify(socket.handshake.auth.token, JWT_SECRET, { algorithms: ['HS256'] });
    socket.user = { id: Number(p.sub), name: p.name };
    next();
  } catch {
    next(new Error('unauthorized'));
  }
});

io.on('connection', (socket) => {
  const room = (id) => `product:${Number(id)}`;

  socket.on('join', (productId) => socket.join(room(productId)));

  // Bid rules: first bid must be at least 50% of the list price, each next bid must beat the top bid.
  socket.on('bid', async ({ productId, amount } = {}, ack = () => {}) => {
    try {
      const result = await withLock(room(productId), async () => {
        amount = Number(amount);
        if (!Number.isFinite(amount) || amount <= 0) return { error: 'Enter a valid amount' };
        const price = await listPrice(productId);
        if (price === null) return { error: 'Product not found' };
        const top = await Bid.findOne({ productId: Number(productId) }).sort({ amount: -1 });
        const minimum = top ? top.amount + 1 : Math.ceil(price * 0.5);
        if (amount < minimum) return { error: `Bid at least ₹${minimum.toLocaleString('en-IN')}` };
        const bid = await Bid.create({ productId: Number(productId), userId: socket.user.id, userName: socket.user.name, amount });
        io.to(room(productId)).emit('bid', bid);
        return { ok: true };
      });
      ack(result);
    } catch (err) {
      console.error(err);
      ack({ error: 'Could not place bid. Try again' });
    }
  });

  socket.on('chat', async ({ productId, text } = {}) => {
    const clean = String(text || '').trim().slice(0, 500);
    if (!clean) return;
    const msg = await Message.create({ productId: Number(productId), userId: socket.user.id, userName: socket.user.name, text: clean });
    io.to(room(productId)).emit('chat', msg);
  });
});

mongoose.connect(MONGO_URL).then(() => {
  server.listen(PORT, () => console.log(`node-service on :${PORT}`));
}).catch((err) => { console.error('Mongo connection failed', err.message); process.exit(1); });
