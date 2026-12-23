package com.nexdesk.dto.user;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record UpdateProfileRequest(
        @NotBlank @Size(min = 2, max = 120) String fullName,
        String department,
        String jobTitle,
        String phone
) {}
