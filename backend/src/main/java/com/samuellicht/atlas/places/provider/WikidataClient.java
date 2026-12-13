package com.samuellicht.atlas.places.provider;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

/** Wikidata: open (CC0) facts about countries, cities, towns and landmarks. No API key needed. */
@Component
public class WikidataClient {

    public static final String ID_PREFIX = "wd:";
    private static final String BASE_URL = "https://www.wikidata.org";
    static final List<String> LANGUAGES = List.of("es", "en");

    private static final Set<String> COUNTRY = Set.of("Q6256", "Q3624078", "Q7275", "Q112099");
    private static final Set<String> REGION = Set.of("Q10864048", "Q107390", "Q34876", "Q82794");
    private static final Set<String> CITY = Set.of("Q515", "Q1549591", "Q1637706", "Q5119", "Q200250", "Q1093829", "Q2264924");
    private static final Set<String> TOWN = Set.of("Q3957", "Q15127012", "Q2039348");
    private static final Set<String> VILLAGE = Set.of("Q532", "Q5084", "Q486972");
    private static final Set<String> NATURE = Set.of("Q23442", "Q8502", "Q46169", "Q8072", "Q23397", "Q4022", "Q40080");

    private final RestClient rest;

    public WikidataClient(RestClient.Builder builder) {
        this.rest = builder.build();
    }

    public Optional<WikidataEntity> entity(String qid) {
        List<WikidataEntity> found = entities(List.of(qid));
        return found.stream().findFirst();
    }

    public List<WikidataEntity> entities(List<String> qids) {
        if (qids.isEmpty()) {
            return List.of();
        }
        String ids = String.join("|", qids);
        JsonNode body = get("/w/api.php?action=wbgetentities&format=json&props=labels%7Cdescriptions%7Cclaims%7Csitelinks"
                + "&languages=es%7Cen&ids=" + encode(ids));
        List<WikidataEntity> result = new ArrayList<>();
        for (String qid : qids) {
            JsonNode node = body.path("entities").path(qid);
            if (!node.isMissingNode() && !node.has("missing")) {
                result.add(parseEntity(node));
            }
        }
        return result;
    }

    /** Searches items by name and keeps only those that have coordinates. */
    public List<WikidataEntity> search(String text, String lang, int limit) {
        JsonNode body = get("/w/api.php?action=wbsearchentities&format=json&type=item&limit=" + limit
                + "&language=" + lang + "&uselang=" + lang + "&search=" + encode(text));
        List<String> ids = new ArrayList<>();
        for (JsonNode item : body.path("search")) {
            ids.add(item.path("id").asText());
        }
        return entities(ids).stream().filter(entity -> entity.lat() != null).toList();
    }

    private JsonNode get(String path) {
        try {
            JsonNode body = rest.get().uri(URI.create(BASE_URL + path)).retrieve().body(JsonNode.class);
            if (body == null) {
                throw new ProviderUnavailableException("Wikidata devolvió una respuesta vacía");
            }
            return body;
        } catch (RestClientException ex) {
            throw new ProviderUnavailableException("Wikidata no respondió", ex);
        }
    }

    static WikidataEntity parseEntity(JsonNode node) {
        Map<String, String> labels = new HashMap<>();
        Map<String, String> descriptions = new HashMap<>();
        Map<String, String> wikipedia = new HashMap<>();
        Map<String, String> wikivoyage = new HashMap<>();
        for (String lang : LANGUAGES) {
            putIfPresent(labels, lang, node.path("labels").path(lang).path("value"));
            putIfPresent(descriptions, lang, node.path("descriptions").path(lang).path("value"));
            putIfPresent(wikipedia, lang, node.path("sitelinks").path(lang + "wiki").path("title"));
            putIfPresent(wikivoyage, lang, node.path("sitelinks").path(lang + "wikivoyage").path("title"));
        }
        JsonNode claims = node.path("claims");
        JsonNode coordinates = firstValue(claims, "P625");
        Double lat = coordinates.has("latitude") ? coordinates.path("latitude").asDouble() : null;
        Double lng = coordinates.has("longitude") ? coordinates.path("longitude").asDouble() : null;

        Long population = null;
        JsonNode populationValue = firstValue(claims, "P1082");
        if (populationValue.has("amount")) {
            population = (long) Double.parseDouble(populationValue.path("amount").asText().replace("+", ""));
        }

        String imageUrl = null;
        JsonNode image = firstValue(claims, "P18");
        if (image.isTextual()) {
            imageUrl = "https://commons.wikimedia.org/wiki/Special:FilePath/"
                    + encode(image.asText().replace(' ', '_')) + "?width=960";
        }

        JsonNode isoCode = firstValue(claims, "P297");
        String countryCode = isoCode.isTextual() ? isoCode.asText() : null;

        return new WikidataEntity(
                node.path("id").asText(),
                kindFromInstances(claims.path("P31")),
                labels,
                descriptions,
                lat,
                lng,
                population,
                imageUrl,
                countryCode,
                wikipedia,
                wikivoyage);
    }

    static String kindFromInstances(JsonNode instanceClaims) {
        Set<String> instances = new java.util.HashSet<>();
        for (JsonNode claim : instanceClaims) {
            JsonNode value = claim.path("mainsnak").path("datavalue").path("value").path("id");
            if (value.isTextual()) {
                instances.add(value.asText());
            }
        }
        if (instances.stream().anyMatch(COUNTRY::contains)) return "country";
        if (instances.stream().anyMatch(CITY::contains)) return "city";
        if (instances.stream().anyMatch(TOWN::contains)) return "town";
        if (instances.stream().anyMatch(VILLAGE::contains)) return "village";
        if (instances.stream().anyMatch(REGION::contains)) return "region";
        if (instances.stream().anyMatch(NATURE::contains)) return "nature";
        return "place";
    }

    private static JsonNode firstValue(JsonNode claims, String property) {
        JsonNode list = claims.path(property);
        if (!list.isArray()) {
            return com.fasterxml.jackson.databind.node.MissingNode.getInstance();
        }
        for (JsonNode claim : list) {
            if (!"deprecated".equals(claim.path("rank").asText())) {
                return claim.path("mainsnak").path("datavalue").path("value");
            }
        }
        return com.fasterxml.jackson.databind.node.MissingNode.getInstance();
    }

    private static void putIfPresent(Map<String, String> target, String key, JsonNode value) {
        if (value.isTextual() && !value.asText().isBlank()) {
            target.put(key, value.asText());
        }
    }

    private static String encode(String value) {
        return URLEncoder.encode(value, StandardCharsets.UTF_8).replace("+", "%20");
    }
}
