# KRIKBUZZ LIVE — System Architecture

## 1. High-Level Architecture

```mermaid
flowchart LR
    subgraph Clients["Clients (React 19 PWA)"]
        Browser["Fan / Admin Browser"]
    end

    subgraph Edge["Gateway / Proxy"]
        Nginx["Nginx / Load Balancer\nREST + WS Upgrade"]
    end

    subgraph Cluster["Stateless Spring Boot Instances"]
        API1["Backend Instance A\nREST + WS Hub + Simulator"]
        API2["Backend Instance B\nREST + WS Hub"]
        AI["Async AI Pool (aiExecutor)\nCommentary / Q&A / Moderation"]
    end

    subgraph Data["Persistent & Distributed Layer"]
        PG[("PostgreSQL 16\nFlyway Schema")]
        Redis[("Redis 7\nPub/Sub + Rate Limiting")]
        Gemini["Google Gemini API"]
    end

    Browser <-->|"HTTPS / WSS"| Nginx
    Nginx --> API1
    Nginx --> API2
    API1 <--> PG
    API2 <--> PG
    API1 <-->|"Publish/Subscribe"| Redis
    API2 <-->|"Subscribe/Rate Limit"| Redis
    API1 --> AI
    AI -.->|"Async HTTPS"| Gemini
```

---

## 2. Database Entity-Relationship Diagram

```mermaid
erDiagram
    users ||--o{ predictions : submits
    users ||--o{ chat_messages : posts
    users ||--o{ notifications : receives
    users ||--o{ push_subscriptions : registers
    matches ||--o{ innings : contains
    matches ||--o{ balls : records
    matches ||--o{ predictions : scopes
    matches ||--o{ chat_messages : hosts
    balls ||--o| commentary : describes

    users {
        varchar id PK
        varchar name
        varchar email UK
        varchar password_hash
        varchar role
        timestamp created_at
    }
    matches {
        varchar id PK
        varchar status
        int current_innings
        int target
        int overs_limit
        int next_seq
    }
    innings {
        varchar id PK
        varchar match_id FK
        int innings_number
        int total_runs
        int wickets
        int legal_balls
        int extras
    }
    balls {
        varchar id PK
        varchar match_id FK
        int innings
        int seq UK
        int over_number
        int ball_number
        int runs_off_bat
        int extras
        int total_runs
        varchar extra_type
        boolean is_legal
        boolean is_wicket
    }
    predictions {
        varchar id PK
        varchar user_id FK
        varchar match_id FK
        int innings
        int over_number
        varchar bucket
        int actual_runs
        int points
        varchar status
    }
    chat_messages {
        varchar id PK
        varchar match_id FK
        varchar user_id FK
        varchar text
        varchar moderation_status
        timestamp created_at
    }
```

### Integrity & Sequence Guarantees
- `matches.next_seq` is allocated under a **pessimistic write lock** (`SELECT ... FOR UPDATE`) inside the delivery persistence transaction. Sequence numbers are strictly increasing and never reused across restarts.
- Unique constraints prevent duplicate email registration (`users.email`), duplicate ball sequences (`uq_balls_match_seq`), duplicate predictions (`uq_prediction_user_match_innings_over`), duplicate commentary (`commentary.ball_id`), and duplicate wicket notifications (`uq_notifications_user_event`).

---

## 3. Zero-Loss WebSocket Reconnect Protocol

```mermaid
sequenceDiagram
    participant C as Client (lastSeq=3)
    participant WS as MatchWebSocketHandler
    participant DB as PostgreSQL

    C->>WS: Connect /ws?matchId=demo&since=3
    Note over WS: 1. Subscribe session to room in REPLAYING mode
    Note over WS: Any live ball emitted now enters session buffer
    WS->>DB: SELECT * FROM balls WHERE match_id='demo' AND seq > 3 ORDER BY seq ASC
    DB-->>WS: Returns balls [4, 5, 6]
    Note over WS: Acquire per-session lock
    WS-->>C: Send historical [4, 5, 6] (lastSentSeq=6)
    Note over WS: Live ball [6, 7] buffered during query
    WS-->>C: Filter seq > 6 → Send [7] only (no dupes!)
    Note over WS: Switch session to LIVE mode & release lock
    WS-->>C: Stream future live balls [8, 9, ...]
```

---

## 4. Redis Pub/Sub Horizontal Fan-Out

1. When a ball commits on **Instance A**, `BallEventPublisher`:
   - Broadcasts immediately to local WebSocket sessions for minimal latency.
   - Publishes an envelope `{ origin: INSTANCE_ID, matchId, eventType, seq, payload }` to Redis channel `krikbuzz:match:{matchId}`.
2. **Instance B** receives the message via `RedisBallSubscriber`, checks `origin != INSTANCE_ID` to avoid duplicate sends, and broadcasts to its own connected clients.
3. Chat rate limiting uses Redis `INCR` + `EXPIRE` when `REDIS_ENABLED=true`, falling back to a synchronized in-memory sliding window when Redis is disabled locally.

---

## 5. Prediction Lifecycle

```mermaid
stateDiagram-v2
    [*] --> OPEN: Fan submits prediction before over starts
    OPEN --> LOCKED: First delivery of over begins
    OPEN --> SCORED: Over completes before lock worker
    LOCKED --> SCORED: 6th legal ball completes over
    SCORED --> [*]: Exact (+10) / Adjacent (+3) / Miss (0)
```

Scoring sums `totalRuns` (runs off bat + **all** extras) across every delivery belonging to that innings and over.

---

## 6. AI Architecture & Safety Boundaries

- **Non-blocking Commentary**: `BallService` commits -> `BallEventPublisher` broadcasts ball -> `@Async("aiExecutor") CommentaryService` invokes Gemini and publishes a separate `commentary` event.
- **Grounded Ask the Match**: Input is sanitized and screened for prompt injection. Statistical intents are answered exclusively via SQL/JPA-computed facts. Unsupported questions return `"I don't have enough verified match data to answer that question yet."`.
- **Two-Layer Chat Moderation**: Deterministic safety regex blocks hate speech, threats, harassment, and severe profanity immediately; optional Gemini classification evaluates nuanced abuse. Rejections return HTTP `422` and are never stored or broadcast.

---

## 7. Security Design

- Passwords hashed with **BCrypt**.
- Stateless **JWT** (`HMAC-SHA256`) containing `sub`, `email`, `name`, `role`.
- Signup always assigns `role="fan"` server-side; self-promotion is impossible.
- Admin endpoint `POST /api/matches/{id}/simulate` guarded by both `SecurityConfig` (`hasRole("ADMIN")`) and `@PreAuthorize("hasRole('ADMIN')")`.
- Strict CORS origin allowlist and Bean Validation on every request body.

---

## 8. Scaling to 100,000 Concurrent Fans (Trade-offs & Bottlenecks)

> Note: Load testing executed in this repository validates **50 concurrent WebSocket clients** (see `TEST_REPORT.md`). Scaling to 100,000 fans has **not** been benchmarked in this environment.

At 100,000 concurrent fans, the bottlenecks shift to:
1. **File descriptors & socket memory**: Linux kernel `ulimit`, TCP buffers, and JVM heap per connection. Mitigation: tune `fs.file-max`/epoll and run ~10–20 dedicated stateless WebSocket gateway nodes behind an L4/L7 load balancer.
2. **Fan-out CPU serialization**: Serializing JSON per client wastes CPU. Mitigation: serialize each ball packet **once** (already done in `MatchWebSocketHandler.broadcastBallJson`) and distribute over Redis Pub/Sub or Kafka/NATS.
3. **Reconnect thundering herd**: After a transient outage, 100k clients reconnecting simultaneously can spike DB reads. Mitigation: exponential backoff with jitter on clients, PostgreSQL read replicas, and caching recent ball windows (`seq` tail) in Redis.
4. **Slow LLM calls**: Bounded `aiExecutor` pool with `DiscardOldestPolicy` ensures Gemini latency never backpressures live delivery threads.
