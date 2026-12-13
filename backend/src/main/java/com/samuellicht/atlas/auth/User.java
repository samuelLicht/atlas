package com.samuellicht.atlas.auth;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "users")
public class User {

    @Id
    private UUID id;

    @Column(name = "google_sub", nullable = false, unique = true)
    private String googleSub;

    private String email;

    @Column(nullable = false)
    private String name;

    @Column(name = "avatar_url")
    private String avatarUrl;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    @Column(name = "last_login_at", nullable = false)
    private Instant lastLoginAt;

    protected User() {
    }

    public User(String googleSub, String email, String name, String avatarUrl, Instant now) {
        this.id = UUID.randomUUID();
        this.googleSub = googleSub;
        this.createdAt = now;
        updateProfile(email, name, avatarUrl, now);
    }

    public void updateProfile(String email, String name, String avatarUrl, Instant now) {
        this.email = email;
        this.name = name == null || name.isBlank() ? (email != null ? email : "Viajero") : name;
        this.avatarUrl = avatarUrl;
        this.lastLoginAt = now;
    }

    public UUID getId() { return id; }
    public String getGoogleSub() { return googleSub; }
    public String getEmail() { return email; }
    public String getName() { return name; }
    public String getAvatarUrl() { return avatarUrl; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getLastLoginAt() { return lastLoginAt; }
}
