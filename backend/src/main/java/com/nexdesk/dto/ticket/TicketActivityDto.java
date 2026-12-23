package com.nexdesk.dto.ticket;

import com.nexdesk.domain.entity.TicketActivityLog;
import com.nexdesk.dto.user.UserSummaryDto;

import java.time.Instant;

public record TicketActivityDto(
        Long id,
        String action,
        String fieldName,
        String oldValue,
        String newValue,
        String details,
        UserSummaryDto actor,
        Instant createdAt
) {
    public static TicketActivityDto from(TicketActivityLog log) {
        return new TicketActivityDto(
                log.getId(), log.getAction(), log.getFieldName(),
                log.getOldValue(), log.getNewValue(), log.getDetails(),
                UserSummaryDto.from(log.getActor()), log.getCreatedAt()
        );
    }
}
