package com.samuellicht.atlas.ratelimit;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.samuellicht.atlas.common.ApiError;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Clock;

/**
 * Limits the endpoints that call free external services (places, routes and AI suggestions),
 * so a single visitor or a script can't use up the daily quotas.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private final RateLimiter limiter;
    private final ObjectMapper json;

    public RateLimitFilter(Clock clock, ObjectMapper json,
                           @Value("${atlas.rate-limit.per-client:60}") int perClient,
                           @Value("${atlas.rate-limit.total:600}") int total) {
        this.limiter = new RateLimiter(clock, perClient, total);
        this.json = json;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        if ("OPTIONS".equals(request.getMethod())) {
            return true;
        }
        String path = request.getRequestURI();
        return !(path.startsWith("/api/places") || path.startsWith("/api/routes") || path.startsWith("/api/ai/itinerary"));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        long retryAfter = limiter.tryAcquire(request.getRemoteAddr());
        if (retryAfter == 0) {
            chain.doFilter(request, response);
            return;
        }
        HttpStatus status = HttpStatus.TOO_MANY_REQUESTS;
        response.setStatus(status.value());
        response.setHeader(HttpHeaders.RETRY_AFTER, Long.toString(retryAfter));
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setCharacterEncoding("UTF-8");
        json.writeValue(response.getWriter(), ApiError.of(status.value(), status.getReasonPhrase(),
                "Demasiadas solicitudes seguidas. Espera un momento y vuelve a intentarlo."));
    }
}
