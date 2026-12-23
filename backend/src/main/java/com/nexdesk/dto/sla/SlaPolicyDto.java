package com.nexdesk.dto.sla;

import com.nexdesk.domain.entity.SlaPolicy;
import com.nexdesk.domain.enums.TicketPriority;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record SlaPolicyDto(
        Long id,
        @NotBlank String name,
        @NotNull TicketPriority priority,
        @NotNull @Min(1) Integer responseTimeMinutes,
        @NotNull @Min(1) Integer resolutionTimeMinutes,
        boolean active
) {
    public static SlaPolicyDto from(SlaPolicy s) {
        return new SlaPolicyDto(
                s.getId(), s.getName(), s.getPriority(),
                s.getResponseTimeMinutes(), s.getResolutionTimeMinutes(), s.isActive()
        );
    }
}
