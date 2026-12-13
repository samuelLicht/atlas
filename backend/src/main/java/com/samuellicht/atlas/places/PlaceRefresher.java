package com.samuellicht.atlas.places;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Clock;
import java.util.List;
import java.util.UUID;

/**
 * Keeps stored places up to date: refreshes a place in the background when someone opens it after
 * it expired, and refreshes the most viewed expired places on a schedule.
 */
@Component
public class PlaceRefresher {

    private static final Logger log = LoggerFactory.getLogger(PlaceRefresher.class);

    private final PlaceRepository repository;
    private final PlaceFetcher fetcher;
    private final TransactionTemplate transactions;
    private final Clock clock;
    private final int batchSize;

    public PlaceRefresher(PlaceRepository repository, PlaceFetcher fetcher, TransactionTemplate transactions, Clock clock,
                          @org.springframework.beans.factory.annotation.Value("${atlas.refresh.batch-size:25}") int batchSize) {
        this.repository = repository;
        this.fetcher = fetcher;
        this.transactions = transactions;
        this.clock = clock;
        this.batchSize = batchSize;
    }

    @Async
    public void refreshInBackground(UUID placeId, String lang) {
        refresh(placeId, lang);
    }

    @Scheduled(cron = "${atlas.refresh.cron:0 0 * * * *}")
    public void refreshExpired() {
        List<Place> expired = repository.findExpired(clock.instant(), PageRequest.of(0, batchSize));
        int refreshed = 0;
        for (Place place : expired) {
            if (refresh(place.getId(), "es")) {
                refreshed++;
            }
        }
        if (!expired.isEmpty()) {
            log.info("Refreshed {} of {} expired places", refreshed, expired.size());
        }
    }

    boolean refresh(UUID placeId, String lang) {
        try {
            transactions.executeWithoutResult(status -> repository.findById(placeId).ifPresent(place -> {
                fetcher.fill(place, lang);
                repository.save(place);
            }));
            return true;
        } catch (RuntimeException ex) {
            log.warn("Could not refresh place {}: {}", placeId, ex.getMessage());
            return false;
        }
    }
}
