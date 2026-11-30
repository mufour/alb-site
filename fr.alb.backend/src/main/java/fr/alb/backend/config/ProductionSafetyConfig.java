package fr.alb.backend.config;

import java.nio.file.Path;

import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.core.env.Environment;

/** Reject unsafe or incomplete production startup configuration. */
@Configuration
@Profile("prod")
public class ProductionSafetyConfig {

    @Bean
    ApplicationRunner verifyProductionConfiguration(Environment environment) {
        return args -> {
            String password = environment.getProperty("ALB_ADMIN_PASSWORD", "");
            if (password.length() < 12 || password.isBlank()) {
                throw new IllegalStateException(
                        "Production: ALB_ADMIN_PASSWORD doit contenir au moins 12 caractères.");
            }
            String uploadDir = environment.getProperty("ALB_UPLOAD_DIR", "");
            if (uploadDir.isBlank() || !Path.of(uploadDir).isAbsolute()) {
                throw new IllegalStateException(
                        "Production: ALB_UPLOAD_DIR doit être un chemin absolu vers un volume persistant.");
            }
        };
    }
}
