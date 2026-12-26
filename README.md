# Haat: microservices marketplace

Buy products, bid live and chat about each item. Two backends, each doing what it is best at:

| Service | Tech | Job |
|---|---|---|
| `spring-service` (:8080) | Spring Boot 3, Spring Security, JWT, JPA, PostgreSQL | Login, products, orders, payment, stock |
| `node-service` (:4000) | Node.js, Express, Socket.io, MongoDB | Live bidding, product chat |
| `frontend` (:3000) | Next.js 14 | Talks to both over REST and WebSockets |

```
Browser (Next.js)
   ├── REST ───────────► Spring Boot ──► PostgreSQL   (users, products, orders)
   └── Socket.io ──────► Node.js ──────► MongoDB      (bids, chat)
                              └── REST ► Spring Boot  (reads product price)
```

Spring signs the JWT. Node verifies it with the same secret, so one login works for both.

## Run it
Needs Docker.
```bash
docker compose up --build
```
Open http://localhost:3000. Six products are seeded on first start.

Without Docker: run Postgres and MongoDB locally, then
`cd spring-service && mvn spring-boot:run`, `cd node-service && npm install && npm start`, `cd frontend && npm install && npm run dev`.

## Try it
1. Register two accounts in two browsers (one normal, one private window).
2. Open the same product in both. Place bids and chat; both screens update live.
3. Buy with any card number. Use `4000 0000 0000 0002` to see a declined payment (stock stays unchanged).
4. Buy the last item from both accounts at once. Only one succeeds.

## API
Spring: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/products`, `GET /api/products/{id}`, `POST /api/products` (auth), `POST /api/orders` (auth), `GET /api/orders` (auth)
Node: `GET /api/bids/:productId`, `GET /api/chat/:productId`; Socket events `join`, `bid`, `chat`

## Design decisions (good interview answers)
- **Why two backends?** Money and stock need transactions, so Spring and PostgreSQL. Bids and chat need many fast writes and live push, so Node and MongoDB.
- **Overselling:** `OrderService.place` locks the product row (`PESSIMISTIC_WRITE`), checks stock, charges, then reduces stock in one transaction. A failed payment rolls everything back.
- **Auth across services:** Spring issues an HS256 JWT. Node verifies it during the Socket.io handshake.
- **Bid races:** bids for one product run one at a time through a per-product queue in Node. This works for a single instance. Scaling out needs a Redis lock or a conditional Mongo update.
- **Payment:** `PaymentService` is a mock. Replace `charge()` with Razorpay or Stripe.

## Known gaps (next steps)
- Tokens are stored in `localStorage`. Move to httpOnly cookies for production.
- No unit tests yet. Start with `OrderService` (stock, rollback) and bid validation.
- Anyone logged in can create products. Add an admin role.
- Change `JWT_SECRET` (set it in a `.env` file next to `docker-compose.yml`).

## Resume bullets (once you have run it and deployed it)
- Built a microservices marketplace with Spring Boot (payments, inventory) and Node.js/Socket.io (live bidding, chat), served by a Next.js frontend.
- Prevented overselling with row-level locking and transactional rollback on failed payments in PostgreSQL.
- Secured both services with one JWT flow: Spring issues tokens, Node verifies them on WebSocket connect.
- Containerised 5 services (Spring, Node, Next.js, PostgreSQL, MongoDB) with Docker Compose.
