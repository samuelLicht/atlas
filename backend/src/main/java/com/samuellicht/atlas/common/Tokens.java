package com.samuellicht.atlas.common;

import java.security.SecureRandom;
import java.util.Base64;

/** Random, URL-safe tokens for share and invite links. */
public final class Tokens {

    private static final SecureRandom RANDOM = new SecureRandom();

    private Tokens() {
    }

    public static String newToken() {
        byte[] bytes = new byte[24];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
