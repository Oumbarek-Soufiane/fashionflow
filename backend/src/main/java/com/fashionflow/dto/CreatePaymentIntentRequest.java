package com.fashionflow.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record CreatePaymentIntentRequest(
    @NotNull @Min(1) Long   amount,
    @NotBlank        String currency
) {}