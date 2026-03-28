package com.fashionflow.controller;

import com.fashionflow.dto.BehaviorRequest;
import com.fashionflow.entity.User;
import com.fashionflow.entity.UserBehavior;
import com.fashionflow.repository.UserRepository;
import com.fashionflow.service.RecommendationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/behavior")
@RequiredArgsConstructor
public class BehaviorController {
    private final RecommendationService recoService;
    private final UserRepository userRepository;

    @PostMapping("/view")
    public ResponseEntity<Void> trackView(
        @RequestBody BehaviorRequest request,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        UUID userId = userRepository.findByEmail(userDetails.getUsername())
            .map(User::getId).orElseThrow();
        recoService.trackBehavior(userId, request.productId(), UserBehavior.ActionType.VIEW);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/cart")
    public ResponseEntity<Void> trackCartAdd(
        @RequestBody BehaviorRequest request,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        UUID userId = userRepository.findByEmail(userDetails.getUsername())
            .map(User::getId).orElseThrow();
        recoService.trackBehavior(userId, request.productId(), UserBehavior.ActionType.CART);
        return ResponseEntity.ok().build();
    }
}