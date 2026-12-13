package com.samuellicht.atlas.ratelimit;

import java.time.Clock;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/** Counts requests in one-minute windows, per client and in total. */
class RateLimiter {

    private static final int MAX_TRACKED_CLIENTS = 10_000;

    private final Clock clock;
    private final int perClient;
    private final int total;
    private final Map<String, int[]> clients = new ConcurrentHashMap<>();
    private long currentMinute = -1;
    private int totalCount;

    RateLimiter(Clock clock, int perClient, int total) {
        this.clock = clock;
        this.perClient = perClient;
        this.total = total;
    }

    /** Returns 0 when the request may go ahead, otherwise the seconds until the next window. */
    synchronized long tryAcquire(String client) {
        long nowMillis = clock.millis();
        long minute = nowMillis / 60_000;
        if (minute != currentMinute) {
            currentMinute = minute;
            totalCount = 0;
            clients.clear();
        }
        long retryAfter = Math.max(1, 60 - (nowMillis / 1000) % 60);
        if (totalCount >= total) {
            return retryAfter;
        }
        if (clients.size() >= MAX_TRACKED_CLIENTS && !clients.containsKey(client)) {
            return retryAfter;
        }
        int[] count = clients.computeIfAbsent(client, key -> new int[1]);
        if (count[0] >= perClient) {
            return retryAfter;
        }
        count[0]++;
        totalCount++;
        return 0;
    }
}
