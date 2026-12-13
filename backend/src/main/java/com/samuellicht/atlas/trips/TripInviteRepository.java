package com.samuellicht.atlas.trips;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;
import java.util.UUID;

public interface TripInviteRepository extends JpaRepository<TripInvite, UUID> {

    Optional<TripInvite> findByToken(String token);
}
