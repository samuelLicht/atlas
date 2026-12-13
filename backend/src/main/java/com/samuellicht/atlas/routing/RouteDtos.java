package com.samuellicht.atlas.routing;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public final class RouteDtos {

    private RouteDtos() {
    }

    /** Coordinates are [longitude, latitude] pairs, in visiting order. */
    public record RouteRequest(
            @NotNull String profile,
            @NotNull @Size(min = 2, max = 50) List<@NotNull @Size(min = 2, max = 2) List<@NotNull Double>> coordinates
    ) {
    }

    public record RouteLeg(double distanceMeters, double durationSeconds) {
    }

    public record RouteResponse(
            String profile,
            double distanceMeters,
            double durationSeconds,
            List<RouteLeg> legs,
            /* GeoJSON LineString coordinates, [longitude, latitude]. */
            List<List<Double>> geometry
    ) {
    }
}
