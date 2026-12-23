package com.nexdesk.repository;

import com.nexdesk.domain.entity.TicketAssignment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TicketAssignmentRepository extends JpaRepository<TicketAssignment, Long> {
    List<TicketAssignment> findByTicketIdOrderByAssignedAtDesc(Long ticketId);
    Optional<TicketAssignment> findFirstByTicketIdAndUnassignedAtIsNullOrderByAssignedAtDesc(Long ticketId);
}
