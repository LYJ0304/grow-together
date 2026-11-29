package com.growtogether.auth;

import static org.mockito.BDDMockito.then;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import com.growtogether.common.config.SecurityConfig;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@WebMvcTest(AuthController.class)
@Import(SecurityConfig.class)
class SignupConsentControllerTest {
    @Autowired MockMvc mvc;
    @MockitoBean AuthService auth;
    @MockitoBean JwtDecoder jwtDecoder;

    @Test void rejectsMissingFalseAndNullConsentBeforeService() throws Exception {
        for (String consent : new String[]{"", ",\"termsAccepted\":false,\"privacyAccepted\":true",
                ",\"termsAccepted\":true,\"privacyAccepted\":false",
                ",\"termsAccepted\":null,\"privacyAccepted\":null"}) {
            mvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON)
                    .content("{\"name\":\"보호자\",\"email\":\"parent@example.com\",\"password\":\"password123\""
                        + consent + ",\"termsVersion\":\"test-terms-v1\",\"privacyVersion\":\"test-privacy-v1\"}"))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        }
        then(auth).shouldHaveNoInteractions();
    }

    @Test void rejectsMissingDocumentVersions() throws Exception {
        mvc.perform(post("/api/v1/auth/signup").contentType(MediaType.APPLICATION_JSON)
            .content("""
                {"name":"보호자","email":"p@example.com","password":"password123",
                 "termsAccepted":true,"privacyAccepted":true}
                """))
            .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        then(auth).shouldHaveNoInteractions();
    }
}
