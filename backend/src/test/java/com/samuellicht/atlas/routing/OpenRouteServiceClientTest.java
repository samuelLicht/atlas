package com.samuellicht.atlas.routing;

import com.samuellicht.atlas.config.AtlasProperties;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class OpenRouteServiceClientTest {

    @Test
    void keepsTheServicePathOfTheBaseUrl() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        AtlasProperties properties = new AtlasProperties("test", new AtlasProperties.Providers(
                null,
                new AtlasProperties.OpenRouteService("key", "https://api.heigit.org/openrouteservice"),
                null));
        OpenRouteServiceClient client = new OpenRouteServiceClient(builder, properties);

        server.expect(requestTo("https://api.heigit.org/openrouteservice/v2/directions/foot-walking/geojson"))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("Authorization", "key"))
                .andRespond(withSuccess("""
                        {"features":[{"geometry":{"coordinates":[[-73.3678,5.5353],[-73.3609,5.5325]]},
                          "properties":{"summary":{"distance":900.0,"duration":650.0},
                                        "segments":[{"distance":900.0,"duration":650.0}]}}]}
                        """, MediaType.parseMediaType("application/geo+json")));

        var route = client.directions("foot-walking", "walking",
                List.of(List.of(-73.3678, 5.5353), List.of(-73.3609, 5.5325)));

        assertThat(route.distanceMeters()).isEqualTo(900.0);
        server.verify();
    }
}
