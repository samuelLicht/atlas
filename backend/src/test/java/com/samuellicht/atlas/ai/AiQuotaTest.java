package com.samuellicht.atlas.ai;

import com.samuellicht.atlas.auth.User;
import com.samuellicht.atlas.auth.UserService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
class AiQuotaTest {

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private UserService users;

    @Test
    void keepsTheLimitAfterARestartAndFreesItADayLater() {
        User user = users.signIn("google-quota-" + UUID.randomUUID(), null, "Samuel", null);
        Instant now = Instant.parse("2026-12-13T10:00:00Z");
        AiQuota quota = new AiQuota(jdbc, Clock.fixed(now, ZoneOffset.UTC), 2);

        assertThat(quota.tryAcquire(user.getId())).isTrue();
        assertThat(quota.tryAcquire(user.getId())).isTrue();
        assertThat(quota.tryAcquire(user.getId())).isFalse();

        AiQuota afterRestart = new AiQuota(jdbc, Clock.fixed(now.plusSeconds(3600), ZoneOffset.UTC), 2);
        assertThat(afterRestart.tryAcquire(user.getId())).isFalse();

        AiQuota nextDay = new AiQuota(jdbc, Clock.fixed(now.plusSeconds(86_401), ZoneOffset.UTC), 2);
        assertThat(nextDay.tryAcquire(user.getId())).isTrue();
    }
}
