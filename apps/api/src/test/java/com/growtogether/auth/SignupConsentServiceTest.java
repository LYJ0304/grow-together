package com.growtogether.auth;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.Mockito.*;
import com.growtogether.auth.dto.SignUpRequest;
import com.growtogether.auth.jwt.JwtTokenProvider;
import com.growtogether.user.User;
import java.time.*;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.security.crypto.password.PasswordEncoder;

class SignupConsentServiceTest {
    @Test void validatesBeforeWritesAndUsesServerTimeForAcceptedSignup() {
        var users = mock(AuthRepository.class);
        var encoder = mock(PasswordEncoder.class);
        when(encoder.encode(anyString())).thenReturn("hashed");
        var time = Instant.parse("2026-11-29T00:00:00Z");
        var auth = new AuthService(new SignupConsentPolicy("t1", "p1"), users,
            mock(AuthSessionRepository.class), mock(RefreshTokenRepository.class), encoder,
            mock(JwtTokenProvider.class), Clock.fixed(time, ZoneOffset.UTC), 3600, 7200);
        assertThatThrownBy(() -> auth.signup(new SignUpRequest("이름", "p@example.com", "password123", true, true, "old", "p1")))
            .isInstanceOf(AuthException.class);
        verifyNoInteractions(users);
        auth.signup(new SignUpRequest(" 이름 ", "P@example.com", "password123", true, true, "t1", "p1"));
        var saved = ArgumentCaptor.forClass(User.class);
        verify(users).saveAndFlush(saved.capture());
        assertThat(saved.getValue().getName()).isEqualTo("이름");
        assertThat(saved.getValue().getTermsVersion()).isEqualTo("t1");
        assertThat(saved.getValue().getPrivacyVersion()).isEqualTo("p1");
        assertThat(saved.getValue().getConsentedAt()).isEqualTo(time);
    }
}
