package com.fashionflow.service;

import com.fashionflow.dto.*;
import com.fashionflow.entity.User;
import com.fashionflow.repository.UserRepository;
import com.fashionflow.security.JwtService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdToken;
import com.google.api.client.googleapis.auth.oauth2.GoogleIdTokenVerifier;
import com.google.api.client.http.javanet.NetHttpTransport;
import com.google.api.client.json.gson.GsonFactory;
import org.springframework.beans.factory.annotation.Value;

// Added missing imports
import java.util.Collections;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthService { // <--- CLASS OPENING BRACE

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authManager;
    
    @Value("${app.google.client-id}")
    private String googleClientId;

    public AuthResponse googleLogin(String idTokenString) {
        try {
            // 1. Set up the Google Verifier
            GoogleIdTokenVerifier verifier = new GoogleIdTokenVerifier.Builder(
                    new NetHttpTransport(), new GsonFactory())
                    .setAudience(Collections.singletonList(googleClientId))
                    .build();

            // 2. Verify the token securely with Google
            GoogleIdToken idToken = verifier.verify(idTokenString);
            if (idToken == null) {
                throw new IllegalArgumentException("Invalid Google token");
            }

            // 3. Extract user info from the payload
            GoogleIdToken.Payload payload = idToken.getPayload();
            String email = payload.getEmail();
            String fullName = (String) payload.get("name");

            // 4. Find the user, or create a new one using YOUR existing Builder format
            User user = userRepository.findByEmail(email).orElseGet(() -> {
                // Safely split the Google name into first and last name
                String firstName = fullName != null ? fullName.split(" ")[0] : "Google";
                String lastName = fullName != null && fullName.contains(" ") 
                        ? fullName.substring(fullName.indexOf(" ") + 1) : "User";

                User newUser = User.builder()
                    .firstName(firstName)
                    .lastName(lastName)
                    .email(email)
                    .password(passwordEncoder.encode(UUID.randomUUID().toString()))
                    .role(User.UserRole.USER) // Uses your exact UserRole enum
                    .enabled(true)
                    .build();
                    
                return userRepository.save(newUser);
            });

            // 5. Use your existing buildAuthResponse method so Angular gets the exact same DTO!
            return buildAuthResponse(user);

        } catch (Exception e) {
            System.out.println("\n>>> 🔴 GOOGLE VERIFICATION FAILED!");
            System.out.println(">>> Reason: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Google authentication failed", e);
        }
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.email())) {
            throw new IllegalArgumentException("Email already in use: " + request.email());
        }
        User user = User.builder()
            .firstName(request.firstName())
            .lastName(request.lastName())
            .email(request.email().toLowerCase())
            .password(passwordEncoder.encode(request.password()))
            .role(User.UserRole.USER)
            .enabled(true)
            .build();
        user = userRepository.save(user);
        log.info("New user registered: {}", user.getEmail());
        return buildAuthResponse(user);
    }

    public AuthResponse login(LoginRequest request) {
        authManager.authenticate(
            new UsernamePasswordAuthenticationToken(request.email(), request.password())
        );
        User user = userRepository.findByEmail(request.email())
            .orElseThrow(() -> new RuntimeException("User not found"));
        return buildAuthResponse(user);
    }

    private AuthResponse buildAuthResponse(User user) {
        return new AuthResponse(
            jwtService.generateAccessToken(user),
            jwtService.generateRefreshToken(user),
            UserDTO.from(user)
        );
    }
} 