package com.samuellicht.atlas.trips;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface TripMemberRepository extends JpaRepository<TripMember, TripMember.Key> {

    @Query("select m from TripMember m join fetch m.user where m.id.tripId = :tripId order by m.addedAt")
    List<TripMember> findByTrip(UUID tripId);
}
