package com.samuellicht.atlas.trips;

import com.samuellicht.atlas.auth.User;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import jakarta.persistence.Version;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "trips")
public class Trip {

    @Id
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id")
    private User owner;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private String mode;

    @Column(name = "share_token")
    private String shareToken;

    @Version
    private long version;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "trip_id", nullable = false)
    @OrderColumn(name = "position")
    private List<TripDay> days = new ArrayList<>();

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Trip() {
    }

    public Trip(User owner, String title, String mode, List<TripDay> days, Instant now) {
        this.id = UUID.randomUUID();
        this.owner = owner;
        this.createdAt = now;
        update(title, mode, days, now);
    }

    public void update(String title, String mode, List<TripDay> newDays, Instant now) {
        this.title = title;
        this.mode = mode;
        this.days.clear();
        this.days.addAll(newDays);
        this.updatedAt = now;
    }

    public int stopCount() {
        return days.stream().mapToInt(day -> day.getStops().size()).sum();
    }

    public UUID getId() { return id; }
    public User getOwner() { return owner; }
    public String getTitle() { return title; }
    public String getMode() { return mode; }
    public String getShareToken() { return shareToken; }
    public void setShareToken(String shareToken) { this.shareToken = shareToken; }
    public long getVersion() { return version; }
    public List<TripDay> getDays() { return days; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
}
