package com.samuellicht.atlas.places;

import com.samuellicht.atlas.places.provider.GeoapifyClient;
import com.samuellicht.atlas.places.provider.ProviderPlace;
import com.samuellicht.atlas.places.provider.WikidataClient;
import com.samuellicht.atlas.places.provider.WikidataEntity;
import com.samuellicht.atlas.places.provider.WikipediaClient;
import com.samuellicht.atlas.places.provider.WikipediaSummary;
import com.samuellicht.atlas.common.NotFoundException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

/** Builds or refreshes a stored place from the external providers. */
@Component
public class PlaceFetcher {

    private static final Logger log = LoggerFactory.getLogger(PlaceFetcher.class);

    static final Duration POI_TTL = Duration.ofDays(14);
    static final Duration AREA_TTL = Duration.ofDays(30);

    private final GeoapifyClient geoapify;
    private final WikidataClient wikidata;
    private final WikipediaClient wikipedia;
    private final Clock clock;

    public PlaceFetcher(GeoapifyClient geoapify, WikidataClient wikidata, WikipediaClient wikipedia, Clock clock) {
        this.geoapify = geoapify;
        this.wikidata = wikidata;
        this.wikipedia = wikipedia;
        this.clock = clock;
    }

    public static boolean isSupportedId(String id) {
        return id != null && (id.startsWith(WikidataClient.ID_PREFIX) || id.startsWith(GeoapifyClient.ID_PREFIX));
    }

    /** Fills the place with fresh data. Throws {@link NotFoundException} when no provider knows the id. */
    public void fill(Place place, String lang) {
        String id = place.getExternalId();
        if (id.startsWith(WikidataClient.ID_PREFIX)) {
            String qid = id.substring(WikidataClient.ID_PREFIX.length());
            WikidataEntity entity = wikidata.entity(qid)
                    .filter(e -> e.lat() != null)
                    .orElseThrow(() -> new NotFoundException("Lugar no encontrado: " + id));
            place.setSource("wikidata");
            place.setWikidataId(entity.id());
            place.setLocation(entity.lat(), entity.lng());
            place.setKind(entity.kind());
            place.setName(firstNonBlank(entity.labels().get(lang), entity.labels().get("en"), entity.labels().get("es"), entity.id()));
            applyWikidata(place, entity);
        } else if (id.startsWith(GeoapifyClient.ID_PREFIX)) {
            String placeId = id.substring(GeoapifyClient.ID_PREFIX.length());
            ProviderPlace provided = geoapify.details(placeId, lang)
                    .orElseThrow(() -> new NotFoundException("Lugar no encontrado: " + id));
            place.setSource("openstreetmap");
            place.setKind(provided.kind());
            place.setCategory(provided.category());
            place.setName(firstNonBlank(provided.name(), provided.address(), "?"));
            place.setLocation(provided.lat(), provided.lng());
            place.setCountryCode(provided.countryCode());
            place.setCountry(provided.country());
            place.setAddress(provided.address());
            place.setWebsite(provided.website());
            if (provided.imageUrl() != null) {
                place.setImageUrl(provided.imageUrl());
            }
            if (provided.wikidataId() != null) {
                place.setWikidataId(provided.wikidataId());
                try {
                    wikidata.entity(provided.wikidataId()).ifPresent(entity -> applyWikidata(place, entity));
                } catch (RuntimeException ex) {
                    log.warn("Could not enrich {} with Wikidata: {}", id, ex.getMessage());
                }
            }
        } else {
            throw new NotFoundException("Identificador de lugar no válido: " + id);
        }
        Instant now = clock.instant();
        place.markFetched(now, now.plus("poi".equals(place.getKind()) ? POI_TTL : AREA_TTL));
    }

    private void applyWikidata(Place place, WikidataEntity entity) {
        Map<String, String> names = new HashMap<>(place.getNames());
        names.putAll(entity.labels());
        place.setNames(names);
        if (entity.population() != null) {
            place.setPopulation(entity.population());
        }
        if (entity.countryCode() != null) {
            place.setCountryCode(entity.countryCode());
        }

        Map<String, String> summaries = new HashMap<>();
        Map<String, String> wikipediaUrls = new HashMap<>();
        String thumbnail = null;
        for (Map.Entry<String, String> title : entity.wikipediaTitles().entrySet()) {
            Optional<WikipediaSummary> summary = safeSummary(title.getKey(), title.getValue());
            if (summary.isPresent()) {
                if (summary.get().extract() != null) {
                    summaries.put(title.getKey(), summary.get().extract());
                }
                if (summary.get().pageUrl() != null) {
                    wikipediaUrls.put(title.getKey(), summary.get().pageUrl());
                }
                if (thumbnail == null) {
                    thumbnail = summary.get().thumbnailUrl();
                }
            }
        }
        for (String lang : entity.descriptions().keySet()) {
            summaries.putIfAbsent(lang, capitalize(entity.descriptions().get(lang)));
        }
        place.setSummaries(summaries);
        place.setWikipediaUrls(wikipediaUrls);

        Map<String, String> wikivoyageUrls = new HashMap<>();
        entity.wikivoyageTitles().forEach((lang, title) ->
                wikivoyageUrls.put(lang, "https://" + lang + ".wikivoyage.org/wiki/" + title.replace(' ', '_')));
        place.setWikivoyageUrls(wikivoyageUrls);

        String image = firstNonBlank(thumbnail, entity.imageUrl(), place.getImageUrl());
        place.setImageUrl(image);
    }

    private Optional<WikipediaSummary> safeSummary(String lang, String title) {
        try {
            return wikipedia.summary(lang, title);
        } catch (RuntimeException ex) {
            log.warn("Wikipedia summary failed for {}:{}: {}", lang, title, ex.getMessage());
            return Optional.empty();
        }
    }

    private static String capitalize(String text) {
        return text == null || text.isEmpty() ? text : Character.toUpperCase(text.charAt(0)) + text.substring(1);
    }

    private static String firstNonBlank(String... values) {
        for (String value : values) {
            if (value != null && !value.isBlank()) {
                return value;
            }
        }
        return null;
    }
}
