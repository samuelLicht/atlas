package com.samuellicht.atlas.places.provider;

import java.util.Map;

public record WikidataEntity(
        String id,
        String kind,
        Map<String, String> labels,
        Map<String, String> descriptions,
        Double lat,
        Double lng,
        Long population,
        String imageUrl,
        String countryCode,
        Map<String, String> wikipediaTitles,
        Map<String, String> wikivoyageTitles
) {
}
