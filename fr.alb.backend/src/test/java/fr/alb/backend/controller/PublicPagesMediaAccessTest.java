package fr.alb.backend.controller;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "ALB_ADMIN_PASSWORD=test-only-secret",
        "spring.flyway.enabled=false",
        "spring.datasource.url=jdbc:h2:mem:albpublictest;DB_CLOSE_DELAY=-1"
})
@AutoConfigureMockMvc
class PublicPagesMediaAccessTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void publicPagesAreReadableWithoutAuthentication() throws Exception {
        mvc.perform(get("/api/public/pages")).andExpect(status().isOk());
    }

    @Test
    void missingPublicImageReturnsNotFoundRatherThanUnauthorized() throws Exception {
        mvc.perform(get("/api/public/media/999999999/file")).andExpect(status().isNotFound());
    }

    @Test
    void privateMediaEndpointStillRequiresAdmin() throws Exception {
        mvc.perform(get("/api/media/999999999/file")).andExpect(status().isUnauthorized());
    }
}
