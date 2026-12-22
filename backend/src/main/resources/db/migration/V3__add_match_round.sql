-- Add round tracking so continuous demo resets NEVER mix old completed demo balls
-- with a new innings while keeping seq strictly increasing forever.

ALTER TABLE matches ADD COLUMN current_round INT NOT NULL DEFAULT 1;
ALTER TABLE balls ADD COLUMN round_number INT NOT NULL DEFAULT 1;

CREATE INDEX idx_balls_match_round_innings_over ON balls (match_id, round_number, innings, over_number);
