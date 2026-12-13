package com.samuellicht.atlas.places;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PlaceRepository extends JpaRepository<Place, UUID> {

    Optional<Place> findByExternalId(String externalId);

    List<Place> findByExternalIdIn(List<String> externalIds);

    /** Expired places, most viewed first, so the scheduled refresh spends its quota where it matters. */
    @Query("select p from Place p where p.expiresAt < :now order by p.viewCount desc")
    List<Place> findExpired(Instant now, Pageable pageable);
}
