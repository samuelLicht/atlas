package com.samuellicht.atlas.auth;

import com.samuellicht.atlas.common.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.UUID;

@Service
public class UserService {

    private final UserRepository users;
    private final Clock clock;

    public UserService(UserRepository users, Clock clock) {
        this.users = users;
        this.clock = clock;
    }

    /** Creates the user on their first sign-in and refreshes their profile on later ones. */
    @Transactional
    public User signIn(String googleSub, String email, String name, String avatarUrl) {
        return users.findByGoogleSub(googleSub)
                .map(user -> {
                    user.updateProfile(email, name, avatarUrl, clock.instant());
                    return user;
                })
                .orElseGet(() -> users.save(new User(googleSub, email, name, avatarUrl, clock.instant())));
    }

    @Transactional(readOnly = true)
    public User get(UUID id) {
        return users.findById(id).orElseThrow(() -> new NotFoundException("Usuario no encontrado"));
    }
}
