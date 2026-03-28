package com.fashionflow.repository;
import com.fashionflow.entity.Product;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.*;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;

@Repository
public interface ProductRepository extends JpaRepository<Product, UUID>, JpaSpecificationExecutor<Product> {
    @Query("""
        SELECT p FROM Product p
        WHERE (:categories IS NULL OR p.category.id IN :categories)
        AND (:minPrice IS NULL OR p.price >= :minPrice)
        AND (:maxPrice IS NULL OR p.price <= :maxPrice)
        AND LOWER(p.name) LIKE LOWER(CONCAT('%', :search, '%'))
    """)

    Page<Product> findWithFilters(
        @Param("categories") List<UUID> categories, // Changed from Enum to UUID
        @Param("minPrice")   BigDecimal minPrice,
        @Param("maxPrice")   BigDecimal maxPrice,
        @Param("search")     String search,
        Pageable pageable
    );

    @Modifying
    @Query("UPDATE Product p SET p.viewCount = p.viewCount + 1 WHERE p.id = :id")
    void incrementViewCount(@Param("id") UUID id);

    @Modifying
    @Query("UPDATE Product p SET p.stockQuantity = p.stockQuantity - :qty WHERE p.id = :id AND p.stockQuantity >= :qty")
    int decrementStock(@Param("id") UUID id, @Param("qty") int qty);

    List<Product> findTop10ByOrderByViewCountDesc();
    List<Product> findTop10ByOrderByCreatedAtDesc();
    List<Product> findByIdIn(List<UUID> ids);
    long countByStockQuantityLessThan(int threshold);
}