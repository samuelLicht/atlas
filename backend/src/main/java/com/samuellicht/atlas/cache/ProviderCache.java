package com.samuellicht.atlas.cache;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JavaType;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.function.Supplier;

/**
 * Stores responses from external providers in the database with an expiry date. When a value has
 * expired the provider is asked again; if the provider fails, the stale value is still served.
 */
@Component
public class ProviderCache {

    private static final Logger log = LoggerFactory.getLogger(ProviderCache.class);
    private static final Duration GRACE_BEFORE_DELETE = Duration.ofDays(30);

    private final ProviderCacheRepository repository;
    private final ObjectMapper objectMapper;
    private final Clock clock;

    public ProviderCache(ProviderCacheRepository repository, ObjectMapper objectMapper, Clock clock) {
        this.repository = repository;
        this.objectMapper = objectMapper;
        this.clock = clock;
    }

    public <T> T getOrFetch(String key, Duration ttl, Class<T> type, Supplier<T> fetcher) {
        return getOrFetch(key, ttl, objectMapper.constructType(type), fetcher);
    }

    public <T> T getOrFetch(String key, Duration ttl, JavaType type, Supplier<T> fetcher) {
        Instant now = clock.instant();
        Optional<ProviderCacheEntry> cached = repository.findById(key);
        if (cached.isPresent() && cached.get().getExpiresAt().isAfter(now)) {
            return read(cached.get(), type);
        }
        try {
            T fresh = fetcher.get();
            store(key, fresh, ttl, now);
            return fresh;
        } catch (RuntimeException ex) {
            if (cached.isPresent()) {
                log.warn("Provider failed for {}, serving stale value: {}", key, ex.getMessage());
                return read(cached.get(), type);
            }
            throw ex;
        }
    }

    private <T> void store(String key, T value, Duration ttl, Instant now) {
        String json = write(value);
        ProviderCacheEntry entry = repository.findById(key)
                .map(existing -> {
                    existing.update(json, now, now.plus(ttl));
                    return existing;
                })
                .orElseGet(() -> new ProviderCacheEntry(key, json, now, now.plus(ttl)));
        repository.save(entry);
    }

    private <T> T read(ProviderCacheEntry entry, JavaType type) {
        try {
            return objectMapper.readValue(entry.getPayload(), type);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Corrupted cache entry " + entry.getKey(), ex);
        }
    }

    private String write(Object value) {
        try {
            return objectMapper.writeValueAsString(value);
        } catch (JsonProcessingException ex) {
            throw new IllegalStateException("Cannot serialize cache value", ex);
        }
    }

    /** Removes entries that expired long ago, once a day. */
    @Scheduled(cron = "${atlas.cache.cleanup-cron:0 30 3 * * *}")
    public void cleanup() {
        int deleted = repository.deleteExpiredBefore(clock.instant().minus(GRACE_BEFORE_DELETE));
        if (deleted > 0) {
            log.info("Removed {} expired provider cache entries", deleted);
        }
    }
}
