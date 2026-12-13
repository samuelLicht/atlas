package com.samuellicht.atlas.trips;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "trip_days")
public class TripDay {

    @Id
    private UUID id;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "day_id", nullable = false)
    @OrderColumn(name = "position")
    private List<TripStop> stops = new ArrayList<>();

    protected TripDay() {
    }

    public TripDay(List<TripStop> stops) {
        this.id = UUID.randomUUID();
        this.stops.addAll(stops);
    }

    public UUID getId() { return id; }
    public List<TripStop> getStops() { return stops; }
}
