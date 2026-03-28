package com.fashionflow.controller;

import com.fashionflow.dto.CreatePaymentIntentRequest;
import com.fashionflow.dto.PaymentIntentResponse;
import com.fashionflow.service.PaymentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/payments")
@RequiredArgsConstructor
public class PaymentController {
    private final PaymentService paymentService;

    @PostMapping("/intent")
    public ResponseEntity<PaymentIntentResponse> createIntent(
        @RequestBody CreatePaymentIntentRequest request
    ) {
        return ResponseEntity.ok(paymentService.createPaymentIntent(request.amount()));
    }

    @PostMapping("/webhook")
    public ResponseEntity<String> handleWebhook(
        @RequestBody String payload,
        @RequestHeader("Stripe-Signature") String sigHeader
    ) {
        paymentService.handleWebhook(payload, sigHeader);
        return ResponseEntity.ok("OK");
    }
}