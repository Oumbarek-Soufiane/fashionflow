package com.fashionflow.service;

import com.fashionflow.dto.ProductDTO;
import com.fashionflow.dto.RecommendationResponse;
import com.fashionflow.entity.UserBehavior;
import com.fashionflow.repository.ProductRepository;
import com.fashionflow.repository.UserBehaviorRepository;
import io.github.resilience4j.circuitbreaker.annotation.CircuitBreaker;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import com.fashionflow.entity.Product;

@Service
@RequiredArgsConstructor
@Slf4j
public class RecommendationService {

    private final UserBehaviorRepository behaviorRepo;
    private final ProductRepository      productRepo;
    private final ProductService         productService;
    private final RestTemplate           restTemplate;

    @Value("${app.recommendation.service-url:http://localhost:8001}")
    private String aiServiceUrl;

    @Cacheable(value = "recommendations", key = "'personal:' + #userId")
    @CircuitBreaker(name = "aiService", fallbackMethod = "getTrendingFallback")
    public RecommendationResponse getPersonalized(UUID userId, int topK) {
        try {
            @SuppressWarnings("unchecked")
            var response = restTemplate.getForObject(
                aiServiceUrl + "/recommend/" + userId + "?topK=" + topK, Map.class);
            if (response == null) return getTrending(topK);

            @SuppressWarnings("unchecked")
            List<String> productIds = (List<String>) response.get("product_ids");
            if (productIds == null || productIds.isEmpty()) return getTrending(topK);

            List<UUID> uuids = productIds.stream().map(UUID::fromString).toList();
            List<ProductDTO> products = productRepo.findByIdIn(uuids)
                .stream().map(productService::toDTO).toList();

            return new RecommendationResponse(userId.toString(), products, "PERSONALIZED");
        } catch (Exception e) {
            log.warn("AI service unavailable, falling back to trending: {}", e.getMessage());
            return getTrending(topK);
        }
    }

    @Cacheable(value = "recommendations", key = "'trending:' + #topK")
    public RecommendationResponse getTrending(int topK) {
        List<ProductDTO> products = productService.getTrending(topK);
        return new RecommendationResponse(null, products, "TRENDING");
    }

    public RecommendationResponse getSimilar(UUID productId, int topK) {
        List<ProductDTO> products = productService.getTrending(topK);
        return new RecommendationResponse(null, products, "SIMILAR");
    }

    @Transactional
    public void trackBehavior(UUID userId, UUID productId, UserBehavior.ActionType action) {
        UserBehavior behavior = UserBehavior.builder()
            .userId(userId)
            .productId(productId)
            .action(action)
            .score(action.weight)
            .build();
        behaviorRepo.save(behavior);
    }

    @SuppressWarnings("unused")
    private RecommendationResponse getTrendingFallback(UUID userId, int topK, Throwable t) {
        return getTrending(topK);
    }

    @Transactional
    public void submitRating(UUID userId, UUID productId, double rating) {
        // 1. Save the rating to user_behavior (AI uses this!)
        UserBehavior behavior = UserBehavior.builder()
            .userId(userId)
            .productId(productId)
            .action(UserBehavior.ActionType.RATE)
            .score(rating) // The 1 to 5 stars!
            .build();
        behaviorRepo.save(behavior);

        // 2. Fetch the Product
        Product product = productRepo.findById(productId)
            .orElseThrow(() -> new RuntimeException("Product not found"));
            
        // 3. Do the math!
        List<UserBehavior> allRatings = behaviorRepo.findByProductIdAndAction(productId, UserBehavior.ActionType.RATE);
        double totalStars = allRatings.stream().mapToDouble(UserBehavior::getScore).sum();
        double newAverage = totalStars / allRatings.size();
        
        // Round to 1 decimal place (e.g., 4.5)
        newAverage = Math.round(newAverage * 10.0) / 10.0;

        // 4. Update and save the Product
        product.setAverageRating(newAverage);
        product.setReviewCount(allRatings.size());
        productRepo.save(product);
    }
}