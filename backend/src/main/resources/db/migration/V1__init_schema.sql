-- KRIKBUZZ LIVE Initial Schema (PostgreSQL & H2 PostgreSQL-mode compatible)

CREATE TABLE users (
    id VARCHAR(36) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL DEFAULT 'fan',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE matches (
    id VARCHAR(64) PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    tournament VARCHAR(200) NOT NULL,
    venue VARCHAR(200) NOT NULL,
    team_a VARCHAR(120) NOT NULL,
    team_a_code VARCHAR(10) NOT NULL,
    team_b VARCHAR(120) NOT NULL,
    team_b_code VARCHAR(10) NOT NULL,
    status VARCHAR(30) NOT NULL,
    current_innings INT NOT NULL DEFAULT 1,
    batting_team VARCHAR(120) NOT NULL,
    bowling_team VARCHAR(120) NOT NULL,
    target INT,
    overs_limit INT NOT NULL DEFAULT 20,
    result_summary VARCHAR(400),
    next_seq INT NOT NULL DEFAULT 0,
    match_number VARCHAR(50),
    start_time TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE TABLE innings (
    id VARCHAR(36) PRIMARY KEY,
    match_id VARCHAR(64) NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    innings_number INT NOT NULL,
    batting_team VARCHAR(120) NOT NULL,
    bowling_team VARCHAR(120) NOT NULL,
    total_runs INT NOT NULL DEFAULT 0,
    wickets INT NOT NULL DEFAULT 0,
    legal_balls INT NOT NULL DEFAULT 0,
    extras INT NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL,
    summary_json TEXT,
    CONSTRAINT uq_innings_match_num UNIQUE (match_id, innings_number)
);

CREATE TABLE balls (
    id VARCHAR(36) PRIMARY KEY,
    match_id VARCHAR(64) NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    innings INT NOT NULL,
    seq INT NOT NULL,
    over_number INT NOT NULL,
    ball_number INT NOT NULL,
    batter VARCHAR(120) NOT NULL,
    non_striker VARCHAR(120) NOT NULL,
    bowler VARCHAR(120) NOT NULL,
    runs_off_bat INT NOT NULL DEFAULT 0,
    extras INT NOT NULL DEFAULT 0,
    total_runs INT NOT NULL DEFAULT 0,
    extra_type VARCHAR(20),
    is_legal BOOLEAN NOT NULL DEFAULT TRUE,
    is_wicket BOOLEAN NOT NULL DEFAULT FALSE,
    wicket_type VARCHAR(60),
    dismissed_batter VARCHAR(120),
    event_tag VARCHAR(24) NOT NULL,
    commentary_status VARCHAR(24) NOT NULL DEFAULT 'PENDING',
    commentary_text TEXT,
    score_runs INT NOT NULL DEFAULT 0,
    score_wickets INT NOT NULL DEFAULT 0,
    score_legal_balls INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_balls_match_seq UNIQUE (match_id, seq)
);

CREATE INDEX idx_balls_match_seq ON balls (match_id, seq);
CREATE INDEX idx_balls_match_innings_over ON balls (match_id, innings, over_number);

CREATE TABLE commentary (
    id VARCHAR(36) PRIMARY KEY,
    ball_id VARCHAR(36) NOT NULL UNIQUE REFERENCES balls(id) ON DELETE CASCADE,
    match_id VARCHAR(64) NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    seq INT NOT NULL,
    text TEXT NOT NULL,
    status VARCHAR(24) NOT NULL,
    source VARCHAR(32) NOT NULL,
    generated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_commentary_match_seq ON commentary (match_id, seq);

CREATE TABLE predictions (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    match_id VARCHAR(64) NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    innings INT NOT NULL,
    over_number INT NOT NULL,
    bucket VARCHAR(10) NOT NULL,
    actual_runs INT,
    actual_bucket VARCHAR(10),
    points INT NOT NULL DEFAULT 0,
    status VARCHAR(24) NOT NULL DEFAULT 'OPEN',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    scored_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT uq_prediction_user_match_innings_over UNIQUE (user_id, match_id, innings, over_number)
);

CREATE INDEX idx_predictions_match_status ON predictions (match_id, status);
CREATE INDEX idx_predictions_match_innings_over ON predictions (match_id, innings, over_number);
CREATE INDEX idx_predictions_user ON predictions (user_id);

CREATE TABLE chat_messages (
    id VARCHAR(36) PRIMARY KEY,
    match_id VARCHAR(64) NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_name VARCHAR(120) NOT NULL,
    text VARCHAR(1000) NOT NULL,
    moderation_status VARCHAR(24) NOT NULL DEFAULT 'APPROVED',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX idx_chat_match_created ON chat_messages (match_id, created_at);

CREATE TABLE notifications (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) REFERENCES users(id) ON DELETE CASCADE,
    match_id VARCHAR(64) NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    event_key VARCHAR(120) NOT NULL,
    type VARCHAR(30) NOT NULL,
    message VARCHAR(500) NOT NULL,
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_notifications_user_event UNIQUE (user_id, event_key)
);

CREATE INDEX idx_notifications_user_created ON notifications (user_id, created_at);

CREATE TABLE push_subscriptions (
    id VARCHAR(36) PRIMARY KEY,
    user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    match_id VARCHAR(64) NOT NULL REFERENCES matches(id) ON DELETE CASCADE,
    endpoint VARCHAR(1000),
    p256dh VARCHAR(500),
    auth_key VARCHAR(500),
    wickets_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_push_user_match UNIQUE (user_id, match_id)
);
