package com.nexdesk.dto.ticket;

import com.nexdesk.domain.enums.TicketPriority;
import com.nexdesk.domain.enums.TicketType;
import com.nexdesk.domain.enums.TicketContactType;
import com.nexdesk.domain.enums.TicketImpact;
import com.nexdesk.domain.enums.TicketUrgency;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record CreateTicketRequest(
        @NotBlank @Size(min = 4, max = 200) String title,
        @NotBlank @Size(min = 10, max = 10000) String description,
        @NotNull TicketType ticketType,
        @NotNull Long categoryId,
        @NotNull TicketPriority priority,
        Long assignedToId,
        String catalogItem,
        String rootCause,
        String workaround,
        String implementationPlan,
        String riskAssessment,
        Instant scheduledStart,
        Instant scheduledEnd,
        TicketContactType contactType,
        TicketImpact impact,
        TicketUrgency urgency,
        String subcategory,
        String service,
        String serviceOffering,
        String assignmentGroup
) {}
