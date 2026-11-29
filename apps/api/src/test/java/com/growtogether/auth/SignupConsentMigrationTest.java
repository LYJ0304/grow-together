package com.growtogether.auth;

import static org.assertj.core.api.Assertions.*;
import java.sql.DriverManager;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

@Testcontainers(disabledWithoutDocker = true)
class SignupConsentMigrationTest {
    @Container static PostgreSQLContainer<?> pg = new PostgreSQLContainer<>("postgres:16-alpine");
    @Test void preservesLegacyAccountsAndRejectsPartialConsent() throws Exception {
        Flyway.configure().dataSource(pg.getJdbcUrl(), pg.getUsername(), pg.getPassword())
            .locations("classpath:db/migration").target("15").load().migrate();
        try (var connection = DriverManager.getConnection(pg.getJdbcUrl(), pg.getUsername(), pg.getPassword());
                var statement = connection.createStatement()) {
            statement.execute("INSERT INTO users(name,email,password_hash) VALUES ('Legacy','legacy@example.com','hash')");
            Flyway.configure().dataSource(pg.getJdbcUrl(), pg.getUsername(), pg.getPassword())
                .locations("classpath:db/migration").load().migrate();
            try (var rows = statement.executeQuery("SELECT terms_version,privacy_version,consented_at FROM users WHERE email='legacy@example.com'")) {
                assertThat(rows.next()).isTrue();
                for (int column=1; column<=3; column++) assertThat(rows.getObject(column)).isNull();
            }
            assertThatThrownBy(() -> statement.execute("UPDATE users SET terms_version='t1' WHERE email='legacy@example.com'"))
                .isInstanceOf(java.sql.SQLException.class);
            statement.execute("UPDATE users SET terms_version='t1',privacy_version='p1',consented_at=CURRENT_TIMESTAMP WHERE email='legacy@example.com'");
            statement.execute("DELETE FROM users WHERE email='legacy@example.com'");
            try (var rows = statement.executeQuery("SELECT COUNT(*) FROM users")) { rows.next(); assertThat(rows.getInt(1)).isZero(); }
        }
    }
}
