package com.samuellicht.atlas.places;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import org.locationtech.jts.geom.Coordinate;
import org.locationtech.jts.geom.GeometryFactory;
import org.locationtech.jts.geom.Point;
import org.locationtech.jts.geom.PrecisionModel;

import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

@Entity
@Table(name = "places")
public class Place {

    private static final GeometryFactory GEOMETRY = new GeometryFactory(new PrecisionModel(), 4326);

    @Id
    private UUID id;

    @Column(name = "external_id", nullable = false, unique = true)
    private String externalId;

    @Column(nullable = false)
    private String source;

    @Column(nullable = false)
    private String kind;

    private String category;

    @Column(nullable = false)
    private String name;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb", nullable = false)
    private Map<String, String> names = new HashMap<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb", nullable = false)
    private Map<String, String> summaries = new HashMap<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "wikipedia_urls", columnDefinition = "jsonb", nullable = false)
    private Map<String, String> wikipediaUrls = new HashMap<>();

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "wikivoyage_urls", columnDefinition = "jsonb", nullable = false)
    private Map<String, String> wikivoyageUrls = new HashMap<>();

    @Column(columnDefinition = "geography(Point,4326)", nullable = false)
    private Point location;

    @Column(name = "country_code")
    private String countryCode;

    private String country;

    private Long population;

    private String address;

    private String website;

    @Column(name = "image_url")
    private String imageUrl;

    @Column(name = "wikidata_id")
    private String wikidataId;

    @Column(name = "view_count", nullable = false)
    private long viewCount;

    @Column(name = "fetched_at", nullable = false)
    private Instant fetchedAt;

    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;

    protected Place() {
    }

    public Place(String externalId) {
        this.id = UUID.randomUUID();
        this.externalId = externalId;
    }

    public static Point point(double lat, double lng) {
        return GEOMETRY.createPoint(new Coordinate(lng, lat));
    }

    public boolean isExpired(Instant now) {
        return expiresAt == null || !expiresAt.isAfter(now);
    }

    public void recordView() {
        viewCount++;
    }

    public UUID getId() { return id; }
    public String getExternalId() { return externalId; }
    public String getSource() { return source; }
    public void setSource(String source) { this.source = source; }
    public String getKind() { return kind; }
    public void setKind(String kind) { this.kind = kind; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public Map<String, String> getNames() { return names; }
    public void setNames(Map<String, String> names) { this.names = new HashMap<>(names); }
    public Map<String, String> getSummaries() { return summaries; }
    public void setSummaries(Map<String, String> summaries) { this.summaries = new HashMap<>(summaries); }
    public Map<String, String> getWikipediaUrls() { return wikipediaUrls; }
    public void setWikipediaUrls(Map<String, String> urls) { this.wikipediaUrls = new HashMap<>(urls); }
    public Map<String, String> getWikivoyageUrls() { return wikivoyageUrls; }
    public void setWikivoyageUrls(Map<String, String> urls) { this.wikivoyageUrls = new HashMap<>(urls); }
    public double getLat() { return location.getY(); }
    public double getLng() { return location.getX(); }
    public void setLocation(double lat, double lng) { this.location = point(lat, lng); }
    public String getCountryCode() { return countryCode; }
    public void setCountryCode(String countryCode) { this.countryCode = countryCode; }
    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
    public Long getPopulation() { return population; }
    public void setPopulation(Long population) { this.population = population; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getWebsite() { return website; }
    public void setWebsite(String website) { this.website = website; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getWikidataId() { return wikidataId; }
    public void setWikidataId(String wikidataId) { this.wikidataId = wikidataId; }
    public long getViewCount() { return viewCount; }
    public Instant getFetchedAt() { return fetchedAt; }
    public Instant getExpiresAt() { return expiresAt; }

    public void markFetched(Instant fetchedAt, Instant expiresAt) {
        this.fetchedAt = fetchedAt;
        this.expiresAt = expiresAt;
    }
}
