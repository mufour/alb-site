package fr.alb.backend.controller;

import fr.alb.backend.dto.response.PageResponse;
import fr.alb.backend.service.PageService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Published website pages. Pages currently have no draft/published state. */
@RestController
@RequestMapping("/api/public/pages")
public class PublicPageController {

    private final PageService pageService;

    public PublicPageController(PageService pageService) {
        this.pageService = pageService;
    }

    @GetMapping
    public List<PageResponse> list() {
        return pageService.getAll();
    }

    @GetMapping("/{slug}")
    public PageResponse bySlug(@PathVariable String slug) {
        return pageService.getBySlug(slug);
    }
}
