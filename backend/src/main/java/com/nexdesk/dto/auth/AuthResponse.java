package com.nexdesk.dto.auth;

import com.nexdesk.dto.user.UserSummaryDto;

public record AuthResponse(
        String accessToken,
        String tokenType,
        long expiresInMs,
        UserSummaryDto user
) {}
