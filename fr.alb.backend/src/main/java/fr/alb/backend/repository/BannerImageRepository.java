package fr.alb.backend.repository;

import fr.alb.backend.model.entity.BannerImage;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface BannerImageRepository extends JpaRepository<BannerImage, Long> {

    List<BannerImage> findByActiveTrueOrderByDisplayOrderAsc();
    Optional<BannerImage> findByTitle(String title);
    boolean existsByImage_IdAndActiveTrue(Long imageId);
}