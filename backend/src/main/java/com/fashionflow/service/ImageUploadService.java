package com.fashionflow.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.*;
import java.util.*;

@Service
@Slf4j
public class ImageUploadService {

    @Value("${app.upload.dir:uploads}")
    private String uploadDir;

    @Value("${app.upload.base-url:http://localhost:8080/uploads}")
    private String baseUrl;

    private static final Set<String> ALLOWED_TYPES = Set.of(
        "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"
    );
    private static final long MAX_SIZE = 10 * 1024 * 1024; // 10MB

    public List<String> uploadImages(List<MultipartFile> files) {
        List<String> urls = new ArrayList<>();
        for (MultipartFile file : files) {
            try { urls.add(uploadSingle(file)); }
            catch (Exception e) { log.error("Failed to upload {}: {}", file.getOriginalFilename(), e.getMessage()); }
        }
        return urls;
    }

    public String uploadSingle(MultipartFile file) throws IOException {
        if (file.isEmpty()) throw new IllegalArgumentException("File is empty");
        if (!ALLOWED_TYPES.contains(file.getContentType()))
            throw new IllegalArgumentException("File type not allowed: " + file.getContentType());
        if (file.getSize() > MAX_SIZE)
            throw new IllegalArgumentException("File too large (max 10MB)");

        Path uploadPath = Paths.get(uploadDir, "products");
        Files.createDirectories(uploadPath);

        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename() : "image";
        String ext = originalName.contains(".") ? originalName.substring(originalName.lastIndexOf(".")) : ".jpg";
        String filename = UUID.randomUUID() + ext;

        Path filePath = uploadPath.resolve(filename);
        Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

        String url = baseUrl + "/products/" + filename;
        log.info("Uploaded image: {}", url);
        return url;
    }

    public void deleteImage(String imageUrl) {
        try {
            String filename = imageUrl.substring(imageUrl.lastIndexOf("/") + 1);
            Path filePath = Paths.get(uploadDir, "products", filename);
            Files.deleteIfExists(filePath);
        } catch (Exception e) {
            log.warn("Could not delete image {}: {}", imageUrl, e.getMessage());
        }
    }
}
