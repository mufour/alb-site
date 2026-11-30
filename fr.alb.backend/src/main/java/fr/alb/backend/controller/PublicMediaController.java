package fr.alb.backend.controller;

import fr.alb.backend.dto.response.MediaResponse;
import fr.alb.backend.exception.ResourceNotFoundException;
import fr.alb.backend.service.MediaService;
import fr.alb.backend.service.PublicMediaVisibilityService;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/public/media")
public class PublicMediaController {

    private final MediaService mediaService;
    private final PublicMediaVisibilityService visibility;

    public PublicMediaController(MediaService mediaService, PublicMediaVisibilityService visibility) {
        this.mediaService = mediaService;
        this.visibility = visibility;
    }

    @GetMapping("/{id}/file")
    public ResponseEntity<Resource> publishedImage(@PathVariable Long id) {
        // Deny unpublished media without exposing whether it exists.
        if (!visibility.isPublic(id)) {
            throw new ResourceNotFoundException("Le média public n'a pas été trouvé.");
        }

        MediaResponse media = mediaService.getById(id);
        Resource file = mediaService.loadFile(id);
        MediaType type;
        try {
            type = MediaType.parseMediaType(media.getContentType());
        } catch (RuntimeException exception) {
            type = MediaType.APPLICATION_OCTET_STREAM;
        }

        return ResponseEntity.ok()
                .contentType(type)
                .cacheControl(CacheControl.noStore())
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.inline().filename(media.getFileName(), StandardCharsets.UTF_8).build().toString())
                .body(file);
    }
}
