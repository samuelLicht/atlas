package com.samuellicht.atlas.routing;

import com.samuellicht.atlas.cache.ProviderCache;
import com.samuellicht.atlas.routing.RouteDtos.RouteRequest;
import com.samuellicht.atlas.routing.RouteDtos.RouteResponse;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.HexFormat;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

@Service
public class RoutingService {

    /** Our travel modes mapped to OpenRouteService profiles. */
    static final Map<String, String> PROFILES = Map.of(
            "walking", "foot-walking",
            "driving", "driving-car",
            "cycling", "cycling-regular");

    private static final Duration ROUTE_TTL = Duration.ofDays(7);

    private final OpenRouteServiceClient openRouteService;
    private final ProviderCache cache;

    public RoutingService(OpenRouteServiceClient openRouteService, ProviderCache cache) {
        this.openRouteService = openRouteService;
        this.cache = cache;
    }

    public RouteResponse route(RouteRequest request) {
        String orsProfile = PROFILES.get(request.profile());
        if (orsProfile == null) {
            throw new IllegalArgumentException("Modo de viaje no válido: " + request.profile());
        }
        List<List<Double>> coordinates = request.coordinates().stream()
                .map(point -> List.of(round(point.get(0)), round(point.get(1))))
                .toList();
        for (List<Double> point : coordinates) {
            if (point.get(0) < -180 || point.get(0) > 180 || point.get(1) < -90 || point.get(1) > 90) {
                throw new IllegalArgumentException("Coordenadas fuera de rango");
            }
        }
        String key = "route:" + request.profile() + ":" + hash(coordinates);
        return cache.getOrFetch(key, ROUTE_TTL, RouteResponse.class,
                () -> openRouteService.directions(orsProfile, request.profile(), coordinates));
    }

    private static double round(double value) {
        return Math.round(value * 100_000d) / 100_000d;
    }

    private static String hash(List<List<Double>> coordinates) {
        String text = coordinates.stream()
                .map(p -> String.format(Locale.ROOT, "%.5f,%.5f", p.get(0), p.get(1)))
                .collect(Collectors.joining(";"));
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException(ex);
        }
    }
}
