package com.samuellicht.atlas.ai;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/** Keeps each person under a daily number of suggestions so the free quota lasts for everyone. */
@Component
public class AiQuota {

    private final Map<UUID, Deque<Instant>> usage = new ConcurrentHashMap<>();
    private final Clock clock;
    private final int perDay;

    public AiQuota(Clock clock, @Value("${atlas.ai.daily-limit:15}") int perDay) {
        this.clock = clock;
        this.perDay = perDay;
    }

    public boolean tryAcquire(UUID userId) {
        Instant now = clock.instant();
        Instant windowStart = now.minus(Duration.ofDays(1));
        Deque<Instant> calls = usage.computeIfAbsent(userId, id -> new ArrayDeque<>());
        synchronized (calls) {
            while (!calls.isEmpty() && calls.peekFirst().isBefore(windowStart)) {
                calls.pollFirst();
            }
            if (calls.size() >= perDay) {
                return false;
            }
            calls.addLast(now);
            return true;
        }
    }
}
