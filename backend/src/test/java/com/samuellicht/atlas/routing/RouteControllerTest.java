package com.samuellicht.atlas.routing;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.samuellicht.atlas.cache.ProviderCacheRepository;
import com.samuellicht.atlas.routing.RouteDtos.RouteLeg;
import com.samuellicht.atlas.routing.RouteDtos.RouteResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class RouteControllerTest {

    private static final String BODY = """
            {"profile": "walking", "coordinates": [[-73.3678, 5.5353], [-73.3612, 5.5321]]}""";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ProviderCacheRepository cache;

    @MockitoBean
    private OpenRouteServiceClient openRouteService;

    @BeforeEach
    void clean() {
        cache.deleteAll();
    }

    @Test
    void routesAreFetchedOnceAndCached() throws Exception {
        when(openRouteService.directions(eq("foot-walking"), eq("walking"), anyList())).thenReturn(new RouteResponse(
                "walking", 1200, 900, List.of(new RouteLeg(1200, 900)),
                List.of(List.of(-73.3678, 5.5353), List.of(-73.3612, 5.5321))));

        for (int i = 0; i < 2; i++) {
            mvc.perform(post("/api/routes").contentType(MediaType.APPLICATION_JSON).content(BODY))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.distanceMeters").value(1200))
                    .andExpect(jsonPath("$.geometry.length()").value(2));
        }
        verify(openRouteService, times(1)).directions(eq("foot-walking"), eq("walking"), anyList());
    }

    @Test
    void rejectsUnknownProfiles() throws Exception {
        mvc.perform(post("/api/routes").contentType(MediaType.APPLICATION_JSON)
                        .content(BODY.replace("walking", "teleport")))
                .andExpect(status().isBadRequest());
    }

    @Test
    void rejectsASingleStop() throws Exception {
        mvc.perform(post("/api/routes").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"profile\": \"walking\", \"coordinates\": [[-73.36, 5.53]]}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void reportsImpossibleRoutes() throws Exception {
        when(openRouteService.directions(eq("foot-walking"), eq("walking"), anyList()))
                .thenThrow(new RouteNotPossibleException("No hay una ruta posible entre estas paradas"));

        mvc.perform(post("/api/routes").contentType(MediaType.APPLICATION_JSON).content(BODY))
                .andExpect(status().isUnprocessableEntity());
    }

    @Test
    void parsesOpenRouteServiceGeoJson() throws Exception {
        var body = new ObjectMapper().readTree("""
                {"type": "FeatureCollection", "features": [{
                  "type": "Feature",
                  "properties": {"summary": {"distance": 2500.5, "duration": 1800.2},
                                 "segments": [{"distance": 1000, "duration": 700}, {"distance": 1500.5, "duration": 1100.2}]},
                  "geometry": {"type": "LineString", "coordinates": [[-73.1, 5.1], [-73.2, 5.2], [-73.3, 5.3]]}}]}""");

        RouteResponse route = OpenRouteServiceClient.parse("driving", body);

        assertThat(route.distanceMeters()).isEqualTo(2500.5);
        assertThat(route.legs()).hasSize(2);
        assertThat(route.geometry()).hasSize(3);
    }
}
