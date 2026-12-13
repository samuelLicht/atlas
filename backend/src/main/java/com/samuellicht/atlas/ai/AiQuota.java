package com.samuellicht.atlas.ai;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;

/**
 * Keeps each person under a daily number of suggestions so the free quota lasts for everyone.
 * Usage is stored in the database, so the limit holds when the server sleeps or restarts.
 */
@Component
public class AiQuota {

    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final int perDay;

    public AiQuota(JdbcTemplate jdbc, Clock clock, @Value("${atlas.ai.daily-limit:15}") int perDay) {
        this.jdbc = jdbc;
        this.clock = clock;
        this.perDay = perDay;
    }

    @Transactional
    public boolean tryAcquire(UUID userId) {
        Instant now = clock.instant();
        Timestamp windowStart = Timestamp.from(now.minus(Duration.ofDays(1)));
        // Serializes concurrent requests from the same person until this transaction ends.
        jdbc.queryForObject("SELECT pg_advisory_xact_lock(hashtext(?))", Object.class, userId.toString());
        jdbc.update("DELETE FROM ai_usage WHERE user_id = ? AND used_at < ?", userId, windowStart);
        Integer used = jdbc.queryForObject("SELECT COUNT(*) FROM ai_usage WHERE user_id = ?", Integer.class, userId);
        if (used != null && used >= perDay) {
            return false;
        }
        jdbc.update("INSERT INTO ai_usage (user_id, used_at) VALUES (?, ?)", userId, Timestamp.from(now));
        return true;
    }
}
