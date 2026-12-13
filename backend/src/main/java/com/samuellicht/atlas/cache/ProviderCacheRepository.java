package com.samuellicht.atlas.cache;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;

public interface ProviderCacheRepository extends JpaRepository<ProviderCacheEntry, String> {

    @Modifying
    @Transactional
    @Query("delete from ProviderCacheEntry e where e.expiresAt < :cutoff")
    int deleteExpiredBefore(Instant cutoff);
}
