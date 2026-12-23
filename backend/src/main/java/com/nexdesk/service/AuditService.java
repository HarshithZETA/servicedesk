package com.nexdesk.service;

import com.nexdesk.domain.entity.AuditLog;
import com.nexdesk.domain.entity.User;
import com.nexdesk.dto.audit.AuditLogDto;
import com.nexdesk.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuditService {

    private final AuditLogRepository auditLogRepository;

    @Transactional
    public void record(User actor, String action, String entityType, String entityId, String details, String ipAddress) {
        AuditLog log = AuditLog.builder()
                .actor(actor)
                .actorEmail(actor != null ? actor.getEmail() : "system@nexdesk.io")
                .action(action)
                .entityType(entityType)
                .entityId(entityId)
                .details(details)
                .ipAddress(ipAddress)
                .build();
        auditLogRepository.save(log);
    }

    @Transactional(readOnly = true)
    public Page<AuditLogDto> search(String action, String entityType, String actorEmail, Pageable pageable) {
        return auditLogRepository.searchLogs(
                blankToNull(action), blankToNull(entityType), blankToNull(actorEmail), pageable
        ).map(AuditLogDto::from);
    }

    private String blankToNull(String val) {
        return (val == null || val.isBlank()) ? null : val.trim();
    }
}
