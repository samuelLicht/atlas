package com.samuellicht.atlas.places.provider;

import com.fasterxml.jackson.databind.JsonNode;
import com.samuellicht.atlas.config.AtlasProperties;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriBuilder;

import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.function.Function;

/** Geoapify: autocomplete, reverse geocoding, place details and nearby points of interest (OpenStreetMap data). */
@Component
public class GeoapifyClient {

    public static final String ID_PREFIX = "ga:";

    private final RestClient rest;
    private final AtlasProperties.Geoapify config;

    public GeoapifyClient(RestClient.Builder builder, AtlasProperties properties) {
        this.config = properties.providers().geoapify();
        this.rest = builder.baseUrl(config.baseUrl()).build();
    }

    public boolean enabled() {
        return config.enabled();
    }

    public List<ProviderPlace> autocomplete(String text, String lang, Double biasLat, Double biasLng) {
        JsonNode body = get(uri -> {
            uri.path("/v1/geocode/autocomplete")
                    .queryParam("text", text)
                    .queryParam("lang", lang)
                    .queryParam("limit", 8)
                    .queryParam("format", "json");
            if (biasLat != null && biasLng != null) {
                uri.queryParam("bias", "proximity:" + biasLng + "," + biasLat);
            }
            return uri;
        });
        return parseResults(body.path("results"));
    }

    public Optional<ProviderPlace> reverse(double lat, double lng, String type, String lang) {
        JsonNode body = get(uri -> uri.path("/v1/geocode/reverse")
                .queryParam("lat", lat)
                .queryParam("lon", lng)
                .queryParam("type", type)
                .queryParam("lang", lang)
                .queryParam("format", "json"));
        return parseResults(body.path("results")).stream().findFirst();
    }

    public Optional<ProviderPlace> details(String placeId, String lang) {
        JsonNode body = get(uri -> uri.path("/v2/place-details")
                .queryParam("id", placeId)
                .queryParam("lang", lang));
        JsonNode features = body.path("features");
        if (!features.isArray() || features.isEmpty()) {
            return Optional.empty();
        }
        return Optional.ofNullable(parseFeature(features.get(0), placeId));
    }

    public List<ProviderPlace> nearby(double lat, double lng, int radiusMeters, String categories, String lang, int limit) {
        JsonNode body = get(uri -> uri.path("/v2/places")
                .queryParam("categories", categories)
                .queryParam("filter", "circle:" + lng + "," + lat + "," + radiusMeters)
                .queryParam("bias", "proximity:" + lng + "," + lat)
                .queryParam("limit", limit)
                .queryParam("lang", lang));
        List<ProviderPlace> places = new ArrayList<>();
        for (JsonNode feature : body.path("features")) {
            ProviderPlace place = parseFeature(feature, null);
            if (place != null && place.name() != null) {
                places.add(place);
            }
        }
        return places;
    }

    private JsonNode get(Function<UriBuilder, UriBuilder> uri) {
        if (!enabled()) {
            throw new ProviderUnavailableException("Geoapify no está configurado (falta GEOAPIFY_API_KEY)");
        }
        try {
            JsonNode body = rest.get()
                    .uri(builder -> {
                        UriBuilder withParams = uri.apply(builder);
                        URI built = withParams.queryParam("apiKey", config.apiKey()).build();
                        return built;
                    })
                    .retrieve()
                    .body(JsonNode.class);
            if (body == null) {
                throw new ProviderUnavailableException("Geoapify devolvió una respuesta vacía");
            }
            return body;
        } catch (RestClientException ex) {
            throw new ProviderUnavailableException("Geoapify no respondió", ex);
        }
    }

    static List<ProviderPlace> parseResults(JsonNode results) {
        List<ProviderPlace> places = new ArrayList<>();
        for (JsonNode result : results) {
            String placeId = text(result, "place_id");
            if (placeId == null) {
                continue;
            }
            String resultType = text(result, "result_type");
            String name = firstNonBlank(text(result, "name"), text(result, "city"), text(result, "state"),
                    text(result, "country"), text(result, "address_line1"));
            places.add(new ProviderPlace(
                    ID_PREFIX + placeId,
                    kindFromResultType(resultType),
                    resultType,
                    name,
                    result.path("lat").asDouble(),
                    result.path("lon").asDouble(),
                    upper(text(result, "country_code")),
                    text(result, "country"),
                    text(result, "formatted"),
                    null,
                    null,
                    null));
        }
        return places;
    }

    static ProviderPlace parseFeature(JsonNode feature, String fallbackPlaceId) {
        JsonNode props = feature.path("properties");
        String placeId = firstNonBlank(text(props, "place_id"), fallbackPlaceId);
        if (placeId == null) {
            return null;
        }
        JsonNode raw = props.path("datasource").path("raw");
        JsonNode media = props.path("wiki_and_media");
        String category = props.path("categories").isArray() && !props.path("categories").isEmpty()
                ? mostSpecificCategory(props.path("categories"))
                : text(props, "result_type");
        String featureType = text(props, "feature_type");
        String kind = featureType != null && !"details".equals(featureType)
                ? kindFromResultType(featureType)
                : (props.has("categories") ? "poi" : kindFromResultType(text(props, "result_type")));
        double lat = props.has("lat") ? props.path("lat").asDouble() : centroidLat(feature);
        double lng = props.has("lon") ? props.path("lon").asDouble() : centroidLng(feature);
        return new ProviderPlace(
                ID_PREFIX + placeId,
                kind,
                category,
                firstNonBlank(text(props, "name"), text(raw, "name"), text(props, "address_line1")),
                lat,
                lng,
                upper(text(props, "country_code")),
                text(props, "country"),
                text(props, "formatted"),
                firstNonBlank(text(props, "website"), text(raw, "website"), text(props.path("contact"), "website")),
                firstNonBlank(text(media, "wikidata"), text(raw, "wikidata")),
                text(media, "image"));
    }

    private static String mostSpecificCategory(JsonNode categories) {
        String best = null;
        for (JsonNode category : categories) {
            String value = category.asText();
            if (best == null || value.chars().filter(c -> c == '.').count() > best.chars().filter(c -> c == '.').count()) {
                best = value;
            }
        }
        return best;
    }

    private static double centroidLat(JsonNode feature) {
        JsonNode coords = feature.path("geometry").path("coordinates");
        return coords.isArray() && coords.size() == 2 ? coords.get(1).asDouble() : 0;
    }

    private static double centroidLng(JsonNode feature) {
        JsonNode coords = feature.path("geometry").path("coordinates");
        return coords.isArray() && coords.size() == 2 ? coords.get(0).asDouble() : 0;
    }

    static String kindFromResultType(String type) {
        if (type == null) {
            return "place";
        }
        return switch (type) {
            case "country" -> "country";
            case "state", "county" -> "region";
            case "city" -> "city";
            case "suburb", "district", "postcode" -> "district";
            case "street" -> "street";
            case "amenity", "building" -> "poi";
            default -> "place";
        };
    }

    private static String text(JsonNode node, String field) {
        JsonNode value = node.path(field);
        return value.isMissingNode() || value.isNull() || value.asText().isBlank() ? null : value.asText();
    }

    private static String upper(String value) {
        return value == null ? null : value.toUpperCase();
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
