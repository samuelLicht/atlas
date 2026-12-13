package com.samuellicht.atlas.ai;

import com.samuellicht.atlas.ai.AiDtos.ItineraryRequest;
import com.samuellicht.atlas.ai.AiDtos.ItinerarySuggestion;
import com.samuellicht.atlas.auth.CurrentUser;
import jakarta.validation.Valid;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
public class AiController {

    private final ItineraryAiService itineraries;
    private final GeminiClient gemini;

    public AiController(ItineraryAiService itineraries, GeminiClient gemini) {
        this.itineraries = itineraries;
        this.gemini = gemini;
    }

    @GetMapping("/status")
    public Map<String, Boolean> status() {
        return Map.of("enabled", gemini.enabled());
    }

    @PostMapping("/itinerary")
    public ItinerarySuggestion itinerary(Authentication auth, @Valid @RequestBody ItineraryRequest request) {
        return itineraries.suggest(CurrentUser.require(auth), request);
    }
}
