package com.nexdesk.dto.ticket;

import com.nexdesk.domain.enums.ApprovalStatus;
import jakarta.validation.constraints.NotNull;

public record ApprovalDecisionRequest(
        @NotNull ApprovalStatus decision,
        String comments
) {}
