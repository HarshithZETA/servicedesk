package com.nexdesk.dto.notification;

import com.nexdesk.domain.entity.Notification;

import java.time.Instant;

public record NotificationDto(
        Long id,
        Long ticketId,
        String title,
        String message,
        boolean read,
        Instant createdAt
) {
    public static NotificationDto from(Notification n) {
        return new NotificationDto(
                n.getId(),
                n.getTicket() != null ? n.getTicket().getId() : null,
                n.getTitle(), n.getMessage(), n.isRead(), n.getCreatedAt()
        );
    }
}
