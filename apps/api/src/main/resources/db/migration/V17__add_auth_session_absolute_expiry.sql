-- Preserve legacy expiration until each active session completes its first rotation.
ALTER TABLE auth_sessions
    ADD COLUMN absolute_expires_at TIMESTAMPTZ,
    ADD CONSTRAINT ck_auth_sessions_expiry_within_cap
        CHECK (absolute_expires_at IS NULL OR expires_at <= absolute_expires_at);
