package com.growtogether.auth;

import static org.assertj.core.api.Assertions.*;
import com.growtogether.auth.dto.SignUpRequest;
import org.junit.jupiter.api.Test;

class SignupConsentPolicyTest {
    private SignUpRequest request(Boolean terms, Boolean privacy, String tv, String pv) {
        return new SignUpRequest("보호자", "p@example.com", "password123", terms, privacy, tv, pv);
    }
    @Test void requiresExplicitAcceptanceEvenOutsideHttpValidation() {
        var policy = new SignupConsentPolicy("t1", "p1");
        for (Boolean missing : new Boolean[]{null, false}) {
            assertThatThrownBy(() -> policy.validate(request(missing, true, "t1", "p1")))
                .isInstanceOf(AuthException.class).hasMessageContaining("Required consent");
            assertThatThrownBy(() -> policy.validate(request(true, missing, "t1", "p1")))
                .isInstanceOf(AuthException.class);
        }
    }
    @Test void acceptsOnlyBothApprovedVersions() {
        var policy = new SignupConsentPolicy("t1", "p1");
        assertThatCode(() -> policy.validate(request(true, true, "t1", "p1"))).doesNotThrowAnyException();
        for (String invalid : new String[]{null, "", "old"}) {
            assertThatThrownBy(() -> policy.validate(request(true, true, invalid, "p1"))).isInstanceOf(AuthException.class);
            assertThatThrownBy(() -> policy.validate(request(true, true, "t1", invalid))).isInstanceOf(AuthException.class);
        }
    }
    @Test void refusesSignupWhileEitherDocumentIsUnapproved() {
        for (var policy : new SignupConsentPolicy[]{new SignupConsentPolicy("", "p1"), new SignupConsentPolicy("t1", " ")})
            assertThatThrownBy(() -> policy.validate(request(true, true, "t1", "p1")))
                .isInstanceOf(AuthException.class).hasMessageContaining("not approved");
    }
}
