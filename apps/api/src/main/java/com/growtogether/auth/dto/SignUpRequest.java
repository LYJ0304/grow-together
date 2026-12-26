package com.growtogether.auth.dto;

import com.growtogether.user.UserConstraints;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SignUpRequest(
    @NotBlank
    @Size(max = UserConstraints.NAME_MAX_LENGTH)
    String name,

    @NotBlank
    @Email
    @Size(max = UserConstraints.EMAIL_MAX_LENGTH)
    String email,

    @NotBlank
    @Size(min = 8, max = 72)
    String password,

    @NotNull @AssertTrue Boolean termsAccepted,
    @NotNull @AssertTrue Boolean privacyAccepted,
    @NotBlank @Size(max = 64) String termsVersion,
    @NotBlank @Size(max = 64) String privacyVersion
) {
    @Override public String toString() { return "SignUpRequest[redacted]"; }
}
