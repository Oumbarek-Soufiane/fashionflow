package com.fashionflow.security;

import com.fashionflow.entity.User;
import io.jsonwebtoken.Claims;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Base64;
import java.util.Date;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Unit tests for JWT creation and validation — no Spring context, no database. */
class JwtServiceTest {

    private static final String SECRET =
        Base64.getEncoder().encodeToString("fashionflow-test-secret-key-32-bytes-long!".getBytes());
    private static final String OTHER_SECRET =
        Base64.getEncoder().encodeToString("a-completely-different-signing-key-123456".getBytes());

    private JwtService jwt;
    private User user;

    @BeforeEach
    void setUp() {
        jwt = newService(SECRET, 60_000, 600_000);
        user = User.builder()
            .id(UUID.fromString("11111111-2222-3333-4444-555555555555"))
            .email("sara@fashionflow.ma")
            .firstName("Sara")
            .role(User.UserRole.ADMIN)
            .build();
    }

    private static JwtService newService(String secret, long accessMs, long refreshMs) {
        JwtService service = new JwtService();
        ReflectionTestUtils.setField(service, "secretKey", secret);
        ReflectionTestUtils.setField(service, "accessExpirationMs", accessMs);
        ReflectionTestUtils.setField(service, "refreshExpirationMs", refreshMs);
        return service;
    }

    private static UserDetails details(String username) {
        return org.springframework.security.core.userdetails.User
            .withUsername(username).password("x").authorities(List.of()).build();
    }

    @Test
    @DisplayName("access token carries the email as subject plus role, first name and user id")
    void accessTokenClaims() {
        String token = jwt.generateAccessToken(user);

        String subject = jwt.extractUsername(token);
        String role = jwt.extractClaim(token, c -> c.get("role", String.class));
        String firstName = jwt.extractClaim(token, c -> c.get("firstName", String.class));
        String userId = jwt.extractClaim(token, c -> c.get("userId", String.class));

        assertThat(subject).isEqualTo("sara@fashionflow.ma");
        assertThat(role).isEqualTo("ROLE_ADMIN");
        assertThat(firstName).isEqualTo("Sara");
        assertThat(userId).isEqualTo("11111111-2222-3333-4444-555555555555");
    }

    @Test
    @DisplayName("refresh token is marked as type=refresh and outlives the access token")
    void refreshToken() {
        String access = jwt.generateAccessToken(user);
        String refresh = jwt.generateRefreshToken(user);

        String type = jwt.extractClaim(refresh, c -> c.get("type", String.class));
        Date refreshExpiry = jwt.extractClaim(refresh, Claims::getExpiration);
        Date accessExpiry = jwt.extractClaim(access, Claims::getExpiration);

        assertThat(type).isEqualTo("refresh");
        assertThat(refreshExpiry).isAfter(accessExpiry);
    }

    @Test
    @DisplayName("token is valid for the user it was issued to")
    void validForOwner() {
        String token = jwt.generateAccessToken(user);
        assertThat(jwt.isTokenValid(token, details("sara@fashionflow.ma"))).isTrue();
    }

    @Test
    @DisplayName("token is rejected for a different user")
    void rejectedForOtherUser() {
        String token = jwt.generateAccessToken(user);
        assertThat(jwt.isTokenValid(token, details("someone.else@fashionflow.ma"))).isFalse();
    }

    @Test
    @DisplayName("expired token is rejected")
    void expiredTokenRejected() {
        JwtService shortLived = newService(SECRET, -1_000, -1_000);
        String token = shortLived.generateAccessToken(user);
        assertThat(jwt.isTokenValid(token, details("sara@fashionflow.ma"))).isFalse();
    }

    @Test
    @DisplayName("token signed with another key is rejected (tamper protection)")
    void foreignSignatureRejected() {
        String forged = newService(OTHER_SECRET, 60_000, 600_000).generateAccessToken(user);
        assertThat(jwt.isTokenValid(forged, details("sara@fashionflow.ma"))).isFalse();
    }

    @Test
    @DisplayName("garbage input cannot be parsed")
    void garbageRejected() {
        assertThatThrownBy(() -> jwt.extractUsername("not.a.jwt"))
            .isInstanceOf(io.jsonwebtoken.JwtException.class);
    }
}
