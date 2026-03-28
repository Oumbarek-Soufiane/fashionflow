package com.fashionflow.controller;

import com.fashionflow.dto.CheckoutRequest;
import com.fashionflow.dto.OrderDTO;
import com.fashionflow.entity.User;
import com.fashionflow.repository.UserRepository;
import com.fashionflow.service.OrderService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/orders")
@RequiredArgsConstructor
public class OrderController {
    private final OrderService orderService;
    private final UserRepository userRepository;

    @PostMapping
    public ResponseEntity<OrderDTO> createOrder(
        @Valid @RequestBody CheckoutRequest request,
        @AuthenticationPrincipal UserDetails userDetails
    ) {
        UUID userId = getUserId(userDetails);
        return ResponseEntity.status(HttpStatus.CREATED).body(orderService.createOrder(request, userId));
    }

    @GetMapping("/my")
    public ResponseEntity<Page<OrderDTO>> getMyOrders(
        @AuthenticationPrincipal UserDetails userDetails,
        @RequestParam(defaultValue = "0") int page
    ) {
        return ResponseEntity.ok(orderService.getMyOrders(getUserId(userDetails), page));
    }

    @GetMapping
    public ResponseEntity<Page<OrderDTO>> getAllOrders(
        @RequestParam(defaultValue = "0") int page
    ) {
        return ResponseEntity.ok(orderService.getAllOrders(page));
    }

    @PatchMapping("/{id}/status")
    public ResponseEntity<OrderDTO> updateStatus(
        @PathVariable UUID id,
        @RequestBody Map<String, String> body
    ) {
        return ResponseEntity.ok(orderService.updateStatus(id, body.get("status")));
    }

    private UUID getUserId(UserDetails userDetails) {
        return userRepository.findByEmail(userDetails.getUsername())
            .map(User::getId)
            .orElseThrow();
    }
}