-- One row per AI suggestion, so the daily limit survives restarts.
CREATE TABLE ai_usage (
    id      BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    used_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_ai_usage_user_time ON ai_usage (user_id, used_at);
