package com.fashionflow.dto;

public record PaymentIntentResponse(
    String clientSecret,
    String paymentIntentId,
    Long   amount,
    String currency
) {}