package com.samuellicht.atlas.trips;

import com.samuellicht.atlas.auth.CurrentUser;
import com.samuellicht.atlas.trips.TripDtos.AcceptedInvite;
import com.samuellicht.atlas.trips.TripDtos.InviteLink;
import com.samuellicht.atlas.trips.TripDtos.InvitePreview;
import com.samuellicht.atlas.trips.TripDtos.ShareLink;
import com.samuellicht.atlas.trips.TripDtos.SharedTrip;
import com.samuellicht.atlas.trips.TripDtos.TripDetail;
import com.samuellicht.atlas.trips.TripDtos.TripInput;
import com.samuellicht.atlas.trips.TripDtos.TripSummary;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.UUID;

@RestController
public class TripController {

    private final TripService trips;

    public TripController(TripService trips) {
        this.trips = trips;
    }

    @GetMapping("/api/trips")
    public List<TripSummary> list(Authentication auth) {
        return trips.list(CurrentUser.require(auth));
    }

    @PostMapping("/api/trips")
    @ResponseStatus(HttpStatus.CREATED)
    public TripDetail create(Authentication auth, @Valid @RequestBody TripInput input) {
        return trips.create(CurrentUser.require(auth), input);
    }

    @GetMapping("/api/trips/{id}")
    public TripDetail get(Authentication auth, @PathVariable UUID id) {
        return trips.get(CurrentUser.require(auth), id);
    }

    @PutMapping("/api/trips/{id}")
    public TripDetail update(Authentication auth, @PathVariable UUID id, @Valid @RequestBody TripInput input) {
        return trips.update(CurrentUser.require(auth), id, input);
    }

    @DeleteMapping("/api/trips/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(Authentication auth, @PathVariable UUID id) {
        trips.delete(CurrentUser.require(auth), id);
    }

    @PostMapping("/api/trips/{id}/share")
    public ShareLink share(Authentication auth, @PathVariable UUID id) {
        return trips.enableShare(CurrentUser.require(auth), id);
    }

    @DeleteMapping("/api/trips/{id}/share")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void unshare(Authentication auth, @PathVariable UUID id) {
        trips.disableShare(CurrentUser.require(auth), id);
    }

    @PostMapping("/api/trips/{id}/invites")
    @ResponseStatus(HttpStatus.CREATED)
    public InviteLink invite(Authentication auth, @PathVariable UUID id) {
        return trips.createInvite(CurrentUser.require(auth), id);
    }

    @DeleteMapping("/api/trips/{id}/members/{memberId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMember(Authentication auth, @PathVariable UUID id, @PathVariable UUID memberId) {
        trips.removeMember(CurrentUser.require(auth), id, memberId);
    }

    @GetMapping("/api/shared/{token}")
    public SharedTrip shared(@PathVariable String token) {
        return trips.shared(token);
    }

    @GetMapping("/api/invites/{token}")
    public InvitePreview previewInvite(@PathVariable String token) {
        return trips.previewInvite(token);
    }

    @PostMapping("/api/invites/{token}/accept")
    public AcceptedInvite accept(Authentication auth, @PathVariable String token) {
        return trips.acceptInvite(CurrentUser.require(auth), token);
    }
}
