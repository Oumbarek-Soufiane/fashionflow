package com.fashionflow.controller;

import com.fashionflow.service.ImageUploadService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor // This injects your ImageUploadService automatically
public class FileUploadController {

    private final ImageUploadService imageUploadService;

    @PostMapping("/upload/images")
    @PreAuthorize("hasRole('ADMIN')") // Only admins can upload
    public ResponseEntity<Map<String, List<String>>> uploadMultipleFiles(
            @RequestParam("files") List<MultipartFile> files // Matches Angular's 'files' exactly
    ) {
        try {
            // 1. Let your service handle the saving
            List<String> uploadedUrls = imageUploadService.uploadImages(files);
            
            // 2. Return the exact format Angular wants: { "urls": ["http..."] }
            return ResponseEntity.ok(Map.of("urls", uploadedUrls));
            
        } catch (Exception e) {
            return ResponseEntity.internalServerError().build();
        }
    }
}