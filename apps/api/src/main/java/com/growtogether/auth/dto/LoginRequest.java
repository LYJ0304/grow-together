package com.growtogether.auth.dto;

import com.growtogether.user.UserConstraints;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
    @NotBlank
    @Email
    @Size(max = UserConstraints.EMAIL_MAX_LENGTH)
    String email,

    @NotBlank
    @Size(min = 8, max = 72)
    String password
) {
    @Override public String toString() { return "LoginRequest[redacted]"; }
}
