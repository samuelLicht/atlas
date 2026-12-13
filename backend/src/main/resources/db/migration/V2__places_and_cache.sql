CREATE TABLE provider_cache (
    cache_key   VARCHAR(512) PRIMARY KEY,
    payload     JSONB        NOT NULL,
    fetched_at  TIMESTAMPTZ  NOT NULL,
    expires_at  TIMESTAMPTZ  NOT NULL
);

CREATE INDEX idx_provider_cache_expires_at ON provider_cache (expires_at);

CREATE TABLE places (
    id              UUID PRIMARY KEY,
    external_id     VARCHAR(255) NOT NULL UNIQUE,
    source          VARCHAR(32)  NOT NULL,
    kind            VARCHAR(32)  NOT NULL,
    category        VARCHAR(128),
    name            VARCHAR(512) NOT NULL,
    names           JSONB        NOT NULL DEFAULT '{}'::jsonb,
    summaries       JSONB        NOT NULL DEFAULT '{}'::jsonb,
    wikipedia_urls  JSONB        NOT NULL DEFAULT '{}'::jsonb,
    wikivoyage_urls JSONB        NOT NULL DEFAULT '{}'::jsonb,
    location        GEOGRAPHY(Point, 4326) NOT NULL,
    country_code    VARCHAR(8),
    country         VARCHAR(255),
    population      BIGINT,
    address         VARCHAR(1024),
    website         VARCHAR(1024),
    image_url       VARCHAR(2048),
    wikidata_id     VARCHAR(32),
    view_count      BIGINT       NOT NULL DEFAULT 0,
    fetched_at      TIMESTAMPTZ  NOT NULL,
    expires_at      TIMESTAMPTZ  NOT NULL
);

CREATE INDEX idx_places_location ON places USING GIST (location);
CREATE INDEX idx_places_expires_at ON places (expires_at);
