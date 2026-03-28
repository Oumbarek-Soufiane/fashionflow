package com.fashionflow.dto;

import java.util.List;

public record RecommendationResponse(
    String           userId,
    List<ProductDTO> products,
    String           type
) {}