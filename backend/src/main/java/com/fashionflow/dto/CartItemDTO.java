package com.fashionflow.dto;

public record CartItemDTO(
    ProductDTO product,
    String     selectedSize,
    int        quantity
) {}