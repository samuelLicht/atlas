package com.samuellicht.atlas.trips;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TripRepository extends JpaRepository<Trip, UUID> {

    Optional<Trip> findByShareToken(String shareToken);

    @Query("""
            select t from Trip t join fetch t.owner o
            where o.id = :userId
               or exists (select 1 from TripMember m where m.id.tripId = t.id and m.id.userId = :userId)
            order by t.updatedAt desc""")
    List<Trip> findVisibleTo(UUID userId);
}
