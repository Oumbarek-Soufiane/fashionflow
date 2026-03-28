package com.fashionflow.dto;

import java.math.BigDecimal;
import java.util.List;

public record CartDTO(
    List<CartItemDTO> items,
    int               totalItems,
    BigDecimal        subtotal
) {}