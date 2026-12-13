package com.samuellicht.atlas.trips;

public enum TripRole {
    OWNER, EDITOR;

    public boolean isOwner() {
        return this == OWNER;
    }
}
