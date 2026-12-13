package com.samuellicht.atlas.places;

import java.time.Instant;
import java.util.List;

public final class PlaceDtos {

    private PlaceDtos() {
    }

    /** Light result for search lists and map markers. */
    public record PlaceSummary(
            String id,
            String name,
            String kind,
            String category,
            double lat,
            double lng,
            String subtitle
    ) {
    }

    /** Full card shown when the user opens a place. */
    public record PlaceCard(
            String id,
            String name,
            String kind,
            String category,
            double lat,
            double lng,
            String countryCode,
            String country,
            Long population,
            String summary,
            String imageUrl,
            String address,
            String website,
            String wikipediaUrl,
            String wikivoyageUrl,
            List<String> sources,
            Instant updatedAt
    ) {
    }
}
