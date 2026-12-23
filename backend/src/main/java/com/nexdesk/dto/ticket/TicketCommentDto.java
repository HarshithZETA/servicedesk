package com.nexdesk.dto.ticket;

import com.nexdesk.domain.entity.TicketComment;
import com.nexdesk.dto.user.UserSummaryDto;

import java.time.Instant;

public record TicketCommentDto(
        Long id,
        String body,
        boolean internal,
        UserSummaryDto author,
        Instant createdAt
) {
    public static TicketCommentDto from(TicketComment c) {
        return new TicketCommentDto(c.getId(), c.getBody(), c.isInternal(), UserSummaryDto.from(c.getAuthor()), c.getCreatedAt());
    }
}
