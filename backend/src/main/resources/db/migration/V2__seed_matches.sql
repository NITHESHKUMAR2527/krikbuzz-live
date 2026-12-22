-- Seed initial matches (always-live demo match + upcoming + completed)

INSERT INTO matches (
    id, name, tournament, venue, team_a, team_a_code, team_b, team_b_code,
    status, current_innings, batting_team, bowling_team, target, overs_limit,
    result_summary, next_seq, match_number, start_time, created_at
) VALUES
(
    'demo',
    'India vs Australia — Live Demo',
    'India AI Open Championship T20',
    'Wankhede Stadium, Mumbai',
    'India', 'IND',
    'Australia', 'AUS',
    'LIVE', 1, 'India', 'Australia', NULL, 20,
    NULL, 0, 'Match 1', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'eng-sa-2026',
    'England vs South Africa',
    'India AI Open Championship T20',
    'M. Chinnaswamy Stadium, Bengaluru',
    'England', 'ENG',
    'South Africa', 'SA',
    'UPCOMING', 1, 'England', 'South Africa', NULL, 20,
    NULL, 0, 'Match 2', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
),
(
    'nz-pak-2026',
    'New Zealand vs Pakistan',
    'India AI Open Championship T20',
    'Narendra Modi Stadium, Ahmedabad',
    'New Zealand', 'NZ',
    'Pakistan', 'PAK',
    'COMPLETED', 2, 'Pakistan', 'New Zealand', 184, 20,
    'New Zealand won by 12 runs', 0, 'Match 0', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
);

INSERT INTO innings (id, match_id, innings_number, batting_team, bowling_team, total_runs, wickets, legal_balls, extras, status)
VALUES
('inn-demo-1', 'demo', 1, 'India', 'Australia', 0, 0, 0, 0, 'IN_PROGRESS'),
('inn-demo-2', 'demo', 2, 'Australia', 'India', 0, 0, 0, 0, 'NOT_STARTED'),
('inn-eng-sa-1', 'eng-sa-2026', 1, 'England', 'South Africa', 0, 0, 0, 0, 'NOT_STARTED'),
('inn-nz-pak-1', 'nz-pak-2026', 1, 'New Zealand', 'Pakistan', 183, 6, 120, 9, 'COMPLETED'),
('inn-nz-pak-2', 'nz-pak-2026', 2, 'Pakistan', 'New Zealand', 171, 8, 120, 7, 'COMPLETED');
