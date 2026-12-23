package com.nexdesk.dto.ticket;

import jakarta.validation.constraints.NotNull;

public record AssignTicketRequest(
        @NotNull Long employeeId
) {}
