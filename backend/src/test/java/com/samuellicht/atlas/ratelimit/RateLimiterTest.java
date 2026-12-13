package com.samuellicht.atlas.ratelimit;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class RateLimiterTest {

    private static final Instant START = Instant.parse("2026-12-13T10:00:15Z");

    @Test
    void limitsEachClientPerMinute() {
        RateLimiter limiter = new RateLimiter(Clock.fixed(START, ZoneOffset.UTC), 2, 100);

        assertThat(limiter.tryAcquire("a")).isZero();
        assertThat(limiter.tryAcquire("a")).isZero();
        assertThat(limiter.tryAcquire("a")).isEqualTo(45);
        assertThat(limiter.tryAcquire("b")).isZero();
    }

    @Test
    void limitsEveryoneTogether() {
        RateLimiter limiter = new RateLimiter(Clock.fixed(START, ZoneOffset.UTC), 10, 2);

        assertThat(limiter.tryAcquire("a")).isZero();
        assertThat(limiter.tryAcquire("b")).isZero();
        assertThat(limiter.tryAcquire("c")).isPositive();
    }

    @Test
    void startsOverEachMinute() {
        MutableClock clock = new MutableClock(START);
        RateLimiter limiter = new RateLimiter(clock, 1, 100);

        assertThat(limiter.tryAcquire("a")).isZero();
        assertThat(limiter.tryAcquire("a")).isPositive();
        clock.now = START.plusSeconds(60);
        assertThat(limiter.tryAcquire("a")).isZero();
    }

    private static final class MutableClock extends Clock {
        private Instant now;

        MutableClock(Instant now) {
            this.now = now;
        }

        @Override
        public ZoneOffset getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(java.time.ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }
}
