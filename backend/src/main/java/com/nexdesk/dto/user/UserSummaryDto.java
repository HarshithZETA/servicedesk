package com.nexdesk.dto.user;

import com.nexdesk.domain.entity.User;
import com.nexdesk.domain.enums.RoleName;

import java.time.Instant;

public record UserSummaryDto(
        Long id,
        String fullName,
        String email,
        String department,
        String jobTitle,
        String phone,
        RoleName role,
        boolean active,
        Instant createdAt
) {
    public static UserSummaryDto from(User u) {
        if (u == null) return null;
        return new UserSummaryDto(
                u.getId(), u.getFullName(), u.getEmail(),
                u.getDepartment(), u.getJobTitle(), u.getPhone(),
                u.getRole().getName(), u.isActive(), u.getCreatedAt()
        );
    }
}
