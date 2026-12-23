package com.nexdesk.dto.ticket;

import com.nexdesk.domain.entity.ChangeApproval;
import com.nexdesk.domain.enums.ApprovalStatus;
import com.nexdesk.dto.user.UserSummaryDto;

import java.time.Instant;

public record ChangeApprovalDto(
        Long id,
        ApprovalStatus decision,
        String comments,
        UserSummaryDto approver,
        Instant decidedAt
) {
    public static ChangeApprovalDto from(ChangeApproval a) {
        return new ChangeApprovalDto(a.getId(), a.getDecision(), a.getComments(), UserSummaryDto.from(a.getApprover()), a.getDecidedAt());
    }
}
