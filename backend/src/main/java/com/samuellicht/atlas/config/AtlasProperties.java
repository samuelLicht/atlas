package com.samuellicht.atlas.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "atlas")
public record AtlasProperties(
        String userAgent,
        Providers providers
) {

    public record Providers(Geoapify geoapify, OpenRouteService openrouteservice, Gemini gemini) {
    }

    public record Geoapify(String apiKey, String baseUrl) {
        public boolean enabled() {
            return apiKey != null && !apiKey.isBlank();
        }
    }

    public record OpenRouteService(String apiKey, String baseUrl) {
        public boolean enabled() {
            return apiKey != null && !apiKey.isBlank();
        }
    }

    public record Gemini(String apiKey, String baseUrl, String model) {
        public boolean enabled() {
            return apiKey != null && !apiKey.isBlank();
        }
    }
}
