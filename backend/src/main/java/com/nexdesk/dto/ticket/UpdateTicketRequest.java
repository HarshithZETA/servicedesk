package com.nexdesk.dto.ticket;

import com.nexdesk.domain.enums.TicketPriority;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public record UpdateTicketRequest(
        @Size(min = 4, max = 200) String title,
        @Size(min = 10, max = 10000) String description,
        Long categoryId,
        TicketPriority priority,
        String rootCause,
        String workaround,
        String permanentSolution,
        String implementationPlan,
        String riskAssessment,
        Instant scheduledStart,
        Instant scheduledEnd,
        String implementationOutcome
) {}
