package com.samuellicht.atlas.routing;

import com.fasterxml.jackson.databind.JsonNode;
import com.samuellicht.atlas.config.AtlasProperties;
import com.samuellicht.atlas.places.provider.ProviderUnavailableException;
import com.samuellicht.atlas.routing.RouteDtos.RouteLeg;
import com.samuellicht.atlas.routing.RouteDtos.RouteResponse;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** OpenRouteService directions. Free plan: up to 50 waypoints and 6,000 km per route. */
@Component
public class OpenRouteServiceClient {

    private final RestClient rest;
    private final AtlasProperties.OpenRouteService config;

    public OpenRouteServiceClient(RestClient.Builder builder, AtlasProperties properties) {
        this.config = properties.providers().openrouteservice();
        this.rest = builder.baseUrl(config.baseUrl()).build();
    }

    public boolean enabled() {
        return config.enabled();
    }

    public RouteResponse directions(String orsProfile, String profile, List<List<Double>> coordinates) {
        if (!enabled()) {
            throw new ProviderUnavailableException("OpenRouteService no está configurado");
        }
        try {
            JsonNode body = rest.post()
                    .uri("/v2/directions/{profile}/geojson", orsProfile)
                    .header("Authorization", config.apiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .accept(MediaType.parseMediaType("application/geo+json"), MediaType.APPLICATION_JSON)
                    .body(Map.of("coordinates", coordinates))
                    .retrieve()
                    .body(JsonNode.class);
            if (body == null) {
                throw new ProviderUnavailableException("OpenRouteService devolvió una respuesta vacía");
            }
            return parse(profile, body);
        } catch (HttpClientErrorException.TooManyRequests ex) {
            throw new ProviderUnavailableException("Se alcanzó el límite gratuito de rutas por hoy", ex);
        } catch (HttpClientErrorException ex) {
            if (ex.getStatusCode().value() == 401 || ex.getStatusCode().value() == 403) {
                throw new ProviderUnavailableException("La clave de OpenRouteService no es válida", ex);
            }
            throw new RouteNotPossibleException("No hay una ruta posible entre estas paradas");
        } catch (RestClientException ex) {
            throw new ProviderUnavailableException("OpenRouteService no respondió", ex);
        }
    }

    static RouteResponse parse(String profile, JsonNode body) {
        JsonNode feature = body.path("features").path(0);
        if (feature.isMissingNode()) {
            throw new RouteNotPossibleException("No hay una ruta posible entre estas paradas");
        }
        JsonNode summary = feature.path("properties").path("summary");
        List<RouteLeg> legs = new ArrayList<>();
        for (JsonNode segment : feature.path("properties").path("segments")) {
            legs.add(new RouteLeg(segment.path("distance").asDouble(), segment.path("duration").asDouble()));
        }
        List<List<Double>> geometry = new ArrayList<>();
        for (JsonNode point : feature.path("geometry").path("coordinates")) {
            geometry.add(List.of(point.path(0).asDouble(), point.path(1).asDouble()));
        }
        return new RouteResponse(profile, summary.path("distance").asDouble(), summary.path("duration").asDouble(),
                legs, geometry);
    }
}
