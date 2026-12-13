package com.samuellicht.atlas.places.provider;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ProviderParsersTest {

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void parsesGeoapifyAutocompleteResults() throws Exception {
        JsonNode results = mapper.readTree("""
                [
                  {"place_id": "abc", "result_type": "city", "city": "Tunja", "country": "Colombia",
                   "country_code": "co", "lat": 5.53, "lon": -73.36, "formatted": "Tunja, Boyacá, Colombia"},
                  {"result_type": "city", "name": "No id"}
                ]""");

        List<ProviderPlace> places = GeoapifyClient.parseResults(results);

        assertThat(places).hasSize(1);
        ProviderPlace tunja = places.getFirst();
        assertThat(tunja.id()).isEqualTo("ga:abc");
        assertThat(tunja.name()).isEqualTo("Tunja");
        assertThat(tunja.kind()).isEqualTo("city");
        assertThat(tunja.countryCode()).isEqualTo("CO");
        assertThat(tunja.lat()).isEqualTo(5.53);
    }

    @Test
    void parsesGeoapifyPlaceFeatureWithWikidata() throws Exception {
        JsonNode feature = mapper.readTree("""
                {"type": "Feature",
                 "properties": {"place_id": "xyz", "name": "Puente de Boyacá",
                   "categories": ["tourism", "tourism.sights", "tourism.sights.memorial"],
                   "lat": 5.45, "lon": -73.41, "country": "Colombia", "country_code": "co",
                   "wiki_and_media": {"wikidata": "Q1234"},
                   "datasource": {"raw": {"website": "https://example.org"}}},
                 "geometry": {"type": "Point", "coordinates": [-73.41, 5.45]}}""");

        ProviderPlace place = GeoapifyClient.parseFeature(feature, null);

        assertThat(place.id()).isEqualTo("ga:xyz");
        assertThat(place.kind()).isEqualTo("poi");
        assertThat(place.category()).isEqualTo("tourism.sights.memorial");
        assertThat(place.wikidataId()).isEqualTo("Q1234");
        assertThat(place.website()).isEqualTo("https://example.org");
    }

    @Test
    void parsesWikidataEntity() throws Exception {
        JsonNode entity = mapper.readTree("""
                {"id": "Q2841",
                 "labels": {"es": {"value": "Bogotá"}, "en": {"value": "Bogotá"}},
                 "descriptions": {"es": {"value": "capital de Colombia"}},
                 "sitelinks": {"eswiki": {"title": "Bogotá"}, "enwikivoyage": {"title": "Bogotá"}},
                 "claims": {
                   "P31": [{"mainsnak": {"datavalue": {"value": {"id": "Q5119"}}}}],
                   "P625": [{"mainsnak": {"datavalue": {"value": {"latitude": 4.71, "longitude": -74.07}}}}],
                   "P1082": [{"mainsnak": {"datavalue": {"value": {"amount": "+7901653"}}}}],
                   "P18": [{"mainsnak": {"datavalue": {"value": "Bogota skyline.jpg"}}}]
                 }}""");

        WikidataEntity parsed = WikidataClient.parseEntity(entity);

        assertThat(parsed.kind()).isEqualTo("city");
        assertThat(parsed.labels()).containsEntry("es", "Bogotá");
        assertThat(parsed.lat()).isEqualTo(4.71);
        assertThat(parsed.population()).isEqualTo(7_901_653L);
        assertThat(parsed.imageUrl()).startsWith("https://commons.wikimedia.org/wiki/Special:FilePath/Bogota_skyline.jpg");
        assertThat(parsed.wikipediaTitles()).containsEntry("es", "Bogotá");
        assertThat(parsed.wikivoyageTitles()).containsEntry("en", "Bogotá");
    }

    @Test
    void parsesWikipediaSummary() throws Exception {
        JsonNode body = mapper.readTree("""
                {"extract": "Tunja es una ciudad colombiana.",
                 "thumbnail": {"source": "https://upload.wikimedia.org/tunja.jpg"},
                 "content_urls": {"desktop": {"page": "https://es.wikipedia.org/wiki/Tunja"}}}""");

        WikipediaSummary summary = WikipediaClient.parse(body);

        assertThat(summary.extract()).startsWith("Tunja");
        assertThat(summary.thumbnailUrl()).endsWith("tunja.jpg");
        assertThat(summary.pageUrl()).isEqualTo("https://es.wikipedia.org/wiki/Tunja");
    }
}
