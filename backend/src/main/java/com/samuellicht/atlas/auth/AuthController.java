package com.samuellicht.atlas.auth;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    public record Me(UUID id, String name, String email, String avatarUrl) {
    }

    public record AuthConfig(boolean googleEnabled, String loginPath) {
    }

    private final UserService users;
    private final AuthProperties properties;

    public AuthController(UserService users, AuthProperties properties) {
        this.users = users;
        this.properties = properties;
    }

    @GetMapping("/me")
    public Me me(Authentication authentication) {
        User user = users.get(CurrentUser.require(authentication));
        return new Me(user.getId(), user.getName(), user.getEmail(), user.getAvatarUrl());
    }

    /** Tells the web app whether sign-in is available, so it can hide the button otherwise. */
    @GetMapping("/config")
    public AuthConfig config() {
        return new AuthConfig(properties.google().enabled(), "/oauth2/authorization/google");
    }
}
