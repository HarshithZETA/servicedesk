package com.nexdesk.repository;

import com.nexdesk.domain.entity.TicketActivityLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TicketActivityLogRepository extends JpaRepository<TicketActivityLog, Long> {
    List<TicketActivityLog> findByTicketIdOrderByCreatedAtDesc(Long ticketId);
}
