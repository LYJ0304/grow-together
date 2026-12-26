package com.growtogether.user.dto;

import com.growtogether.user.UserConstraints;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record UpdateUserProfileRequest(
        @NotBlank
        @Size(max = UserConstraints.NAME_MAX_LENGTH)
        @Pattern(regexp = "(?sU).*[^\\s\\uFEFF].*") String name) {
}
