package fr.alb.backend.config;

import org.junit.jupiter.api.Test;
import org.springframework.boot.DefaultApplicationArguments;
import org.springframework.mock.env.MockEnvironment;

import static org.junit.jupiter.api.Assertions.*;

class ProductionSafetyConfigTest {

    private final ProductionSafetyConfig config = new ProductionSafetyConfig();
    private final DefaultApplicationArguments arguments = new DefaultApplicationArguments(new String[0]);

    @Test
    void refusesMissingAdminPassword() {
        var env = new MockEnvironment().withProperty("ALB_UPLOAD_DIR", "/data/uploads");
        assertThrows(IllegalStateException.class,
                () -> config.verifyProductionConfiguration(env).run(arguments));
    }

    @Test
    void refusesRelativeUploadDirectory() {
        var env = new MockEnvironment()
                .withProperty("ALB_ADMIN_PASSWORD", "a".repeat(16))
                .withProperty("ALB_UPLOAD_DIR", "uploads");
        assertThrows(IllegalStateException.class,
                () -> config.verifyProductionConfiguration(env).run(arguments));
    }

    @Test
    void acceptsAbsoluteVolumeAndStrongAdminPassword() {
        var env = new MockEnvironment()
                .withProperty("ALB_ADMIN_PASSWORD", "a".repeat(16))
                .withProperty("ALB_UPLOAD_DIR", "/data/uploads");
        assertDoesNotThrow(() -> config.verifyProductionConfiguration(env).run(arguments));
    }
}
