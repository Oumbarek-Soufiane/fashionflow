package com.fashionflow.dto;

import java.math.BigDecimal;

public record OrderItemDTO(
    ProductDTO product,
    String     selectedSize,
    int        quantity,
    BigDecimal unitPrice
) {}