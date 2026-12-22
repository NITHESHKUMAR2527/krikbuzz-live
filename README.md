# KRIKBUZZ LIVE

### Every Ball. Every Fan. Every Insight.

An AI-powered real-time cricket match centre combining zero-loss WebSocket delivery, grounded cricket intelligence, server-enforced over predictions, live fan chat moderation, and horizontally scalable Redis Pub/Sub distribution.
## Live Demo

- **Frontend:** https://krikbuzz-frontend.vercel.app/
- **Backend Health:** https://krikbuzz-backend-9gj0.onrender.com/actuator/health
- **GitHub:** https://github.com/RAMPRASAD040407/krikbuzz-live

---

## Core Differentiators

1. **Zero-Loss Reconnect**: Clients track `lastSeq` and reconnect to `/ws?matchId=demo&since=LAST_SEQ`. The backend subscribes and buffers live deliveries *before* reading persisted rows, replays every missed ball in ascending sequence order, drains buffered live events without duplicates, and transitions cleanly to live streaming.
2. **AI That Knows What It Knows (`Ask the Match`)**: Statistical questions follow a strict `Question → Intent Classification → DB Query → Verified Facts → (Optional Gemini Phrasing) → Answer` pipeline. Out-of-scope questions and prompt-injection attempts are safely refused.
3. **Non-Blocking AI Commentary**: Live ball packets are committed and broadcast over WebSocket *before* Gemini commentary generation runs asynchronously on a bounded thread pool (`aiExecutor`).
4. **Real-Time Fan Intelligence**: Server-locked over predictions (`0-5`, `6-10`, `11+`), exact (+10) / adjacent (+3) scoring including all extras, live leaderboard standings, and rate-limited AI-moderated chat (max 5 messages / 10 seconds; abusive content rejected with HTTP 422).
5. **Scalable Architecture**: PostgreSQL + Flyway migrations, optional Redis Pub/Sub cross-instance broadcast (with origin-ID deduplication) and distributed Redis rate limiting, containerized with Docker & Docker Compose.

---

## Technology Stack

| Layer | Stack |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, Framer Motion, TanStack Query, Zustand, Recharts, React Router, React Hook Form + Zod, Lucide Icons, PWA Service Worker |
| **Backend** | Java 21 (bytecode target), Spring Boot 3.5.3, Spring Web, Spring Security, Spring Data JPA/Hibernate, Spring Validation, Spring WebSocket, Actuator, Flyway, JJWT, BCrypt |
| **Data & Scaling** | PostgreSQL 16 (prod), H2 PostgreSQL-compatibility mode (zero-infra local dev/tests), Redis 7 (Pub/Sub + distributed rate limiting) |
| **AI** | Google Gemini REST API (`gemini-2.0-flash` configurable) with deterministic safe fallbacks for commentary, grounded Q&A, and chat moderation |
| **Testing** | JUnit 5, Spring Boot Test, REST Assured, Vitest, React Testing Library, 50-Client Node.js WebSocket Load & Reconnect Verifier |
| **DevOps** | Docker, Docker Compose, Nginx WebSocket reverse proxy, GitHub Actions CI |

---

## Project Structure

```text
KRIKBUZZ LIVE/
├── backend/                  # Spring Boot 3.5 API + WebSocket Hub + Simulator + AI Services
├── frontend/                 # React 19 + Vite + TypeScript + Tailwind v4 PWA
├── loadtest/                 # 50-client WebSocket load & zero-loss reconnect test script
├── .github/workflows/ci.yml  # GitHub Actions build & test pipeline
├── docker-compose.yml        # Full stack: PostgreSQL + Redis + Backend + Frontend
├── .env.example              # Environment variable template (no real secrets)
├── ARCHITECTURE.md           # Deep-dive system, DB, WS, AI & scaling design
├── API_DOCUMENTATION.md      # Complete REST & WebSocket contract reference
└── TEST_REPORT.md            # Actual executed test & load-test results
```

---

## Quick Start (Local Development)

### Option A — Docker Compose (Recommended Production-Parity Stack)

```bash
cp .env.example .env
# Edit .env and set strong JWT_SECRET, ADMIN_PASSWORD, and optional GEMINI_API_KEY
docker compose up --build
```

- Frontend: `http://localhost`
- Backend API: `http://localhost:8080/api/health`
- WebSocket: `ws://localhost:8080/ws?matchId=demo&since=0`
- PostgreSQL: `localhost:5432`
- Redis: `localhost:6379`

### Option B — Local Dev (Zero External DB/Redis Required)

The `dev` profile runs with H2 in PostgreSQL-compatibility mode + Flyway migrations + persistent file storage (`./data/krikbuzz`).

**Backend:**
```bash
cd backend
mvn spring-boot:run
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` and `/ws` straight to `http://localhost:8080`.

---

## Environment Variables

See `.env.example` for the full list. Key variables:

- `SPRING_PROFILES_ACTIVE` — `dev` (H2 PostgreSQL-mode) or `prod` (PostgreSQL + Redis)
- `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD` — PostgreSQL JDBC settings
- `REDIS_ENABLED`, `REDIS_HOST`, `REDIS_PORT`, `REDIS_PASSWORD` — Redis Pub/Sub & rate limiting
- `JWT_SECRET`, `JWT_EXPIRATION_MS` — HMAC-SHA256 signing key (use >= 32 bytes)
- `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` — Bootstrapped admin credentials
- `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_TIMEOUT_MS` — Google Gemini configuration
- `SIMULATOR_ENABLED`, `SIMULATOR_INTERVAL_MS` — Always-live demo match simulator (default `3000ms`)
- `CORS_ALLOWED_ORIGINS` — Comma-separated allowed origins
- `VITE_API_BASE_URL`, `VITE_WS_BASE_URL` — Public backend endpoints for frontend builds

---

## Test Accounts

- **Fan account**: Register freely via `/signup` (server always assigns `role: "fan"`).
- **Admin account**: Bootstrapped automatically on startup when `ADMIN_EMAIL` and `ADMIN_PASSWORD` are set. Required for `POST /api/matches/{id}/simulate`. (In `dev` profile only, defaults to `admin@krikbuzz.live` / override via env var in production.)

---

## Running Tests

```bash
# Backend unit + integration + WebSocket reconnect tests
cd backend && mvn test

# Frontend unit & component tests
cd frontend && npm test

# Frontend production build check
cd frontend && npm run build

# 50-client WebSocket load & reconnect test (with backend running on :8080)
node loadtest/ws-load-test.mjs http://localhost:8080 ws://localhost:8080 50 4
```

---

## Implemented vs Pending Status

| Area | Status | Notes |
|---|---|---|
| Auth (signup/login/JWT/BCrypt/RBAC) | Implemented | Admin bootstrap via env vars |
| Always-live demo match (`id="demo"`) | Implemented | 3s interval, monotonic DB seq |
| Scoreboard & legal/extras math | Implemented | Wides, no-balls, byes, leg-byes, run-outs |
| Zero-loss WS reconnect replay | Implemented | Buffered per-session replay + dedupe |
| Predictions, locking & scoring | Implemented | Pessimistic match lock + DB unique key |
| Leaderboard (match/overall/today) | Implemented | Top-3 podium + live standings |
| Fan chat + rate limit + AI moderation | Implemented | 5 msg / 10s (429), abuse rejected (422) |
| Non-blocking AI commentary | Implemented | Async Gemini + factual rule fallback |
| Grounded Ask the Match | Implemented | DB facts + refusal + injection guard |
| Redis Pub/Sub horizontal layer | Implemented | Toggleable via `REDIS_ENABLED=true` |
| PWA offline scorecard & wicket alerts | Implemented | Cached shell + stale-data warning banner |
| Docker Compose & GitHub Actions CI | Implemented | Ready for cloud deployment |
| | Public cloud deployment | Implemented | Frontend on Vercel, backend on Render, PostgreSQL on Render | 

---

## AI Usage Log

- **Ball Commentary**: `CommentaryService` invokes Gemini asynchronously using ONLY the persisted ball record (`over`, `batter`, `bowler`, `runsOffBat`, `extras`, `wicketType`, `score`). Falls back to deterministic factual templates when `GEMINI_API_KEY` is absent or times out.
- **Ask the Match**: `AskMatchService` computes exact database statistics first, passes only verified fact bullets to Gemini for phrasing (temperature `0.1`), neutralizes prompt injection, and refuses unsupported queries.
- **Chat Moderation**: `ModerationService` applies deterministic safety patterns first, then optionally confirms borderline messages via Gemini (`ALLOW` / `REJECT`) before persisting or broadcasting.
