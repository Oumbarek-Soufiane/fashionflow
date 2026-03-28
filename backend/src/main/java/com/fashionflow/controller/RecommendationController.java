package com.fashionflow.controller;

import com.fashionflow.dto.RecommendationResponse;
import com.fashionflow.entity.User;
import com.fashionflow.repository.UserRepository;
import com.fashionflow.service.RecommendationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/recommendations")
@RequiredArgsConstructor
public class RecommendationController {
    private final RecommendationService recoService;
    private final UserRepository userRepository;

    @GetMapping("/personal")
    public ResponseEntity<RecommendationResponse> getPersonalized(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestParam(defaultValue = "10") int topK
    ) {
        UUID userId = userRepository.findByEmail(userDetails.getUsername())
            .map(User::getId).orElseThrow();
        return ResponseEntity.ok(recoService.getPersonalized(userId, topK));
    }

    @GetMapping("/trending")
    public ResponseEntity<RecommendationResponse> getTrending(
        @RequestParam(defaultValue = "10") int topK
    ) {
        return ResponseEntity.ok(recoService.getTrending(topK));
    }

    @GetMapping("/similar/{productId}")
    public ResponseEntity<RecommendationResponse> getSimilar(
        @PathVariable UUID productId,
        @RequestParam(defaultValue = "6") int topK
    ) {
        return ResponseEntity.ok(recoService.getSimilar(productId, topK));
    }

    @PostMapping("/retrain")
    public ResponseEntity<Map<String, String>> retrain() {
        return ResponseEntity.ok(Map.of("status", "retraining_initiated"));
    }
}