package com.samuellicht.atlas.routing;

/** The provider understood the request but there is no route, for example across an ocean. */
public class RouteNotPossibleException extends RuntimeException {

    public RouteNotPossibleException(String message) {
        super(message);
    }
}
