package com.samuellicht.atlas.ai;

import com.fasterxml.jackson.databind.JsonNode;
import com.samuellicht.atlas.config.AtlasProperties;
import com.samuellicht.atlas.places.provider.ProviderUnavailableException;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.util.List;
import java.util.Map;

/** Google Gemini (free tier) through its REST API, asking for JSON that follows a schema. */
@Component
public class GeminiClient {

    private final RestClient rest;
    private final AtlasProperties.Gemini config;

    public GeminiClient(RestClient.Builder builder, AtlasProperties properties) {
        this.config = properties.providers().gemini();
        this.rest = builder.baseUrl(config.baseUrl()).build();
    }

    public boolean enabled() {
        return config.enabled();
    }

    /** Returns the text of the first candidate, which is JSON matching {@code schema}. */
    public String generateJson(String prompt, Map<String, Object> schema) {
        if (!enabled()) {
            throw new ProviderUnavailableException("Las sugerencias no están configuradas (falta GEMINI_API_KEY)");
        }
        Map<String, Object> body = Map.of(
                "contents", List.of(Map.of("role", "user", "parts", List.of(Map.of("text", prompt)))),
                "generationConfig", Map.of(
                        "temperature", 0.6,
                        "responseMimeType", "application/json",
                        "responseSchema", schema));
        try {
            JsonNode response = rest.post()
                    .uri("/v1beta/models/{model}:generateContent", config.model())
                    .header("x-goog-api-key", config.apiKey())
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(body)
                    .retrieve()
                    .body(JsonNode.class);
            String text = response == null ? null
                    : response.path("candidates").path(0).path("content").path("parts").path(0).path("text").asText(null);
            if (text == null || text.isBlank()) {
                throw new ProviderUnavailableException("No se pudo generar una sugerencia. Intenta de nuevo.");
            }
            return text;
        } catch (HttpClientErrorException.TooManyRequests ex) {
            throw new ProviderUnavailableException("Se alcanzó el límite gratuito de sugerencias. Intenta más tarde.", ex);
        } catch (RestClientException ex) {
            throw new ProviderUnavailableException("El servicio de sugerencias no respondió", ex);
        }
    }
}
