package com.nexdesk.repository;

import com.nexdesk.domain.entity.TicketAttachment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TicketAttachmentRepository extends JpaRepository<TicketAttachment, Long> {
    List<TicketAttachment> findByTicketIdOrderByCreatedAtDesc(Long ticketId);
    Optional<TicketAttachment> findByIdAndTicketId(Long id, Long ticketId);
}
