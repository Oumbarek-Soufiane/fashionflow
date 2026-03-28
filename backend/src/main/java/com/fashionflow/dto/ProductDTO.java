package com.fashionflow.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public record ProductDTO(
    UUID             id,
    String           name,
    String           description,
    CategoryDTO category,
    BigDecimal       price,
    BigDecimal       originalPrice,
    List<String>     sizes,
    List<String>     imageUrls,
    Integer          stockQuantity,
    Double           averageRating,
    Integer          reviewCount,
    Integer          viewCount,
    boolean          isNew,
    boolean          isSale,
    LocalDateTime    createdAt
) implements java.io.Serializable {}