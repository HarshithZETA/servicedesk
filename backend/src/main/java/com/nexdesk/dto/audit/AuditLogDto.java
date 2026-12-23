package com.nexdesk.dto.audit;

import com.nexdesk.domain.entity.AuditLog;

import java.time.Instant;

public record AuditLogDto(
        Long id,
        String actorEmail,
        String action,
        String entityType,
        String entityId,
        String details,
        String ipAddress,
        Instant createdAt
) {
    public static AuditLogDto from(AuditLog log) {
        return new AuditLogDto(
                log.getId(), log.getActorEmail(), log.getAction(),
                log.getEntityType(), log.getEntityId(), log.getDetails(),
                log.getIpAddress(), log.getCreatedAt()
        );
    }
}
