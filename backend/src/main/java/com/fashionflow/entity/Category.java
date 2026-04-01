package com.fashionflow.entity;
import java.util.List;
import java.util.ArrayList;
import jakarta.persistence.*;
import lombok.*;
import java.util.UUID;
import java.io.Serializable;

@Entity
@Table(name = "categories")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Category implements Serializable {
    
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, unique = true)
    private String name;

    @Column(length = 500)
    private String description;
    @Lob
    @Column(name = "image_url", columnDefinition = "TEXT") 
    private String imageUrl;

    // 👇 ADD THIS SECTION 👇
    @OneToMany(
        mappedBy = "category", 
        cascade = CascadeType.ALL, 
        orphanRemoval = true
    )
    @Builder.Default // Ensures the list isn't null when using Lombok @Builder
    private List<Product> products = new ArrayList<>();
}