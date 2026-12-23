package com.nexdesk.dto.category;

import com.nexdesk.domain.entity.TicketCategory;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CategoryDto(
        Long id,
        @NotBlank @Size(max = 100) String name,
        @Size(max = 255) String description,
        boolean active
) {
    public static CategoryDto from(TicketCategory c) {
        return new CategoryDto(c.getId(), c.getName(), c.getDescription(), c.isActive());
    }
}
