-- 1. Users table
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) DEFAULT 'fan',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Matches table
CREATE TABLE IF NOT EXISTS matches (
    id VARCHAR(50) PRIMARY KEY,
    team_a VARCHAR(100) NOT NULL,
    team_b VARCHAR(100) NOT NULL,
    status VARCHAR(20) DEFAULT 'live',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. Balls table
CREATE TABLE IF NOT EXISTS balls (
    id SERIAL PRIMARY KEY,
    match_id VARCHAR(50) REFERENCES matches(id),
    seq INTEGER NOT NULL,
    innings INTEGER NOT NULL,
    over_number INTEGER NOT NULL,
    ball_number INTEGER NOT NULL,
    runs INTEGER NOT NULL DEFAULT 0,
    wickets INTEGER NOT NULL DEFAULT 0,
    is_legal BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(match_id, seq)
);

-- 4. Predictions table
CREATE TABLE IF NOT EXISTS predictions (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    match_id VARCHAR(50) REFERENCES matches(id),
    innings INTEGER NOT NULL,
    over_number INTEGER NOT NULL,
    bucket VARCHAR(10) NOT NULL,
    points INTEGER DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(user_id, match_id, innings, over_number)
);

-- 5. Chat messages table
CREATE TABLE IF NOT EXISTS chat_messages (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    match_id VARCHAR(50) REFERENCES matches(id),
    message TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_balls_match_seq
ON balls(match_id, seq);

CREATE INDEX IF NOT EXISTS idx_predictions_match
ON predictions(match_id);

CREATE INDEX IF NOT EXISTS idx_chat_match
ON chat_messages(match_id, created_at);
CREATE TABLE IF NOT EXISTS match_commentary (
    id SERIAL PRIMARY KEY,
    match_id VARCHAR(50) REFERENCES matches(id),
    ball_seq INTEGER NOT NULL,
    commentary TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(match_id, ball_seq)
);