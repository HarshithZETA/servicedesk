package com.nexdesk.dto.ticket;

import com.nexdesk.domain.entity.Ticket;
import com.nexdesk.domain.enums.ApprovalStatus;
import com.nexdesk.domain.enums.TicketPriority;
import com.nexdesk.domain.enums.TicketStatus;
import com.nexdesk.domain.enums.TicketType;
import com.nexdesk.domain.enums.TicketContactType;
import com.nexdesk.domain.enums.TicketImpact;
import com.nexdesk.domain.enums.TicketUrgency;
import com.nexdesk.dto.category.CategoryDto;
import com.nexdesk.dto.sla.SlaPolicyDto;
import com.nexdesk.dto.user.UserSummaryDto;

import java.time.Instant;
import java.util.List;
import java.util.Set;

public record TicketDetailDto(
        Long id,
        String ticketNumber,
        String title,
        String description,
        TicketType ticketType,
        CategoryDto category,
        TicketPriority priority,
        TicketContactType contactType,
        TicketImpact impact,
        TicketUrgency urgency,
        String subcategory,
        String service,
        String serviceOffering,
        String assignmentGroup,
        TicketStatus status,
        Set<TicketStatus> allowedTransitions,
        UserSummaryDto createdBy,
        UserSummaryDto assignedTo,
        SlaPolicyDto slaPolicy,
        Instant firstResponseAt,
        Instant slaResponseDeadline,
        Instant slaDeadline,
        boolean slaBreached,
        Instant resolvedAt,
        Instant closedAt,
        String catalogItem,
        ApprovalStatus approvalStatus,
        String rootCause,
        String workaround,
        String permanentSolution,
        String implementationPlan,
        String riskAssessment,
        Instant scheduledStart,
        Instant scheduledEnd,
        String implementationOutcome,
        Instant createdAt,
        Instant updatedAt,
        List<TicketCommentDto> comments,
        List<TicketAttachmentDto> attachments,
        List<TicketActivityDto> activityLogs,
        List<ChangeApprovalDto> approvals,
        List<TicketSummaryDto> linkedIncidents
) {
    public static TicketDetailDto of(Ticket t,
                                     Set<TicketStatus> allowedTransitions,
                                     List<TicketCommentDto> comments,
                                     List<TicketAttachmentDto> attachments,
                                     List<TicketActivityDto> activityLogs,
                                     List<ChangeApprovalDto> approvals,
                                     List<TicketSummaryDto> linkedIncidents) {
        return new TicketDetailDto(
                t.getId(), t.getTicketNumber(), t.getTitle(), t.getDescription(),
                t.getTicketType(), CategoryDto.from(t.getCategory()), t.getPriority(),
                t.getContactType(), t.getImpact(), t.getUrgency(), t.getSubcategory(),
                t.getService(), t.getServiceOffering(), t.getAssignmentGroup(), t.getStatus(),
                allowedTransitions,
                UserSummaryDto.from(t.getCreatedBy()), UserSummaryDto.from(t.getAssignedTo()),
                t.getSlaPolicy() != null ? SlaPolicyDto.from(t.getSlaPolicy()) : null,
                t.getFirstResponseAt(), t.getSlaResponseDeadline(), t.getSlaDeadline(), t.isSlaBreached(),
                t.getResolvedAt(), t.getClosedAt(),
                t.getCatalogItem(), t.getApprovalStatus(),
                t.getRootCause(), t.getWorkaround(), t.getPermanentSolution(),
                t.getImplementationPlan(), t.getRiskAssessment(),
                t.getScheduledStart(), t.getScheduledEnd(), t.getImplementationOutcome(),
                t.getCreatedAt(), t.getUpdatedAt(),
                comments, attachments, activityLogs, approvals, linkedIncidents
        );
    }
}
