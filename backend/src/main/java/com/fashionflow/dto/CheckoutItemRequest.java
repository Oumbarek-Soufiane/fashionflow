package com.fashionflow.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import java.util.UUID;

public record CheckoutItemRequest(
    @NotNull UUID   productId,
    @NotNull String size,
    @Min(1)  int    quantity
) {}