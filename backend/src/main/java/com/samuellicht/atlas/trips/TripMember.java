package com.samuellicht.atlas.trips;

import com.samuellicht.atlas.auth.User;
import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.MapsId;
import jakarta.persistence.Table;

import java.io.Serializable;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "trip_members")
public class TripMember {

    @Embeddable
    public record Key(@Column(name = "trip_id") UUID tripId, @Column(name = "user_id") UUID userId) implements Serializable {
    }

    @EmbeddedId
    private Key id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("userId")
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private TripRole role;

    @Column(name = "added_at", nullable = false)
    private Instant addedAt;

    protected TripMember() {
    }

    public TripMember(UUID tripId, User user, TripRole role, Instant addedAt) {
        this.id = new Key(tripId, user.getId());
        this.user = user;
        this.role = role;
        this.addedAt = addedAt;
    }

    public Key getId() { return id; }
    public User getUser() { return user; }
    public TripRole getRole() { return role; }
    public Instant getAddedAt() { return addedAt; }
}
