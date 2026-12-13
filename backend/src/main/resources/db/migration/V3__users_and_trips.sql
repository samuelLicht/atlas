CREATE TABLE users (
    id            UUID PRIMARY KEY,
    google_sub    VARCHAR(255) NOT NULL UNIQUE,
    email         VARCHAR(320),
    name          VARCHAR(255) NOT NULL,
    avatar_url    TEXT,
    created_at    TIMESTAMPTZ NOT NULL,
    last_login_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE trips (
    id          UUID PRIMARY KEY,
    owner_id    UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title       VARCHAR(200) NOT NULL,
    mode        VARCHAR(20) NOT NULL,
    share_token VARCHAR(64) UNIQUE,
    version     BIGINT NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL
);

CREATE INDEX idx_trips_owner ON trips (owner_id);

CREATE TABLE trip_days (
    id       UUID PRIMARY KEY,
    trip_id  UUID NOT NULL REFERENCES trips (id) ON DELETE CASCADE,
    position INTEGER NOT NULL
);

CREATE INDEX idx_trip_days_trip ON trip_days (trip_id);

CREATE TABLE trip_stops (
    id       UUID PRIMARY KEY,
    day_id   UUID NOT NULL REFERENCES trip_days (id) ON DELETE CASCADE,
    position INTEGER NOT NULL,
    place_id VARCHAR(512) NOT NULL,
    name     VARCHAR(300) NOT NULL,
    kind     VARCHAR(40) NOT NULL,
    subtitle VARCHAR(500),
    lat      DOUBLE PRECISION NOT NULL,
    lng      DOUBLE PRECISION NOT NULL,
    note     VARCHAR(2000)
);

CREATE INDEX idx_trip_stops_day ON trip_stops (day_id);

CREATE TABLE trip_members (
    trip_id  UUID NOT NULL REFERENCES trips (id) ON DELETE CASCADE,
    user_id  UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    role     VARCHAR(20) NOT NULL,
    added_at TIMESTAMPTZ NOT NULL,
    PRIMARY KEY (trip_id, user_id)
);

CREATE INDEX idx_trip_members_user ON trip_members (user_id);

CREATE TABLE trip_invites (
    id         UUID PRIMARY KEY,
    trip_id    UUID NOT NULL REFERENCES trips (id) ON DELETE CASCADE,
    token      VARCHAR(64) NOT NULL UNIQUE,
    role       VARCHAR(20) NOT NULL,
    created_by UUID NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL
);
