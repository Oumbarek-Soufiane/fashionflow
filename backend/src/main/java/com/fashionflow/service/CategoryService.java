package com.fashionflow.service;

import com.fashionflow.dto.CategoryDTO;
import com.fashionflow.entity.Category;
import com.fashionflow.repository.CategoryRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class CategoryService {

    private final CategoryRepository categoryRepo;

    public List<CategoryDTO> getAllCategories() {
        return categoryRepo.findAll().stream()
            .map(c -> new CategoryDTO(c.getId(), c.getName(), c.getDescription(), c.getImageUrl()))
            .toList();
    }

    @Transactional
    public CategoryDTO createCategory(CategoryDTO request) {
        if (categoryRepo.existsByNameIgnoreCase(request.name())) {
            throw new RuntimeException("Category already exists!");
        }
        Category category = Category.builder()
            .name(request.name())
            .description(request.description())
            .imageUrl(request.imageUrl()) 
            .build();
        category = categoryRepo.save(category);
        return new CategoryDTO(category.getId(), category.getName(), category.getDescription(), category.getImageUrl());
    }

    @Transactional
    public CategoryDTO updateCategory(UUID id, CategoryDTO request) {
        Category category = categoryRepo.findById(id)
                                        .orElseThrow(() -> new RuntimeException("Category not found!"));
        
        if (!category.getName().equalsIgnoreCase(request.name()) && 
            categoryRepo.existsByNameIgnoreCase(request.name())) {
            throw new RuntimeException("Category name already exists!");
        }

        category.setName(request.name());
        category.setDescription(request.description());
        category.setImageUrl(request.imageUrl()); 
        
        category = categoryRepo.save(category);
        
        return new CategoryDTO(category.getId(), category.getName(), category.getDescription(), category.getImageUrl());
    }

    @Transactional
    public void deleteCategory(UUID id) {
        categoryRepo.deleteById(id);
    }
}