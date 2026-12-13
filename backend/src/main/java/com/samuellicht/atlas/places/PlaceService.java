package com.samuellicht.atlas.places;

import com.fasterxml.jackson.databind.JavaType;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.samuellicht.atlas.cache.ProviderCache;
import com.samuellicht.atlas.common.NotFoundException;
import com.samuellicht.atlas.places.PlaceDtos.PlaceCard;
import com.samuellicht.atlas.places.PlaceDtos.PlaceSummary;
import com.samuellicht.atlas.places.provider.GeoapifyClient;
import com.samuellicht.atlas.places.provider.ProviderPlace;
import com.samuellicht.atlas.places.provider.WikidataClient;
import com.samuellicht.atlas.places.provider.WikidataEntity;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
public class PlaceService {

    public static final Set<String> LANGUAGES = Set.of("es", "en");

    /** Points of interest worth visiting, using Geoapify category names. */
    static final String DEFAULT_CATEGORIES = String.join(",",
            "tourism.attraction", "tourism.sights", "entertainment.museum", "entertainment.culture",
            "heritage", "natural", "national_park", "leisure.park", "beach");

    private static final Duration SEARCH_TTL = Duration.ofDays(7);
    private static final Duration REVERSE_TTL = Duration.ofDays(30);
    private static final Duration NEARBY_TTL = Duration.ofDays(14);

    private final PlaceRepository repository;
    private final PlaceFetcher fetcher;
    private final PlaceRefresher refresher;
    private final ProviderCache cache;
    private final GeoapifyClient geoapify;
    private final WikidataClient wikidata;
    private final Clock clock;
    private final JavaType summaryListType;
    private final JavaType providerPlaceType;

    public PlaceService(PlaceRepository repository, PlaceFetcher fetcher, PlaceRefresher refresher, ProviderCache cache,
                        GeoapifyClient geoapify, WikidataClient wikidata, Clock clock, ObjectMapper objectMapper) {
        this.repository = repository;
        this.fetcher = fetcher;
        this.refresher = refresher;
        this.cache = cache;
        this.geoapify = geoapify;
        this.wikidata = wikidata;
        this.clock = clock;
        this.summaryListType = objectMapper.getTypeFactory().constructCollectionType(List.class, PlaceSummary.class);
        this.providerPlaceType = objectMapper.constructType(ProviderPlace.class);
    }

    public static String normalizeLang(String lang) {
        return lang != null && LANGUAGES.contains(lang) ? lang : "es";
    }

    public List<PlaceSummary> search(String query, String lang, Double biasLat, Double biasLng) {
        String text = query == null ? "" : query.trim();
        if (text.length() < 2) {
            return List.of();
        }
        String language = normalizeLang(lang);
        String bias = biasLat != null && biasLng != null ? round(biasLat, 0) + "," + round(biasLng, 0) : "-";
        String key = "search:" + language + ":" + bias + ":" + text.toLowerCase(Locale.ROOT);
        return cache.getOrFetch(key, SEARCH_TTL, summaryListType, () -> {
            if (geoapify.enabled()) {
                return geoapify.autocomplete(text, language, biasLat, biasLng).stream().map(PlaceService::toSummary).toList();
            }
            return wikidata.search(text, language, 8).stream().map(entity -> toSummary(entity, language)).toList();
        });
    }

    /** What is at a point of the map. The zoom decides whether we answer with a country, a city or a nearby place. */
    @Transactional
    public PlaceCard reverse(double lat, double lng, double zoom, String lang) {
        validateCoordinates(lat, lng);
        String language = normalizeLang(lang);
        String type = zoom < 4.5 ? "country" : zoom < 10 ? "city" : "amenity";
        String key = "reverse:" + type + ":" + round(lat, 3) + ":" + round(lng, 3) + ":" + language;
        ProviderPlace place = cache.getOrFetch(key, REVERSE_TTL, providerPlaceType,
                () -> geoapify.reverse(lat, lng, type, language)
                        .orElseThrow(() -> new NotFoundException("No hay ningún lugar conocido en ese punto")));
        return card(place.id(), language);
    }

    public List<PlaceSummary> nearby(double lat, double lng, int radiusMeters, String categories, String lang) {
        validateCoordinates(lat, lng);
        String language = normalizeLang(lang);
        int radius = Math.max(500, Math.min(radiusMeters, 20_000));
        String cats = categories == null || categories.isBlank() ? DEFAULT_CATEGORIES : categories;
        String key = "nearby:" + language + ":" + round(lat, 2) + ":" + round(lng, 2) + ":" + radius + ":" + cats;
        return cache.getOrFetch(key, NEARBY_TTL, summaryListType,
                () -> geoapify.nearby(lat, lng, radius, cats, language, 40).stream().map(PlaceService::toSummary).toList());
    }

    @Transactional
    public PlaceCard card(String externalId, String lang) {
        if (!PlaceFetcher.isSupportedId(externalId)) {
            throw new IllegalArgumentException("Identificador de lugar no válido");
        }
        String language = normalizeLang(lang);
        Place place = repository.findByExternalId(externalId).orElse(null);
        if (place == null) {
            place = new Place(externalId);
            fetcher.fill(place, language);
        } else if (place.isExpired(clock.instant())) {
            refresher.refreshInBackground(place.getId(), language);
        }
        place.recordView();
        repository.save(place);
        return toCard(place, language);
    }

    /** Cards for several places at once, fetching only the ones not stored yet. */
    @Transactional
    public List<PlaceCard> cards(List<String> externalIds, String lang) {
        List<PlaceCard> result = new ArrayList<>();
        for (String id : externalIds) {
            result.add(card(id, lang));
        }
        return result;
    }

    static PlaceCard toCard(Place place, String lang) {
        String other = "es".equals(lang) ? "en" : "es";
        List<String> sources = new ArrayList<>();
        if ("openstreetmap".equals(place.getSource())) {
            sources.add("OpenStreetMap");
        }
        if (place.getWikidataId() != null) {
            sources.add("Wikidata");
        }
        if (!place.getWikipediaUrls().isEmpty()) {
            sources.add("Wikipedia");
        }
        return new PlaceCard(
                place.getExternalId(),
                pick(place.getNames(), lang, other, place.getName()),
                place.getKind(),
                place.getCategory(),
                place.getLat(),
                place.getLng(),
                place.getCountryCode(),
                place.getCountry(),
                place.getPopulation(),
                pick(place.getSummaries(), lang, other, null),
                place.getImageUrl(),
                place.getAddress(),
                place.getWebsite(),
                pick(place.getWikipediaUrls(), lang, other, null),
                pick(place.getWikivoyageUrls(), lang, other, null),
                sources,
                place.getFetchedAt());
    }

    private static String pick(java.util.Map<String, String> values, String lang, String fallbackLang, String fallback) {
        String value = values.get(lang);
        if (value == null) {
            value = values.get(fallbackLang);
        }
        return value != null ? value : fallback;
    }

    static PlaceSummary toSummary(ProviderPlace place) {
        String subtitle = place.address() != null && !place.address().equals(place.name()) ? place.address() : place.country();
        return new PlaceSummary(place.id(), place.name() != null ? place.name() : place.address(), place.kind(),
                place.category(), place.lat(), place.lng(), subtitle);
    }

    static PlaceSummary toSummary(WikidataEntity entity, String lang) {
        String name = entity.labels().getOrDefault(lang, entity.labels().getOrDefault("en", entity.id()));
        String description = entity.descriptions().getOrDefault(lang, entity.descriptions().get("en"));
        return new PlaceSummary(WikidataClient.ID_PREFIX + entity.id(), name, entity.kind(), null,
                entity.lat(), entity.lng(), description);
    }

    private static void validateCoordinates(double lat, double lng) {
        if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
            throw new IllegalArgumentException("Coordenadas fuera de rango");
        }
    }

    private static String round(double value, int decimals) {
        return String.format(Locale.ROOT, "%." + decimals + "f", value);
    }
}
