package fr.alb.backend.service;

import fr.alb.backend.exception.BadRequestException;
import jakarta.annotation.PostConstruct;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.SequenceInputStream;
import java.net.MalformedURLException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class FileStorageService {

    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of("image/jpeg", "image/png", "image/webp");
    private static final Set<String> ALLOWED_EXTENSIONS = Set.of("jpg", "jpeg", "png", "webp");
    private static final long MAX_IMAGE_SIZE = 5L * 1024 * 1024;

    private final Path uploadRoot;

    public FileStorageService(@Value("${app.upload.dir:uploads}") String uploadDir) {
        this.uploadRoot = Path.of(uploadDir).toAbsolutePath().normalize();
    }

    @PostConstruct
    void initialize() {
        try {
            Files.createDirectories(uploadRoot);
        } catch (IOException exception) {
            throw new IllegalStateException("Impossible d'initialiser le dossier d'upload.", exception);
        }
    }

    public StoredFile store(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Le fichier est vide.");
        }

        if (file.getSize() > MAX_IMAGE_SIZE) {
            throw new BadRequestException("Le fichier dépasse la limite de 5 Mo.");
        }

        String contentType = file.getContentType();
        if (contentType == null || !ALLOWED_CONTENT_TYPES.contains(contentType.toLowerCase(Locale.ROOT))) {
            throw new BadRequestException("Type de fichier non autorisé. Formats acceptés : JPEG, PNG et WebP.");
        }

        String originalName = StringUtils.cleanPath(file.getOriginalFilename() == null ? "image" : file.getOriginalFilename());
        String extension = extensionOf(originalName);
        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new BadRequestException("Extension de fichier non autorisée.");
        }

        // The extension, declared MIME type and actual file header must agree.
        if (!matchesExtension(contentType.toLowerCase(Locale.ROOT), extension)) {
            throw new BadRequestException("L'extension ne correspond pas au type d'image.");
        }

        String storedName = UUID.randomUUID() + "." + extension;
        Path destination = uploadRoot.resolve(storedName).normalize();
        if (!destination.getParent().equals(uploadRoot)) {
            throw new BadRequestException("Chemin de fichier invalide.");
        }

        try (InputStream source = file.getInputStream()) {
            byte[] header = source.readNBytes(16);
            if (!matchesSignature(contentType.toLowerCase(Locale.ROOT), header)) {
                throw new BadRequestException("Le contenu ne correspond pas au format d'image annoncé.");
            }
            try (InputStream full = new SequenceInputStream(new ByteArrayInputStream(header), source)) {
                Files.copy(full, destination, StandardCopyOption.REPLACE_EXISTING);
            }
            return new StoredFile(storedName, "/api/media/file/" + storedName,
                    contentType.toLowerCase(Locale.ROOT), file.getSize());
        } catch (IOException exception) {
            try {
                Files.deleteIfExists(destination);
            } catch (IOException cleanupException) {
                exception.addSuppressed(cleanupException);
            }
            throw new BadRequestException("Impossible d'enregistrer le fichier.", exception);
        }
    }

    public Resource load(String storedName) {
        try {
            Path file = uploadRoot.resolve(storedName).normalize();
            if (!file.getParent().equals(uploadRoot)) {
                throw new BadRequestException("Chemin de fichier invalide.");
            }
            Resource resource = new UrlResource(file.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new fr.alb.backend.exception.ResourceNotFoundException("Le fichier n'a pas été trouvé.");
            }
            return resource;
        } catch (MalformedURLException exception) {
            throw new BadRequestException("Chemin de fichier invalide.", exception);
        }
    }

    public void delete(String storedName) {
        try {
            Files.deleteIfExists(uploadRoot.resolve(storedName).normalize());
        } catch (IOException exception) {
            throw new BadRequestException("Impossible de supprimer le fichier.", exception);
        }
    }

    private boolean matchesExtension(String contentType, String extension) {
        return switch (contentType) {
            case "image/jpeg" -> extension.equals("jpg") || extension.equals("jpeg");
            case "image/png" -> extension.equals("png");
            case "image/webp" -> extension.equals("webp");
            default -> false;
        };
    }

    /**
     * Basic magic-byte validation; not a full decoder or malware scanner.
     * Uploaded images must pass downstream content and rendering controls too.
     */
    private boolean matchesSignature(String contentType, byte[] header) {
        return switch (contentType) {
            case "image/jpeg" -> header.length >= 3
                    && (header[0] & 0xFF) == 0xFF
                    && (header[1] & 0xFF) == 0xD8
                    && (header[2] & 0xFF) == 0xFF;
            case "image/png" -> header.length >= 8
                    && (header[0] & 0xFF) == 0x89
                    && header[1] == 'P' && header[2] == 'N' && header[3] == 'G'
                    && header[4] == 13 && header[5] == 10 && header[6] == 26 && header[7] == 10;
            case "image/webp" -> header.length >= 12
                    && header[0] == 'R' && header[1] == 'I'
                    && header[2] == 'F' && header[3] == 'F'
                    && header[8] == 'W' && header[9] == 'E'
                    && header[10] == 'B' && header[11] == 'P';
            default -> false;
        };
    }

    private String extensionOf(String fileName) {
        int index = fileName.lastIndexOf('.');
        if (index < 0 || index == fileName.length() - 1) {
            throw new BadRequestException("Le fichier doit avoir une extension.");
        }
        return fileName.substring(index + 1).toLowerCase(Locale.ROOT);
    }

    public record StoredFile(String fileName, String filePath, String contentType, long size) {
    }
}
