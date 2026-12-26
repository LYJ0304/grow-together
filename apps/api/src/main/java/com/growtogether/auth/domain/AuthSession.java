package com.growtogether.auth.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "auth_sessions")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class AuthSession {
    @Id
    private UUID id;
    @Column(name = "user_id", nullable = false)
    private Long userId;
    @Column(name = "expires_at", nullable = false)
    private Instant expiresAt;
    @Column(name = "absolute_expires_at")
    private Instant absoluteExpiresAt;
    @Column(nullable = false)
    private boolean revoked;

    public AuthSession(Long userId, Instant now, long idleSeconds, long maxSeconds) {
        this.id = UUID.randomUUID();
        this.userId = userId;
        renew(now, idleSeconds, maxSeconds);
    }

    public void renew(Instant now, long idleSeconds, long maxSeconds) {
        // Existing sessions have no recorded login time. Start their cap on the first valid rotation.
        if (absoluteExpiresAt == null) absoluteExpiresAt = now.plusSeconds(maxSeconds);
        Instant idleExpiry = now.plusSeconds(idleSeconds);
        expiresAt = idleExpiry.isBefore(absoluteExpiresAt) ? idleExpiry : absoluteExpiresAt;
    }

    public boolean isActive(Instant now) { return !revoked && expiresAt.isAfter(now); }
    public void revoke() { revoked = true; }
}
