package com.samuellicht.atlas.places.provider;

import com.fasterxml.jackson.databind.JsonNode;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.net.URI;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.Optional;
import java.util.Set;

/** Wikipedia page summaries (CC BY-SA). No API key needed. */
@Component
public class WikipediaClient {

    private static final Set<String> ALLOWED_LANGUAGES = Set.of("es", "en");

    private final RestClient rest;

    public WikipediaClient(RestClient.Builder builder) {
        this.rest = builder.build();
    }

    public Optional<WikipediaSummary> summary(String lang, String title) {
        if (!ALLOWED_LANGUAGES.contains(lang) || title == null || title.isBlank()) {
            return Optional.empty();
        }
        String encoded = URLEncoder.encode(title.replace(' ', '_'), StandardCharsets.UTF_8).replace("+", "%20");
        URI uri = URI.create("https://" + lang + ".wikipedia.org/api/rest_v1/page/summary/" + encoded);
        try {
            JsonNode body = rest.get().uri(uri).retrieve().body(JsonNode.class);
            if (body == null) {
                return Optional.empty();
            }
            return Optional.of(parse(body));
        } catch (HttpClientErrorException.NotFound ex) {
            return Optional.empty();
        } catch (RestClientException ex) {
            throw new ProviderUnavailableException("Wikipedia no respondió", ex);
        }
    }

    static WikipediaSummary parse(JsonNode body) {
        String extract = body.path("extract").asText(null);
        String thumbnail = body.path("thumbnail").path("source").asText(null);
        String page = body.path("content_urls").path("desktop").path("page").asText(null);
        return new WikipediaSummary(extract, thumbnail, page);
    }
}
