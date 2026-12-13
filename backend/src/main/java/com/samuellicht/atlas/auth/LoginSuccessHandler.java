package com.samuellicht.atlas.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.stereotype.Component;

import java.io.IOException;

/**
 * After Google confirms who the user is, stores them and sends the browser back to the web app with
 * a session token in the URL fragment, which never reaches any server.
 */
@Component
public class LoginSuccessHandler implements AuthenticationSuccessHandler {

    private final UserService users;
    private final JwtService jwt;
    private final String frontendUrl;

    public LoginSuccessHandler(UserService users, JwtService jwt, @Value("${atlas.frontend-url}") String frontendUrl) {
        this.users = users;
        this.jwt = jwt;
        this.frontendUrl = frontendUrl.replaceAll("/$", "");
    }

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException {
        OAuth2User principal = (OAuth2User) authentication.getPrincipal();
        String subject = principal instanceof OidcUser oidc ? oidc.getSubject() : principal.getName();
        User user = users.signIn(subject, principal.getAttribute("email"), principal.getAttribute("name"),
                principal.getAttribute("picture"));
        if (request.getSession(false) != null) {
            request.getSession(false).invalidate();
        }
        response.sendRedirect(frontendUrl + "/auth/callback#token=" + jwt.issue(user));
    }
}
