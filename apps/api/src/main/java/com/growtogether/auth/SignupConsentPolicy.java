package com.growtogether.auth;

import com.growtogether.auth.dto.SignUpRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/** Validates acceptance against operator-approved document versions, not client claims. */
@Component
public class SignupConsentPolicy {
    private final String termsVersion;
    private final String privacyVersion;

    public SignupConsentPolicy(@Value("${app.signup.terms-version:}") String termsVersion,
            @Value("${app.signup.privacy-version:}") String privacyVersion) {
        this.termsVersion = termsVersion;
        this.privacyVersion = privacyVersion;
    }

    public void validate(SignUpRequest request) {
        if (!Boolean.TRUE.equals(request.termsAccepted()) || !Boolean.TRUE.equals(request.privacyAccepted()))
            throw new AuthException(HttpStatus.BAD_REQUEST, "CONSENT_REQUIRED", "Required consent is missing");
        // Empty configuration intentionally prevents unapproved draft documents from being accepted.
        if (termsVersion.isBlank() || privacyVersion.isBlank())
            throw new AuthException(HttpStatus.SERVICE_UNAVAILABLE, "LEGAL_DOCUMENTS_UNAVAILABLE", "Signup documents are not approved");
        if (!termsVersion.equals(request.termsVersion()) || !privacyVersion.equals(request.privacyVersion()))
            throw new AuthException(HttpStatus.BAD_REQUEST, "CONSENT_VERSION_MISMATCH", "Signup documents have changed");
    }
}
