package fr.alb.backend.service;

import fr.alb.backend.repository.BannerImageRepository;
import fr.alb.backend.repository.EventRepository;
import fr.alb.backend.repository.NewsRepository;
import fr.alb.backend.repository.PageRepository;
import fr.alb.backend.repository.PartnerRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.*;

class PublicMediaVisibilityServiceTest {

    private NewsRepository news;
    private EventRepository events;
    private BannerImageRepository banners;
    private PartnerRepository partners;
    private PageRepository pages;
    private PublicMediaVisibilityService service;

    @BeforeEach
    void setup() {
        news = mock(NewsRepository.class);
        events = mock(EventRepository.class);
        banners = mock(BannerImageRepository.class);
        partners = mock(PartnerRepository.class);
        pages = mock(PageRepository.class);
        service = new PublicMediaVisibilityService(news, events, banners, partners, pages);
    }

    @Test
    void unpublishedAndUnusedMediaRemainsPrivate() {
        assertFalse(service.isPublic(7L));
        verify(news).existsByImage_IdAndPublishedTrue(7L);
        verify(events).existsByImage_IdAndPublishedTrue(7L);
        verify(banners).existsByImage_IdAndActiveTrue(7L);
        verify(partners).existsByImage_Id(7L);
        verify(pages).existsByImage_Id(7L);
    }

    @Test
    void publishedNewsMediaIsPublic() {
        when(news.existsByImage_IdAndPublishedTrue(3L)).thenReturn(true);
        assertTrue(service.isPublic(3L));
        verifyNoInteractions(events, banners, partners, pages);
    }

    @Test
    void activeBannerMediaIsPublic() {
        when(banners.existsByImage_IdAndActiveTrue(8L)).thenReturn(true);
        assertTrue(service.isPublic(8L));
    }

    @Test
    void pageImageIsPublic() {
        when(pages.existsByImage_Id(9L)).thenReturn(true);
        assertTrue(service.isPublic(9L));
    }
}
