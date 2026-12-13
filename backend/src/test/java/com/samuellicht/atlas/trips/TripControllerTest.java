package com.samuellicht.atlas.trips;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.samuellicht.atlas.auth.JwtService;
import com.samuellicht.atlas.auth.User;
import com.samuellicht.atlas.auth.UserService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class TripControllerTest {

    private static final String TRIP = """
            {"title": "Boyacá en dos días", "mode": "walking", "days": [
              {"stops": [
                {"placeId": "wd:Q160894", "name": "Tunja", "kind": "city", "lat": 5.535, "lng": -73.367},
                {"placeId": "ga:plaza", "name": "Plaza de Bolívar", "kind": "poi", "lat": 5.532, "lng": -73.361, "note": "Café"}
              ]},
              {"stops": [{"placeId": "wd:Q1013014", "name": "Villa de Leyva", "kind": "town", "lat": 5.633, "lng": -73.524}]}
            ]}""";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private UserService users;

    @Autowired
    private JwtService jwt;

    @Autowired
    private TripRepository trips;

    @Autowired
    private ObjectMapper json;

    private User ana;
    private User beto;

    @BeforeEach
    void setUp() {
        trips.deleteAll();
        ana = users.signIn("google-ana-" + UUID.randomUUID(), "ana@example.com", "Ana", null);
        beto = users.signIn("google-beto-" + UUID.randomUUID(), "beto@example.com", "Beto", null);
    }

    private MockHttpServletRequestBuilder as(User user, MockHttpServletRequestBuilder request) {
        return request.header("Authorization", "Bearer " + jwt.issue(user)).contentType(MediaType.APPLICATION_JSON);
    }

    private JsonNode body(MockHttpServletRequestBuilder request, int expectedStatus) throws Exception {
        String content = mvc.perform(request).andExpect(status().is(expectedStatus)).andReturn().getResponse().getContentAsString();
        return content.isEmpty() ? null : json.readTree(content);
    }

    @Test
    void tripsNeedASession() throws Exception {
        mvc.perform(get("/api/trips")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized());
    }

    @Test
    void ownerCreatesReadsAndUpdatesATrip() throws Exception {
        JsonNode created = body(as(ana, post("/api/trips")).content(TRIP), 201);
        String id = created.path("id").asText();
        assertThat(created.path("role").asText()).isEqualTo("owner");
        assertThat(created.path("days").size()).isEqualTo(2);
        assertThat(created.path("days").path(0).path("stops").path(1).path("note").asText()).isEqualTo("Café");

        long version = created.path("version").asLong();
        String changed = TRIP.replace("Boyacá en dos días", "Boyacá express").replace("\"mode\": \"walking\"",
                "\"mode\": \"driving\", \"version\": " + version);
        JsonNode updated = body(as(ana, put("/api/trips/" + id)).content(changed), 200);
        assertThat(updated.path("title").asText()).isEqualTo("Boyacá express");
        assertThat(updated.path("version").asLong()).isGreaterThan(version);

        // Saving again with the old version is a conflict.
        mvc.perform(as(ana, put("/api/trips/" + id)).content(changed)).andExpect(status().isConflict());

        JsonNode list = body(as(ana, get("/api/trips")), 200);
        assertThat(list.size()).isEqualTo(1);
        assertThat(list.path(0).path("stopCount").asInt()).isEqualTo(3);
    }

    @Test
    void otherPeopleCannotSeeATripUntilInvited() throws Exception {
        String id = body(as(ana, post("/api/trips")).content(TRIP), 201).path("id").asText();
        mvc.perform(as(beto, get("/api/trips/" + id))).andExpect(status().isNotFound());

        String token = body(as(ana, post("/api/trips/" + id + "/invites")), 201).path("token").asText();
        mvc.perform(get("/api/invites/" + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tripTitle").value("Boyacá en dos días"))
                .andExpect(jsonPath("$.owner.name").value("Ana"));

        mvc.perform(as(beto, post("/api/invites/" + token + "/accept"))).andExpect(status().isOk());
        JsonNode asEditor = body(as(beto, get("/api/trips/" + id)), 200);
        assertThat(asEditor.path("role").asText()).isEqualTo("editor");
        assertThat(asEditor.path("shareToken").isNull()).isTrue();

        // Editors can't delete or share; the owner can remove them.
        mvc.perform(as(beto, delete("/api/trips/" + id))).andExpect(status().isForbidden());
        mvc.perform(as(beto, post("/api/trips/" + id + "/share"))).andExpect(status().isForbidden());
        mvc.perform(as(ana, delete("/api/trips/" + id + "/members/" + beto.getId()))).andExpect(status().isNoContent());
        mvc.perform(as(beto, get("/api/trips/" + id))).andExpect(status().isNotFound());
    }

    @Test
    void publicLinkShowsTheTripReadOnlyUntilDisabled() throws Exception {
        String id = body(as(ana, post("/api/trips")).content(TRIP), 201).path("id").asText();
        String token = body(as(ana, post("/api/trips/" + id + "/share")), 200).path("token").asText();

        mvc.perform(get("/api/shared/" + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Boyacá en dos días"))
                .andExpect(jsonPath("$.days[1].stops[0].name").value("Villa de Leyva"))
                .andExpect(jsonPath("$.id").doesNotExist());

        mvc.perform(as(ana, delete("/api/trips/" + id + "/share"))).andExpect(status().isNoContent());
        mvc.perform(get("/api/shared/" + token)).andExpect(status().isNotFound());
    }

    @Test
    void meReturnsTheSignedInUser() throws Exception {
        mvc.perform(as(ana, get("/api/auth/me")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Ana"));
        mvc.perform(get("/api/auth/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.googleEnabled").value(false));
    }
}
