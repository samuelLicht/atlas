package com.samuellicht.atlas.auth;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "atlas.auth")
public record AuthProperties(Google google, String jwtSecret, int sessionDays) {

    public record Google(String clientId, String clientSecret) {
        public boolean enabled() {
            return clientId != null && !clientId.isBlank() && clientSecret != null && !clientSecret.isBlank();
        }
    }

    public AuthProperties {
        if (google == null) {
            google = new Google(null, null);
        }
        if (sessionDays <= 0) {
            sessionDays = 30;
        }
    }
}
