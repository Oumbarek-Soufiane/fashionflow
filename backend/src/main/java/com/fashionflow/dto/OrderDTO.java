package com.fashionflow.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record OrderDTO(
    UUID               id,
    List<OrderItemDTO> items,
    String             status,
    BigDecimal         totalAmount,
    ShippingAddressDTO shippingAddress,
    String             stripePaymentIntentId,
    LocalDateTime      createdAt
) {}