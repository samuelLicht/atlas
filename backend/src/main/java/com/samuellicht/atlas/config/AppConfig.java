package com.samuellicht.atlas.config;

import org.springframework.boot.web.client.RestClientCustomizer;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.scheduling.annotation.EnableAsync;

import java.time.Clock;
import java.time.Duration;

@Configuration
@EnableAsync
public class AppConfig {

    @Bean
    public Clock clock() {
        return Clock.systemUTC();
    }

    /** Every outgoing request identifies the app, as Wikimedia and OpenStreetMap services require. */
    @Bean
    public RestClientCustomizer restClientCustomizer(AtlasProperties properties) {
        return builder -> {
            SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
            factory.setConnectTimeout(Duration.ofSeconds(5));
            factory.setReadTimeout(Duration.ofSeconds(20));
            builder.requestFactory(factory)
                    .defaultHeader(HttpHeaders.USER_AGENT, properties.userAgent());
        };
    }
}
