package com.fashionflow.dto;
import java.util.UUID;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.*;
import java.math.BigDecimal;
import java.util.List;

@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class CreateProductRequest {
    @NotBlank String name;
    String description;
    @NotNull BigDecimal price;
    BigDecimal originalPrice;
    UUID categoryId;
    @NotNull @Min(0) Integer stockQuantity;
    List<String> sizes;
    List<String> imageUrls;
    boolean isNew;
    boolean isSale;
}