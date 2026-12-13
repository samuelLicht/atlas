package com.samuellicht.atlas.ratelimit;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.time.Clock;

import static org.assertj.core.api.Assertions.assertThat;

class RateLimitFilterTest {

    private final RateLimitFilter filter = new RateLimitFilter(Clock.systemUTC(),
            new ObjectMapper().registerModule(new JavaTimeModule()), 1, 100);

    private MockHttpServletResponse call(String method, String path) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest(method, path);
        request.setRemoteAddr("203.0.113.7");
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        return response;
    }

    @Test
    void answersTooManyRequestsOnceTheClientIsOverTheLimit() throws Exception {
        assertThat(call("POST", "/api/routes").getStatus()).isEqualTo(200);

        MockHttpServletResponse blocked = call("GET", "/api/places/search");
        assertThat(blocked.getStatus()).isEqualTo(429);
        assertThat(blocked.getHeader("Retry-After")).isNotBlank();
        assertThat(blocked.getContentAsString()).contains("Demasiadas solicitudes");
    }

    @Test
    void leavesOtherEndpointsAlone() throws Exception {
        for (int i = 0; i < 3; i++) {
            assertThat(call("GET", "/api/trips").getStatus()).isEqualTo(200);
            assertThat(call("GET", "/api/ai/status").getStatus()).isEqualTo(200);
        }
    }
}
