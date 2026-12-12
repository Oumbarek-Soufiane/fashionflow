package com.fashionflow.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.util.ReflectionTestUtils;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Unit tests for product image uploads, written to a temporary folder. */
class ImageUploadServiceTest {

    private static final String BASE_URL = "http://cdn.test/uploads";

    @TempDir
    Path uploadDir;

    private ImageUploadService service;

    @BeforeEach
    void setUp() {
        service = new ImageUploadService();
        ReflectionTestUtils.setField(service, "uploadDir", uploadDir.toString());
        ReflectionTestUtils.setField(service, "baseUrl", BASE_URL);
    }

    private static MockMultipartFile image(String name, String type, byte[] bytes) {
        return new MockMultipartFile("file", name, type, bytes);
    }

    @Test
    @DisplayName("stores a valid image under a random UUID name and returns its public URL")
    void uploadsValidImage() throws Exception {
        String url = service.uploadSingle(image("dress.png", "image/png", new byte[]{1, 2, 3}));

        assertThat(url).startsWith(BASE_URL + "/products/").endsWith(".png");
        String filename = url.substring(url.lastIndexOf('/') + 1);
        assertThat(filename).matches("[0-9a-f\\-]{36}\\.png");
        assertThat(Files.readAllBytes(uploadDir.resolve("products").resolve(filename))).containsExactly(1, 2, 3);
    }

    @Test
    @DisplayName("two uploads of the same file name never overwrite each other")
    void namesAreUnique() throws Exception {
        String a = service.uploadSingle(image("look.jpg", "image/jpeg", new byte[]{1}));
        String b = service.uploadSingle(image("look.jpg", "image/jpeg", new byte[]{2}));
        assertThat(a).isNotEqualTo(b);
    }

    @Test
    @DisplayName("rejects an empty file")
    void rejectsEmpty() {
        assertThatThrownBy(() -> service.uploadSingle(image("empty.png", "image/png", new byte[0])))
            .isInstanceOf(IllegalArgumentException.class).hasMessage("File is empty");
    }

    @Test
    @DisplayName("rejects files that are not images (e.g. a script disguised as upload)")
    void rejectsWrongType() {
        assertThatThrownBy(() -> service.uploadSingle(image("hack.js", "application/javascript", new byte[]{1})))
            .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("not allowed");
    }

    @Test
    @DisplayName("rejects images larger than 10 MB")
    void rejectsTooLarge() {
        byte[] big = new byte[10 * 1024 * 1024 + 1];
        assertThatThrownBy(() -> service.uploadSingle(image("huge.png", "image/png", big)))
            .isInstanceOf(IllegalArgumentException.class).hasMessageContaining("too large");
    }

    @Test
    @DisplayName("batch upload keeps the good files and skips the bad ones")
    void batchSkipsInvalid() {
        List<String> urls = service.uploadImages(List.of(
            image("a.webp", "image/webp", new byte[]{1}),
            image("b.txt", "text/plain", new byte[]{1}),
            image("c.gif", "image/gif", new byte[]{1})
        ));
        assertThat(urls).hasSize(2);
        assertThat(urls.get(0)).endsWith(".webp");
        assertThat(urls.get(1)).endsWith(".gif");
    }

    @Test
    @DisplayName("deleting an image removes the file from disk")
    void deletesImage() throws Exception {
        String url = service.uploadSingle(image("old.png", "image/png", new byte[]{9}));
        Path file = uploadDir.resolve("products").resolve(url.substring(url.lastIndexOf('/') + 1));
        assertThat(file).exists();

        service.deleteImage(url);
        assertThat(file).doesNotExist();
    }
}
