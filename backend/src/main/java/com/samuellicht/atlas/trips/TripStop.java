package com.samuellicht.atlas.trips;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

import java.util.UUID;

@Entity
@Table(name = "trip_stops")
public class TripStop {

    @Id
    private UUID id;

    @Column(name = "place_id", nullable = false)
    private String placeId;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String kind;

    private String subtitle;

    @Column(nullable = false)
    private double lat;

    @Column(nullable = false)
    private double lng;

    private String note;

    protected TripStop() {
    }

    public TripStop(String placeId, String name, String kind, String subtitle, double lat, double lng, String note) {
        this.id = UUID.randomUUID();
        this.placeId = placeId;
        this.name = name;
        this.kind = kind;
        this.subtitle = subtitle;
        this.lat = lat;
        this.lng = lng;
        this.note = note;
    }

    public UUID getId() { return id; }
    public String getPlaceId() { return placeId; }
    public String getName() { return name; }
    public String getKind() { return kind; }
    public String getSubtitle() { return subtitle; }
    public double getLat() { return lat; }
    public double getLng() { return lng; }
    public String getNote() { return note; }
}
