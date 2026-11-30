package fr.alb.backend.service;

import fr.alb.backend.repository.BannerImageRepository;
import fr.alb.backend.repository.EventRepository;
import fr.alb.backend.repository.NewsRepository;
import fr.alb.backend.repository.PageRepository;
import fr.alb.backend.repository.PartnerRepository;
import org.springframework.stereotype.Service;

/**
 * An image may be retrieved without authentication only when it is associated
 * with website content currently exposed through the public endpoints.
 * Uploads and media used exclusively by draft news/events or inactive banners
 * remain private.
 */
@Service
public class PublicMediaVisibilityService {

    private final NewsRepository newsRepository;
    private final EventRepository eventRepository;
    private final BannerImageRepository bannerImageRepository;
    private final PartnerRepository partnerRepository;
    private final PageRepository pageRepository;

    public PublicMediaVisibilityService(NewsRepository newsRepository,
            EventRepository eventRepository,
            BannerImageRepository bannerImageRepository,
            PartnerRepository partnerRepository,
            PageRepository pageRepository) {
        this.newsRepository = newsRepository;
        this.eventRepository = eventRepository;
        this.bannerImageRepository = bannerImageRepository;
        this.partnerRepository = partnerRepository;
        this.pageRepository = pageRepository;
    }

    public boolean isPublic(Long mediaId) {
        return newsRepository.existsByImage_IdAndPublishedTrue(mediaId)
                || eventRepository.existsByImage_IdAndPublishedTrue(mediaId)
                || bannerImageRepository.existsByImage_IdAndActiveTrue(mediaId)
                || partnerRepository.existsByImage_Id(mediaId)
                || pageRepository.existsByImage_Id(mediaId);
    }
}
