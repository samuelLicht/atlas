package com.samuellicht.atlas.places.provider;

/** A place as returned by an external provider, before it is stored. */
public record ProviderPlace(
        String id,
        String kind,
        String category,
        String name,
        double lat,
        double lng,
        String countryCode,
        String country,
        String address,
        String website,
        String wikidataId,
        String imageUrl
) {
}
