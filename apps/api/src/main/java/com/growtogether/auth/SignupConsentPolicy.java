package com.growtogether.auth;

import com.growtogether.auth.dto.SignUpRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

/** Validates acceptance against operator-approved document versions, not client claims. */
@Component
public class SignupConsentPolicy {
    private final String approvedTermsVersion;
    private final String approvedPrivacyVersion;

    public SignupConsentPolicy(@Value("${app.signup.terms-version:}") String approvedTermsVersion,
            @Value("${app.signup.privacy-version:}") String approvedPrivacyVersion) {
        this.approvedTermsVersion = approvedTermsVersion;
        this.approvedPrivacyVersion = approvedPrivacyVersion;
    }

    public void validate(SignUpRequest request) {
        if (approvedTermsVersion.isBlank() || approvedPrivacyVersion.isBlank())
            throw new AuthException(HttpStatus.SERVICE_UNAVAILABLE, "LEGAL_DOCUMENTS_UNAVAILABLE", "Signup documents are not approved");
        if (!approvedTermsVersion.equals(request.termsVersion())
                || !approvedPrivacyVersion.equals(request.privacyVersion()))
            throw new AuthException(HttpStatus.BAD_REQUEST, "CONSENT_VERSION_MISMATCH", "Signup documents have changed");
    }
}
