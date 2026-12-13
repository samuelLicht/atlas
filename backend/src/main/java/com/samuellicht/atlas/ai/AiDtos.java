package com.samuellicht.atlas.ai;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public final class AiDtos {

    private AiDtos() {
    }

    public record ItineraryRequest(
            @NotBlank @Size(max = 512) String destinationId,
            @NotNull @Min(1) @Max(10) Integer days,
            @Size(max = 6) List<@Pattern(regexp = "culture|nature|food|nightlife|shopping|family") String> interests,
            @Pattern(regexp = "relaxed|normal|intense") String pace,
            @Pattern(regexp = "es|en") String lang
    ) {
    }

    public record SuggestedStop(String placeId, String name, String kind, String subtitle, double lat, double lng,
                                String note) {
    }

    public record SuggestedDay(String title, List<SuggestedStop> stops) {
    }

    public record ItinerarySuggestion(String destination, String summary, List<SuggestedDay> days) {
    }

    /** What the model is asked to return: only ids from the candidate list. */
    record ModelPlan(String summary, List<ModelDay> days) {
    }

    record ModelDay(String title, List<ModelStop> stops) {
    }

    record ModelStop(String id, String note) {
    }
}
