package com.nexdesk.dto.ticket;

import jakarta.validation.constraints.NotNull;

public record LinkIncidentRequest(
        @NotNull Long incidentTicketId
) {}
