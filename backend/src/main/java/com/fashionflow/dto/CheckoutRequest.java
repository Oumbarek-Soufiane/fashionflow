package com.fashionflow.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

public record CheckoutRequest(
    @NotEmpty List<CheckoutItemRequest> items,
    @NotNull  ShippingAddressDTO shippingAddress
) {}