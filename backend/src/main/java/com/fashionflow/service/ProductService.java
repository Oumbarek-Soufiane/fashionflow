package com.fashionflow.service;

import java.util.stream.Collectors; 
import com.fashionflow.dto.*;
import com.fashionflow.entity.Product;
import com.fashionflow.repository.ProductRepository;
import com.fashionflow.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.util.ArrayList;
import java.util.List;
import java.util.NoSuchElementException;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional(readOnly = true)
public class ProductService {
    private final ProductRepository productRepo;
    private final CategoryRepository categoryRepo;

    public Page<ProductDTO> getProducts(ProductFilterRequest filter) {
        // 1. Convert Category IDs (Strings) to UUIDs safely
        List<UUID> categoryIds = (filter.categories() != null && !filter.categories().isEmpty())
            ? filter.categories().stream().map(UUID::fromString).toList()
            : null;

        // 2. Setup Sorting
        Sort sort = buildSort(filter.sortBy());

        // 3. Setup Pagination
        int pageNum = (filter.page() != null) ? filter.page() : 0;
        int sizeNum = (filter.pageSize() != null) ? filter.pageSize() : 20;
        Pageable pageable = PageRequest.of(pageNum, sizeNum, sort);

        // 4. Clean Search String
        String safeSearch = (filter.search() == null) ? "" : filter.search();

        // 5. Query the DB
        return productRepo.findWithFilters(
            categoryIds, 
            filter.minPrice(), 
            filter.maxPrice(), 
            safeSearch, 
            pageable
        ).map(this::toDTO);
    }

    @Cacheable(value = "product_v2", key = "#id")
    public ProductDTO getById(UUID id) {
        return productRepo.findById(id)
            .map(this::toDTO)
            .orElseThrow(() -> new NoSuchElementException("Product not found: " + id));
    }

    @Transactional
    @CacheEvict(value = {"product_v2", "product"}, allEntries = true)
    public ProductDTO create(CreateProductRequest request, List<MultipartFile> images) {
        var category = categoryRepo.findById(request.getCategoryId())
            .orElseThrow(() -> new RuntimeException("Category not found"));
            
        Product product = Product.builder()
            .name(request.getName())
            .description(request.getDescription())
            .price(request.getPrice())
            .originalPrice(request.getOriginalPrice())
            .category(category)
            .stockQuantity(request.getStockQuantity())
            .isNew(request.isNew())
            .isSale(request.isSale())
            .imageUrls(request.getImageUrls() != null ? new ArrayList<>(request.getImageUrls()) : new ArrayList<>())
            .build();
            
        if (request.getSizes() != null) {
            product.setSizes(request.getSizes().stream()
                .map(s -> Product.Size.valueOf(s.toUpperCase()))
                .collect(Collectors.toList()));
        }
        return toDTO(productRepo.save(product));
    }

    @Transactional
    @CacheEvict(value = {"product_v2", "product"}, allEntries = true)
    public ProductDTO update(UUID id, CreateProductRequest request) {
        Product product = productRepo.findById(id)
            .orElseThrow(() -> new NoSuchElementException("Product not found: " + id));
            
        if (request.getName() != null)        product.setName(request.getName());
        if (request.getDescription() != null) product.setDescription(request.getDescription());
        if (request.getPrice() != null)       product.setPrice(request.getPrice());
        
        if (request.getCategoryId() != null) {
            var category = categoryRepo.findById(request.getCategoryId()).orElseThrow();
            product.setCategory(category);
        }
        if (request.getStockQuantity() != null) product.setStockQuantity(request.getStockQuantity());

        if (request.getImageUrls() != null) {
            product.setImageUrls(new ArrayList<>(request.getImageUrls()));
        }
        
        if (request.getSizes() != null) {
            product.setSizes(request.getSizes().stream()
                .map(s -> Product.Size.valueOf(s.toUpperCase()))
                .collect(Collectors.toList())); 
        }
        if (request.getOriginalPrice() != null) product.setOriginalPrice(request.getOriginalPrice());
        
        product.setNew(request.isNew());
        product.setSale(request.isSale());
        
        return toDTO(productRepo.save(product));
    }

    @Transactional
    @CacheEvict(value = {"product_v2", "product"}, allEntries = true)
    public void delete(UUID id) {
        productRepo.deleteById(id);
    }

    @Transactional
    public void trackView(UUID id) {
        productRepo.incrementViewCount(id);
    }

    public List<ProductDTO> getTrending(int topK) {
        return productRepo.findTop10ByOrderByViewCountDesc()
            .stream().limit(topK).map(this::toDTO).toList();
    }

    private Sort buildSort(String sortBy) {
        if (sortBy == null) return Sort.by("createdAt").descending();
        return switch (sortBy) {
            case "price_asc"  -> Sort.by("price").ascending();
            case "price_desc" -> Sort.by("price").descending();
            case "rating"     -> Sort.by("averageRating").descending();
            case "popular"    -> Sort.by("viewCount").descending();
            default           -> Sort.by("createdAt").descending();
        };
    }

    // 👇 THIS IS THE FIXED BULLETPROOF METHOD 👇
    public ProductDTO toDTO(Product p) {
        CategoryDTO catDto = null;
        
        // Safely check if category exists to prevent crashes
        if (p.getCategory() != null) {
            catDto = new CategoryDTO(
                p.getCategory().getId(), 
                p.getCategory().getName(), 
                p.getCategory().getDescription(),
                p.getCategory().getImageUrl() 
            );
        }

        return new ProductDTO(
            p.getId(), 
            p.getName(), 
            p.getDescription(),
            catDto, 
            p.getPrice(), 
            p.getOriginalPrice(),
            p.getSizes() != null ? p.getSizes().stream().map(Enum::name).toList() : new ArrayList<>(),
            p.getImageUrls(), 
            p.getStockQuantity(),
            p.getAverageRating(), 
            p.getReviewCount(),
            p.getViewCount(), 
            p.isNew(), 
            p.isSale(), 
            p.getCreatedAt()
        );
    }
}