package com.fashionflow.entity;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "user_behavior", indexes = {
    @Index(name = "idx_behavior_user",      columnList = "user_id"),
    @Index(name = "idx_behavior_product",   columnList = "product_id"),
    @Index(name = "idx_behavior_occurred",  columnList = "occurredAt"),
    @Index(name = "idx_behavior_user_prod", columnList = "user_id,product_id")
})
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class UserBehavior {
    @Id
    @GeneratedValue(strategy = GenerationType.SEQUENCE, generator = "behavior_seq")
    @SequenceGenerator(name = "behavior_seq", sequenceName = "user_behavior_seq", allocationSize = 50)
    private Long id;
    @Column(name = "user_id", nullable = false)
    private UUID userId;
    @Column(name = "product_id", nullable = false)
    private UUID productId;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private ActionType action;
    @Column(nullable = false)
    private Double score;
    @Builder.Default
    private LocalDateTime occurredAt = LocalDateTime.now();
    public enum ActionType {
        VIEW(1.0), WISHLIST(2.0), CART(3.0), PURCHASE(5.0),RATE(0.0);;
        public final double weight;
        ActionType(double weight) { this.weight = weight; }
    }
}