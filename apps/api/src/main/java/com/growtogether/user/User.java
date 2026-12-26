package com.growtogether.user;

import java.time.Instant;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "users", uniqueConstraints = @UniqueConstraint(name = "uk_users_email", columnNames = "email"))
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = UserConstraints.NAME_MAX_LENGTH)
    private String name;

    @Column(nullable = false, length = UserConstraints.EMAIL_MAX_LENGTH)
    private String email;

    @Column(name = "password_hash", nullable = false, length = 255)
    private String passwordHash;

    @Column(name = "terms_version", length = 64)
    private String termsVersion;

    @Column(name = "privacy_version", length = 64)
    private String privacyVersion;

    @Column(name = "consented_at")
    private Instant consentedAt;

    public void recordSignupConsent(String termsVersion, String privacyVersion, Instant consentedAt) {
        this.termsVersion = termsVersion;
        this.privacyVersion = privacyVersion;
        this.consentedAt = consentedAt;
    }

    public void rename(String name) {
        this.name = name;
    }

    public User(String name, String email, String passwordHash) {
        this.name = name;
        this.email = email;
        this.passwordHash = passwordHash;
    }
}
