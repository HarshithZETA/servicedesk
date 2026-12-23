package com.nexdesk.dto.user;

import com.nexdesk.domain.enums.RoleName;
import jakarta.validation.constraints.Size;

public record UpdateUserRequest(
        @Size(min = 2, max = 120) String fullName,
        String department,
        String jobTitle,
        String phone,
        RoleName role,
        Boolean active,
        @Size(min = 8, max = 100) String password
) {}
