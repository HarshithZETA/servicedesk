package com.nexdesk.dto.ticket;

import com.nexdesk.domain.entity.TicketAttachment;
import com.nexdesk.dto.user.UserSummaryDto;

import java.time.Instant;

public record TicketAttachmentDto(
        Long id,
        String originalFilename,
        String contentType,
        long fileSize,
        UserSummaryDto uploadedBy,
        Instant createdAt
) {
    public static TicketAttachmentDto from(TicketAttachment a) {
        return new TicketAttachmentDto(
                a.getId(), a.getOriginalFilename(), a.getContentType(),
                a.getFileSize(), UserSummaryDto.from(a.getUploadedBy()), a.getCreatedAt()
        );
    }
}
