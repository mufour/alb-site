package fr.alb.backend.controller;

import org.junit.jupiter.api.Test;
import java.nio.charset.StandardCharsets;
import static org.junit.jupiter.api.Assertions.assertTrue;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "ALB_ADMIN_PASSWORD=test-only-secret",
        "spring.flyway.enabled=false",
        "spring.datasource.url=jdbc:h2:mem:albbackoffice;DB_CLOSE_DELAY=-1"
})
@AutoConfigureMockMvc
class BackofficeResourcesSecurityTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void anonymousVisitorCanLoadLoginPageAndStaticAssets() throws Exception {
        mvc.perform(get("/backoffice/index.html"))
                .andExpect(status().isOk())
                .andExpect(result -> assertTrue(
                        new String(result.getResponse().getContentAsByteArray(), StandardCharsets.UTF_8)
                                .contains("Amicale Laïque de Bacalan")));
        mvc.perform(get("/backoffice/styles.css")).andExpect(status().isOk());
        mvc.perform(get("/backoffice/app.js")).andExpect(status().isOk());
    }

    @Test
    void adminEndpointRemainsProtectedWhileLoginPageIsPublic() throws Exception {
        mvc.perform(get("/api/admin/news")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/pages")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/media")).andExpect(status().isUnauthorized());
    }

    @Test
    void backofficeStaticPathDoesNotEnableAnonymousWrites() throws Exception {
        mvc.perform(post("/backoffice/index.html")).andExpect(status().isForbidden());
    }
}
