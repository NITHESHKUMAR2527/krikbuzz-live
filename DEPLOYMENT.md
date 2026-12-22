# KRIKBUZZ LIVE — Deployment Guide & Verification Checklist

## Option 1: Docker Compose (Single VM / VPS)

```bash
cp .env.example .env
# Set strong JWT_SECRET, DATABASE_PASSWORD, ADMIN_PASSWORD, and optional GEMINI_API_KEY
docker compose up -d --build
```

Verify health:
```bash
curl http://localhost:8080/api/health
# Expected: {"status":"ok"}
```

## Option 2: Managed Cloud (Recommended for 24/7 Demo Availability)

### 1. Database & Cache
- **PostgreSQL 16**: Provision on Neon, Supabase, Render PostgreSQL, or Railway.
- **Redis 7**: Provision on Upstash Redis or Render Key Value.

### 2. Backend (Render / Railway / Fly.io using `backend/Dockerfile`)
Configure environment variables:
- `SPRING_PROFILES_ACTIVE=prod`
- `DATABASE_URL=jdbc:postgresql://<host>:<port>/<db>?sslmode=require`
- `DATABASE_USERNAME=<user>`
- `DATABASE_PASSWORD=<password>`
- `REDIS_ENABLED=true`
- `REDIS_HOST=<redis-host>`
- `REDIS_PORT=6379`
- `REDIS_PASSWORD=<redis-password>`
- `JWT_SECRET=<random-64-char-secret>`
- `ADMIN_EMAIL=<admin-email>`
- `ADMIN_PASSWORD=<strong-admin-password>`
- `GEMINI_API_KEY=<your-gemini-api-key>`
- `GEMINI_MODEL=gemini-2.0-flash`
- `SIMULATOR_ENABLED=true`
- `SIMULATOR_INTERVAL_MS=3000`
- `CORS_ALLOWED_ORIGINS=https://<your-frontend-domain>`

### 3. Frontend (Vercel / Netlify / Cloudflare Pages)
- Root directory: `frontend`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variables:
  - `VITE_API_BASE_URL=https://<your-backend-domain>`
  - `VITE_WS_BASE_URL=wss://<your-backend-domain>`
- Add SPA rewrite rule (`/* -> /index.html` with `200`).

## Public Incognito Verification Checklist

- [ ] `GET https://<backend>/api/health` returns `{"status":"ok"}`
- [ ] `GET https://<backend>/api/matches` returns match `"demo"` with status `"LIVE"`
- [ ] Open frontend in **Incognito browser** — no console errors, live score updates every ~3s
- [ ] Disconnect network briefly and reconnect — missed balls replay with zero gaps/duplicates
- [ ] Signup creates a `fan` account; duplicate email returns `409`
- [ ] Fan cannot call `POST /api/matches/demo/simulate` (`403`)
- [ ] Admin JWT can call `POST /api/matches/demo/simulate` (`200`)
- [ ] Prediction submits before over starts, locks once over starts (`409`), scores on completion
- [ ] Chat rejects abusive message (`422`) and 6th message in 10s (`429`)
- [ ] `Ask the Match` answers statistical questions accurately and refuses unknown questions
