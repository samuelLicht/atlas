package com.samuellicht.atlas.trips;

import com.samuellicht.atlas.auth.User;
import com.samuellicht.atlas.auth.UserRepository;
import com.samuellicht.atlas.common.ConflictException;
import com.samuellicht.atlas.common.ForbiddenException;
import com.samuellicht.atlas.common.NotFoundException;
import com.samuellicht.atlas.common.Tokens;
import com.samuellicht.atlas.trips.TripDtos.AcceptedInvite;
import com.samuellicht.atlas.trips.TripDtos.DayInput;
import com.samuellicht.atlas.trips.TripDtos.DayView;
import com.samuellicht.atlas.trips.TripDtos.InviteLink;
import com.samuellicht.atlas.trips.TripDtos.InvitePreview;
import com.samuellicht.atlas.trips.TripDtos.MemberView;
import com.samuellicht.atlas.trips.TripDtos.PersonView;
import com.samuellicht.atlas.trips.TripDtos.SharedTrip;
import com.samuellicht.atlas.trips.TripDtos.StopView;
import com.samuellicht.atlas.trips.TripDtos.TripDetail;
import com.samuellicht.atlas.trips.TripDtos.TripInput;
import com.samuellicht.atlas.trips.TripDtos.TripSummary;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class TripService {

    static final Duration INVITE_LIFETIME = Duration.ofDays(7);
    static final int MAX_TRIPS_PER_USER = 200;

    private final TripRepository trips;
    private final TripMemberRepository members;
    private final TripInviteRepository invites;
    private final UserRepository users;
    private final Clock clock;

    public TripService(TripRepository trips, TripMemberRepository members, TripInviteRepository invites,
                       UserRepository users, Clock clock) {
        this.trips = trips;
        this.members = members;
        this.invites = invites;
        this.users = users;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<TripSummary> list(UUID userId) {
        return trips.findVisibleTo(userId).stream()
                .map(trip -> new TripSummary(trip.getId(), trip.getTitle(), roleOf(trip, userId).orElseThrow().name().toLowerCase(),
                        person(trip.getOwner()), trip.getDays().size(), trip.stopCount(), trip.getUpdatedAt()))
                .toList();
    }

    @Transactional
    public TripDetail create(UUID userId, TripInput input) {
        User owner = users.findById(userId).orElseThrow(() -> new NotFoundException("Usuario no encontrado"));
        if (trips.findVisibleTo(userId).size() >= MAX_TRIPS_PER_USER) {
            throw new IllegalArgumentException("Llegaste al máximo de viajes guardados");
        }
        Trip trip = trips.save(new Trip(owner, title(input), input.mode(), days(input.days()), clock.instant()));
        trips.flush();
        return detail(trip, TripRole.OWNER);
    }

    @Transactional(readOnly = true)
    public TripDetail get(UUID userId, UUID tripId) {
        Trip trip = find(tripId);
        return detail(trip, require(trip, userId));
    }

    @Transactional
    public TripDetail update(UUID userId, UUID tripId, TripInput input) {
        Trip trip = find(tripId);
        TripRole role = require(trip, userId);
        if (input.version() == null || input.version() != trip.getVersion()) {
            throw new ConflictException("Alguien más cambió este viaje. Recarga para ver la última versión.");
        }
        trip.update(title(input), input.mode(), days(input.days()), clock.instant());
        trips.flush();
        return detail(trip, role);
    }

    @Transactional
    public void delete(UUID userId, UUID tripId) {
        Trip trip = find(tripId);
        requireOwner(trip, userId);
        trips.delete(trip);
    }

    @Transactional
    public TripDtos.ShareLink enableShare(UUID userId, UUID tripId) {
        Trip trip = find(tripId);
        requireOwner(trip, userId);
        if (trip.getShareToken() == null) {
            trip.setShareToken(Tokens.newToken());
        }
        return new TripDtos.ShareLink(trip.getShareToken());
    }

    @Transactional
    public void disableShare(UUID userId, UUID tripId) {
        Trip trip = find(tripId);
        requireOwner(trip, userId);
        trip.setShareToken(null);
    }

    @Transactional(readOnly = true)
    public SharedTrip shared(String token) {
        Trip trip = trips.findByShareToken(token).orElseThrow(() -> new NotFoundException("Este enlace ya no está disponible"));
        return new SharedTrip(trip.getTitle(), trip.getMode(), person(trip.getOwner()), dayViews(trip), trip.getUpdatedAt());
    }

    @Transactional
    public InviteLink createInvite(UUID userId, UUID tripId) {
        Trip trip = find(tripId);
        requireOwner(trip, userId);
        Instant now = clock.instant();
        TripInvite invite = invites.save(new TripInvite(trip.getId(), Tokens.newToken(), TripRole.EDITOR, userId, now,
                now.plus(INVITE_LIFETIME)));
        return new InviteLink(invite.getToken(), invite.getExpiresAt());
    }

    @Transactional(readOnly = true)
    public InvitePreview previewInvite(String token) {
        TripInvite invite = findInvite(token);
        Trip trip = find(invite.getTripId());
        return new InvitePreview(trip.getTitle(), person(trip.getOwner()), invite.getRole().name().toLowerCase(),
                invite.isExpired(clock.instant()));
    }

    @Transactional
    public AcceptedInvite acceptInvite(UUID userId, String token) {
        TripInvite invite = findInvite(token);
        if (invite.isExpired(clock.instant())) {
            throw new IllegalArgumentException("Esta invitación venció. Pide un enlace nuevo.");
        }
        Trip trip = find(invite.getTripId());
        if (roleOf(trip, userId).isEmpty()) {
            User user = users.findById(userId).orElseThrow(() -> new NotFoundException("Usuario no encontrado"));
            members.save(new TripMember(trip.getId(), user, invite.getRole(), clock.instant()));
        }
        return new AcceptedInvite(trip.getId());
    }

    /** The owner can remove anyone; any member can remove themselves to leave the trip. */
    @Transactional
    public void removeMember(UUID userId, UUID tripId, UUID memberId) {
        Trip trip = find(tripId);
        TripRole role = require(trip, userId);
        if (!role.isOwner() && !userId.equals(memberId)) {
            throw new ForbiddenException("Solo quien creó el viaje puede quitar a otras personas");
        }
        members.deleteById(new TripMember.Key(tripId, memberId));
    }

    private Trip find(UUID tripId) {
        return trips.findById(tripId).orElseThrow(() -> new NotFoundException("Viaje no encontrado"));
    }

    private TripInvite findInvite(String token) {
        return invites.findByToken(token).orElseThrow(() -> new NotFoundException("Esta invitación no existe"));
    }

    private Optional<TripRole> roleOf(Trip trip, UUID userId) {
        if (trip.getOwner().getId().equals(userId)) {
            return Optional.of(TripRole.OWNER);
        }
        return members.findById(new TripMember.Key(trip.getId(), userId)).map(TripMember::getRole);
    }

    /** Non-members get a 404 so trip ids can't be probed. */
    private TripRole require(Trip trip, UUID userId) {
        return roleOf(trip, userId).orElseThrow(() -> new NotFoundException("Viaje no encontrado"));
    }

    private void requireOwner(Trip trip, UUID userId) {
        if (!require(trip, userId).isOwner()) {
            throw new ForbiddenException("Solo quien creó el viaje puede hacer esto");
        }
    }

    private static String title(TripInput input) {
        return input.title() == null || input.title().isBlank() ? "Viaje sin nombre" : input.title().trim();
    }

    private static List<TripDay> days(List<DayInput> input) {
        List<TripDay> result = new ArrayList<>();
        for (DayInput day : input) {
            result.add(new TripDay(day.stops().stream()
                    .map(s -> new TripStop(s.placeId(), s.name(), s.kind(), s.subtitle(), s.lat(), s.lng(), s.note()))
                    .toList()));
        }
        return result;
    }

    private TripDetail detail(Trip trip, TripRole role) {
        List<MemberView> memberViews = members.findByTrip(trip.getId()).stream()
                .map(m -> new MemberView(m.getUser().getId(), m.getUser().getName(), m.getUser().getAvatarUrl(),
                        m.getRole().name().toLowerCase()))
                .toList();
        return new TripDetail(trip.getId(), trip.getTitle(), trip.getMode(), trip.getVersion(), role.name().toLowerCase(),
                person(trip.getOwner()), role.isOwner() ? trip.getShareToken() : null, dayViews(trip), memberViews,
                trip.getUpdatedAt());
    }

    private static List<DayView> dayViews(Trip trip) {
        return trip.getDays().stream()
                .map(day -> new DayView(day.getStops().stream()
                        .map(s -> new StopView(s.getPlaceId(), s.getName(), s.getKind(), s.getSubtitle(), s.getLat(),
                                s.getLng(), s.getNote()))
                        .toList()))
                .toList();
    }

    private static PersonView person(User user) {
        return new PersonView(user.getId(), user.getName(), user.getAvatarUrl());
    }
}
