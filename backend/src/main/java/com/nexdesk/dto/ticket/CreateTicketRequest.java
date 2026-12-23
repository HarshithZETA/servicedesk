package com.nexdesk.dto.ticket;

import com.nexdesk.domain.enums.TicketPriority;
import com.nexdesk.domain.enums.TicketType;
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
        Instant scheduledEnd
) {}
