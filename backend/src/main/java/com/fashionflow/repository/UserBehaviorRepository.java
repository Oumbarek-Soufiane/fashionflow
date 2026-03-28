package com.fashionflow.repository;
import com.fashionflow.entity.UserBehavior;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;

@Repository
public interface UserBehaviorRepository extends JpaRepository<UserBehavior, Long> {
    List<UserBehavior> findByUserIdOrderByOccurredAtDesc(UUID userId);

    @Query("""
        SELECT ub.productId, SUM(ub.score) as totalScore
        FROM UserBehavior ub
        WHERE ub.userId = :userId
        GROUP BY ub.productId
        ORDER BY totalScore DESC
        """)
    List<Object[]> findTopProductIdsByUser(@Param("userId") UUID userId);

    @Query("""
        SELECT ub.productId, COUNT(ub) as interactions
        FROM UserBehavior ub
        GROUP BY ub.productId
        ORDER BY interactions DESC
        """)
    List<Object[]> findTrendingProductIds(Pageable pageable);

    void deleteByUserIdAndProductIdAndAction(UUID userId, UUID productId, UserBehavior.ActionType action);
    List<UserBehavior> findByProductIdAndAction(UUID productId, UserBehavior.ActionType action);
}