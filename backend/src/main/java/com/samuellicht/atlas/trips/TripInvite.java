package com.samuellicht.atlas.trips;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "trip_invites")
public class TripInvite {

    @Id
    private UUID id;

    @Column(name = "trip_id", nullable = false)
    private UUID tripId;

    @Column(nullable = false, unique = true)
    private String token;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TripRole role;

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    protected TripInvite() {
    }

    public TripInvite(UUID tripId, String token, TripRole role, UUID createdBy, Instant now, Instant expiresAt) {
        this.id = UUID.randomUUID();
        this.tripId = tripId;
        this.token = token;
        this.role = role;
        this.createdBy = createdBy;
        this.createdAt = now;
        this.expiresAt = expiresAt;
    }

    public boolean isExpired(Instant now) {
        return !expiresAt.isAfter(now);
    }

    public UUID getId() { return id; }
    public UUID getTripId() { return tripId; }
    public String getToken() { return token; }
    public TripRole getRole() { return role; }
    public Instant getExpiresAt() { return expiresAt; }
}
