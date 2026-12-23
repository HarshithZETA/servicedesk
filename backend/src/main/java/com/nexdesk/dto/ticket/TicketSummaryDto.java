package com.nexdesk.dto.ticket;

import com.nexdesk.domain.entity.Ticket;
import com.nexdesk.domain.enums.ApprovalStatus;
import com.nexdesk.domain.enums.TicketPriority;
import com.nexdesk.domain.enums.TicketStatus;
import com.nexdesk.domain.enums.TicketType;
import com.nexdesk.dto.category.CategoryDto;
import com.nexdesk.dto.user.UserSummaryDto;

import java.time.Instant;

public record TicketSummaryDto(
        Long id,
        String ticketNumber,
        String title,
        TicketType ticketType,
        CategoryDto category,
        TicketPriority priority,
        TicketStatus status,
        UserSummaryDto createdBy,
        UserSummaryDto assignedTo,
        Instant slaDeadline,
        boolean slaBreached,
        ApprovalStatus approvalStatus,
        Instant createdAt,
        Instant updatedAt,
        Instant resolvedAt
) {
    public static TicketSummaryDto from(Ticket t) {
        return new TicketSummaryDto(
                t.getId(), t.getTicketNumber(), t.getTitle(), t.getTicketType(),
                CategoryDto.from(t.getCategory()), t.getPriority(), t.getStatus(),
                UserSummaryDto.from(t.getCreatedBy()), UserSummaryDto.from(t.getAssignedTo()),
                t.getSlaDeadline(), t.isSlaBreached(), t.getApprovalStatus(),
                t.getCreatedAt(), t.getUpdatedAt(), t.getResolvedAt()
        );
    }
}
