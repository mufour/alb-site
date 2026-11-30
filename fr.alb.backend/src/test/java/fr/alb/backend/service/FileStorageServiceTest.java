package fr.alb.backend.service;

import fr.alb.backend.exception.BadRequestException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.file.Files;
import java.nio.file.Path;

import static org.junit.jupiter.api.Assertions.*;

class FileStorageServiceTest {

    @TempDir
    Path uploadDirectory;

    private FileStorageService storage;

    @BeforeEach
    void setup() {
        storage = new FileStorageService(uploadDirectory.toString());
        storage.initialize();
    }

    @Test
    void rejectsFakeJpegWithTextContents() {
        var file = new MockMultipartFile("file", "fake.jpg", "image/jpeg", "not a JPEG".getBytes());
        assertThrows(BadRequestException.class, () -> storage.store(file));
    }

    @Test
    void rejectsMismatchedExtensionAndMimeType() {
        var file = new MockMultipartFile("file", "image.png", "image/jpeg", jpegHeader());
        assertThrows(BadRequestException.class, () -> storage.store(file));
    }

    @Test
    void rejectsOversizedFileBeforeWriting() throws Exception {
        byte[] bytes = new byte[5 * 1024 * 1024 + 1];
        var file = new MockMultipartFile("file", "huge.png", "image/png", bytes);
        assertThrows(BadRequestException.class, () -> storage.store(file));
        try (var files = Files.list(uploadDirectory)) {
            assertEquals(0, files.count());
        }
    }

    @Test
    void validJpegIsStoredWithRandomNameAndCanBeRead() throws Exception {
        var file = new MockMultipartFile("file", "photo.jpeg", "image/jpeg", jpegHeader());
        var stored = storage.store(file);
        assertNotEquals("photo.jpeg", stored.fileName());
        assertTrue(stored.fileName().endsWith(".jpeg"));
        assertTrue(Files.exists(uploadDirectory.resolve(stored.fileName())));
        assertTrue(storage.load(stored.fileName()).exists());
        storage.delete(stored.fileName());
        assertFalse(Files.exists(uploadDirectory.resolve(stored.fileName())));
    }

    @Test
    void acceptsPngSignature() {
        byte[] png = {(byte) 0x89, 'P', 'N', 'G', 13, 10, 26, 10, 0, 0, 0, 0};
        var file = new MockMultipartFile("file", "photo.png", "image/png", png);
        assertDoesNotThrow(() -> storage.store(file));
    }

    @Test
    void acceptsWebpSignature() {
        byte[] webp = {'R', 'I', 'F', 'F', 0, 0, 0, 0, 'W', 'E', 'B', 'P', 0, 0, 0, 0};
        var file = new MockMultipartFile("file", "photo.webp", "image/webp", webp);
        assertDoesNotThrow(() -> storage.store(file));
    }

    private static byte[] jpegHeader() {
        return new byte[] {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xE0, 0, 16, 0, 0};
    }
}
