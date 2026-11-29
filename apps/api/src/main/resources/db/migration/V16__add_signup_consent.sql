-- NULL means no recorded consent for existing accounts. Never backfill acceptance.
ALTER TABLE users ADD COLUMN terms_version VARCHAR(64);
ALTER TABLE users ADD COLUMN privacy_version VARCHAR(64);
ALTER TABLE users ADD COLUMN consented_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE users ADD CONSTRAINT ck_users_signup_consent_complete CHECK (
    (terms_version IS NULL AND privacy_version IS NULL AND consented_at IS NULL)
    OR (terms_version IS NOT NULL AND LENGTH(TRIM(terms_version)) > 0
        AND privacy_version IS NOT NULL AND LENGTH(TRIM(privacy_version)) > 0
        AND consented_at IS NOT NULL)
);
