package com.fashionflow.dto;

import java.math.BigDecimal;
import java.util.List;

public record ProductFilterRequest(
    List<String> categories,
    BigDecimal   minPrice,
    BigDecimal   maxPrice,
    List<String> sizes,
    String       sortBy,
    String       search,
    Integer      page,
    Integer      pageSize
) implements java.io.Serializable {}