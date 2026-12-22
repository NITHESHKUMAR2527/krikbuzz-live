# KRIKBUZZ LIVE — API Documentation

Base URL (local): `http://localhost:8080`

Authenticated endpoints require header:
```http
Authorization: Bearer <JWT_TOKEN>
```

---

## 1. Health Check
`GET /api/health` (Public)

**Response `200 OK`:**
```json
{ "status": "ok" }
```

---

## 2. Signup
`POST /api/auth/signup` (Public)

**Request:**
```json
{ "email": "fan@example.com", "password": "SecurePass123!", "name": "Cricket Fan" }
```

**Response `201 Created`:**
```json
{
  "token": "eyJhbGciOi...",
  "user": { "id": "uuid", "name": "Cricket Fan", "email": "fan@example.com", "role": "fan" }
}
```
Returns `409 Conflict` if email already exists.

---

## 3. Login
`POST /api/auth/login` (Public)

**Request:**
```json
{ "email": "fan@example.com", "password": "SecurePass123!" }
```

**Response `200 OK`:** `{ "token": "...", "user": { ... } }` (`401` on invalid credentials).

---

## 4. List Matches
`GET /api/matches` (Public)

Returns all matches including the always-live demo match with `id: "demo"`.

## 5. Match Detail
`GET /api/matches/{id}` (Public)

Returns full live scorecard, batting/bowling tables, partnership, fall of wickets, win probability estimate, last over summary, and online fan count.

---

## 6. Ball Catch-Up History
`GET /api/matches/{id}/balls?since={seq}` (Public)

**Response `200 OK`:**
```json
{ "balls": [ { "type": "ball", "seq": 1, "overLabel": "0.1", "batter": "...", "bowler": "...", "scoreRuns": 4, "scoreWickets": 0 } ] }
```
Returns every ball with `seq > since`, strictly ascending.

---

## 7. Real-Time WebSocket
`WS /ws?matchId=demo&since=0`

Server emits JSON frames:
- `connected`: `{ "type": "connected", "matchId": "demo", "since": 0, "onlineCount": 1 }`
- `ball`: `{ "type": "ball", "seq": 1, "innings": 1, "overNumber": 0, "ballNumber": 1, "overLabel": "0.1", "scoreRuns": 4, "scoreWickets": 0, "scoreOvers": "0.1", "runRate": 24.0, ... }`
- `commentary`: `{ "type": "commentary", "ballId": "...", "seq": 1, "text": "...", "status": "READY", "source": "gemini|rule-engine" }`
- `chat`: `{ "type": "chat", "id": "...", "userName": "...", "text": "...", "createdAt": "..." }`
- `presence`: `{ "type": "presence", "matchId": "demo", "onlineCount": 12 }`
- `leaderboard_updated`: `{ "type": "leaderboard_updated", "matchId": "demo", "innings": 1, "over": 1 }`
- Client may send `{ "type": "ping" }` and receives `{ "type": "pong", "ts": ... }`.

---

## 8. Submit Over Prediction
`POST /api/matches/{id}/predictions` (Auth Required)

**Request:**
```json
{ "innings": 1, "over": 5, "bucket": "6-10" }
```
Allowed buckets: `"0-5"`, `"6-10"`, `"11+"`.
- `201 Created` on success.
- `400 Bad Request` for invalid bucket/over.
- `409 Conflict` if duplicate prediction or over has already started (server-side lock).

---

## 9. Leaderboard
- `GET /api/matches/{id}/leaderboard` (Public; includes `currentUser` when JWT supplied)
- `GET /api/leaderboard?scope=overall|today|match&matchId=demo`

---

## 10. Live Fan Chat
- `GET /api/matches/{id}/chat?limit=50` (Public)
- `POST /api/matches/{id}/chat` (Auth Required)

**Request:**
```json
{ "text": "What a brilliant six!" }
```
- `201 Created` with persisted message.
- `422 Unprocessable Entity` if moderation rejects abusive content (never persisted or broadcast).
- `429 Too Many Requests` if exceeding 5 messages per 10 seconds per user.

---

## 11. Ask the Match (Grounded AI Q&A)
`POST /api/matches/{id}/ask` (Public)

**Request:**
```json
{ "question": "Who is the top scorer?" }
```

**Response `200 OK`:**
```json
{
  "answer": "Rohit Sharma is the top scorer with 24 runs off 6 balls...",
  "intent": "TOP_SCORER",
  "grounded": true,
  "refused": false,
  "facts": ["Batting team: India", "Top scorer: Rohit Sharma (24 runs off 6 balls, SR 400.0)"],
  "source": "verified-engine"
}
```

---

## 12. Admin Simulation Trigger
`POST /api/matches/{id}/simulate` (**Admin JWT Required** — `401` if unauthenticated, `403` for fans)

**Request (optional body):**
```json
{ "action": "FOUR", "count": 1 }
```
Supported actions: `AUTO`, `FOUR`, `SIX`, `WICKET`, `WIDE`, `NO_BALL`.

---

## 13. Additional Endpoints
- `GET /api/auth/me` (Auth) — User profile, prediction stats, accuracy, achievements.
- `GET /api/matches/{id}/insights` (Public) — AI Cricket Lab data (run-rate trend, Manhattan overs, win probability estimate, highlights).
- `GET /api/matches/{id}/commentary?limit=50` (Public) — Stored commentary history.
- `GET /api/matches/{id}/predictions/me` (Auth) — User's predictions for a match.
- `GET /api/notifications`, `POST /api/notifications/subscribe`, `POST /api/notifications/{id}/read` (Auth) — Wicket notifications.
