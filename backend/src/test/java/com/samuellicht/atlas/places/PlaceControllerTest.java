package com.samuellicht.atlas.places;

import com.samuellicht.atlas.cache.ProviderCacheRepository;
import com.samuellicht.atlas.places.provider.GeoapifyClient;
import com.samuellicht.atlas.places.provider.ProviderPlace;
import com.samuellicht.atlas.places.provider.ProviderUnavailableException;
import com.samuellicht.atlas.places.provider.WikidataClient;
import com.samuellicht.atlas.places.provider.WikipediaClient;
import com.samuellicht.atlas.places.provider.WikipediaSummary;
import com.samuellicht.atlas.places.provider.WikidataEntity;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class PlaceControllerTest {

    @Autowired
    private MockMvc mvc;

    @Autowired
    private PlaceRepository places;

    @Autowired
    private ProviderCacheRepository cache;

    @MockitoBean
    private GeoapifyClient geoapify;

    @MockitoBean
    private WikidataClient wikidata;

    @MockitoBean
    private WikipediaClient wikipedia;

    @BeforeEach
    void clean() {
        places.deleteAll();
        cache.deleteAll();
    }

    @Test
    void searchUsesGeoapifyAndCachesTheAnswer() throws Exception {
        when(geoapify.enabled()).thenReturn(true);
        when(geoapify.autocomplete(eq("Villa de Leyva"), eq("es"), any(), any())).thenReturn(List.of(
                new ProviderPlace("ga:vdl", "town", "city", "Villa de Leyva", 5.63, -73.52, "CO", "Colombia",
                        "Villa de Leyva, Boyacá, Colombia", null, null, null)));

        for (int i = 0; i < 2; i++) {
            mvc.perform(get("/api/places/search").param("q", "Villa de Leyva"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$[0].id").value("ga:vdl"))
                    .andExpect(jsonPath("$[0].subtitle").value("Villa de Leyva, Boyacá, Colombia"));
        }
        verify(geoapify, times(1)).autocomplete(anyString(), anyString(), any(), any());
    }

    @Test
    void cardIsBuiltFromWikidataAndWikipedia() throws Exception {
        when(wikidata.entity("Q2841")).thenReturn(Optional.of(new WikidataEntity(
                "Q2841", "city", Map.of("es", "Bogotá", "en", "Bogotá"), Map.of("es", "capital de Colombia"),
                4.71, -74.07, 7_901_653L, null, null, Map.of("es", "Bogotá"), Map.of())));
        when(wikipedia.summary("es", "Bogotá")).thenReturn(Optional.of(new WikipediaSummary(
                "Bogotá es la capital de Colombia.", "https://upload.wikimedia.org/bogota.jpg",
                "https://es.wikipedia.org/wiki/Bogot%C3%A1")));

        mvc.perform(get("/api/places/wd:Q2841").param("lang", "es"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Bogotá"))
                .andExpect(jsonPath("$.population").value(7_901_653))
                .andExpect(jsonPath("$.summary").value("Bogotá es la capital de Colombia."))
                .andExpect(jsonPath("$.imageUrl").value("https://upload.wikimedia.org/bogota.jpg"))
                .andExpect(jsonPath("$.sources[0]").value("Wikidata"));

        mvc.perform(get("/api/places/wd:Q2841").param("lang", "en"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.summary").value("Bogotá es la capital de Colombia."));
        verify(wikidata, times(1)).entity("Q2841");
    }

    @Test
    void unknownIdFormatIsABadRequest() throws Exception {
        mvc.perform(get("/api/places/foo:1")).andExpect(status().isBadRequest());
    }

    @Test
    void providerFailureIsReportedAsUnavailable() throws Exception {
        when(geoapify.reverse(any(Double.class), any(Double.class), anyString(), anyString()))
                .thenThrow(new ProviderUnavailableException("Geoapify no está configurado"));

        mvc.perform(get("/api/places/reverse").param("lat", "48.85").param("lng", "2.35").param("zoom", "12"))
                .andExpect(status().isServiceUnavailable());
    }
}
