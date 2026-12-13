package com.samuellicht.atlas.cache;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;

@Entity
@Table(name = "provider_cache")
public class ProviderCacheEntry {

    @Id
    @Column(name = "cache_key", length = 512)
    private String key;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(nullable = false, columnDefinition = "jsonb")
    private String payload;

    @Column(name = "fetched_at", nullable = false)
    private Instant fetchedAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    protected ProviderCacheEntry() {
    }

    public ProviderCacheEntry(String key, String payload, Instant fetchedAt, Instant expiresAt) {
        this.key = key;
        this.payload = payload;
        this.fetchedAt = fetchedAt;
        this.expiresAt = expiresAt;
    }

    public String getKey() {
        return key;
    }

    public String getPayload() {
        return payload;
    }

    public Instant getFetchedAt() {
        return fetchedAt;
    }

    public Instant getExpiresAt() {
        return expiresAt;
    }

    public void update(String payload, Instant fetchedAt, Instant expiresAt) {
        this.payload = payload;
        this.fetchedAt = fetchedAt;
        this.expiresAt = expiresAt;
    }
}
