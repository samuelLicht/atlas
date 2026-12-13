package com.samuellicht.atlas.trips;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class TripDtos {

    private TripDtos() {
    }

    public record StopInput(
            @NotBlank @Size(max = 512) String placeId,
            @NotBlank @Size(max = 300) String name,
            @NotBlank @Size(max = 40) String kind,
            @Size(max = 500) String subtitle,
            @NotNull @DecimalMin("-90") @DecimalMax("90") Double lat,
            @NotNull @DecimalMin("-180") @DecimalMax("180") Double lng,
            @Size(max = 2000) String note
    ) {
    }

    public record DayInput(@NotNull @Size(max = 200) List<@Valid @NotNull StopInput> stops) {
    }

    public record TripInput(
            @Size(max = 200) String title,
            @NotNull @Pattern(regexp = "walking|cycling|driving") String mode,
            @NotNull @Size(min = 1, max = 60) List<@Valid @NotNull DayInput> days,
            /* Version the client edited; required when updating. */
            Long version
    ) {
    }

    public record StopView(String placeId, String name, String kind, String subtitle, double lat, double lng, String note) {
    }

    public record DayView(List<StopView> stops) {
    }

    public record PersonView(UUID id, String name, String avatarUrl) {
    }

    public record MemberView(UUID id, String name, String avatarUrl, String role) {
    }

    public record TripSummary(UUID id, String title, String role, PersonView owner, int dayCount, int stopCount,
                              Instant updatedAt) {
    }

    public record TripDetail(UUID id, String title, String mode, long version, String role, PersonView owner,
                             String shareToken, List<DayView> days, List<MemberView> members, Instant updatedAt) {
    }

    public record SharedTrip(String title, String mode, PersonView owner, List<DayView> days, Instant updatedAt) {
    }

    public record ShareLink(String token) {
    }

    public record InviteLink(String token, Instant expiresAt) {
    }

    public record InvitePreview(String tripTitle, PersonView owner, String role, boolean expired) {
    }

    public record AcceptedInvite(UUID tripId) {
    }
}
