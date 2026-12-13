package com.samuellicht.atlas.routing;

import com.samuellicht.atlas.routing.RouteDtos.RouteRequest;
import com.samuellicht.atlas.routing.RouteDtos.RouteResponse;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/routes")
public class RouteController {

    private final RoutingService routing;

    public RouteController(RoutingService routing) {
        this.routing = routing;
    }

    @PostMapping
    public RouteResponse route(@Valid @RequestBody RouteRequest request) {
        return routing.route(request);
    }
}
