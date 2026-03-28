package com.fashionflow.controller;

import com.fashionflow.dto.CreateProductRequest;
import com.fashionflow.dto.ProductDTO;
import com.fashionflow.dto.ProductFilterRequest;
import com.fashionflow.service.ProductService;
import com.fashionflow.service.RecommendationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import com.fashionflow.repository.UserRepository;
import com.fashionflow.entity.User;

@RestController
@RequestMapping("/api/products")
@RequiredArgsConstructor
public class ProductController {
    private final ProductService productService;
    private final RecommendationService recommendationService; 
    private final UserRepository userRepository;

    @GetMapping
    public ResponseEntity<Page<ProductDTO>> getProducts(
        @RequestParam(required = false) List<String> categories,
        @RequestParam(required = false) BigDecimal minPrice,
        @RequestParam(required = false) BigDecimal maxPrice,
        @RequestParam(required = false) List<String> sizes,
        @RequestParam(defaultValue = "newest") String sortBy,
        @RequestParam(required = false) String search,
        @RequestParam(defaultValue = "0")  int page,
        @RequestParam(defaultValue = "20") int pageSize
    ) {
        ProductFilterRequest filter = new ProductFilterRequest(
            categories, minPrice, maxPrice, sizes, sortBy, search, page, pageSize
        );
        return ResponseEntity.ok(productService.getProducts(filter));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ProductDTO> getProduct(@PathVariable UUID id) {
        return ResponseEntity.ok(productService.getById(id));
    }

    @PostMapping // Removed the 'consumes' requirement
    public ResponseEntity<ProductDTO> createProduct(
        @RequestBody @Valid CreateProductRequest request // Changed @RequestPart to @RequestBody
    ) {
        // Since the images are already uploaded by the time this is called, 
        // the URLs are inside 'request'. We just pass an empty list for the files.
        return ResponseEntity.status(HttpStatus.CREATED)
            .body(productService.create(request, List.of()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ProductDTO> updateProduct(
        @PathVariable UUID id,
        @RequestBody CreateProductRequest request
    ) {
        return ResponseEntity.ok(productService.update(id, request));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProduct(@PathVariable UUID id) {
        productService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/stock")
    public ResponseEntity<Void> updateStock(
        @PathVariable UUID id,
        @RequestBody Map<String, Integer> body
    ) {
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{productId}/rate")
    public ResponseEntity<Void> rateProduct(
            @PathVariable UUID productId, 
            @RequestParam double rating,
            @AuthenticationPrincipal UserDetails userDetails) { 
            
        // Look up the user's UUID using their email (just like in OrderController!)
        UUID userId = userRepository.findByEmail(userDetails.getUsername())
            .map(User::getId)
            .orElseThrow(() -> new RuntimeException("User not found"));
            
        recommendationService.submitRating(userId, productId, rating);
        return ResponseEntity.ok().build();
    }

}