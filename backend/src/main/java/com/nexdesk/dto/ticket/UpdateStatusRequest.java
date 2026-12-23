package com.nexdesk.dto.ticket;

import com.nexdesk.domain.enums.TicketStatus;
import jakarta.validation.constraints.NotNull;

public record UpdateStatusRequest(
        @NotNull TicketStatus status,
        String note
) {}
