package com.nexdesk.repository;

import com.nexdesk.domain.entity.Ticket;
import com.nexdesk.domain.enums.TicketPriority;
import com.nexdesk.domain.enums.TicketStatus;
import com.nexdesk.domain.enums.TicketType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface TicketRepository extends JpaRepository<Ticket, Long>, JpaSpecificationExecutor<Ticket> {
    Optional<Ticket> findByTicketNumber(String ticketNumber);
    long countByTicketType(TicketType type);
    long countByStatus(TicketStatus status);
    long countByStatusIn(Collection<TicketStatus> statuses);
    long countByPriority(TicketPriority priority);
    long countBySlaBreachedTrue();
    long countByPriorityAndStatusNotIn(TicketPriority priority, Collection<TicketStatus> excluded);
    long countByTicketTypeAndPriorityAndStatusNotIn(TicketType type, TicketPriority priority, Collection<TicketStatus> excluded);

    long countByCreatedById(Long userId);
    long countByCreatedByIdAndStatusIn(Long userId, Collection<TicketStatus> statuses);
    long countByAssignedToId(Long employeeId);
    long countByAssignedToIdAndStatusIn(Long employeeId, Collection<TicketStatus> statuses);
    long countByAssignedToIdAndPriorityInAndStatusNotIn(Long employeeId, Collection<TicketPriority> priorities, Collection<TicketStatus> excluded);
    long countByAssignedToIdAndSlaBreachedTrueAndStatusNotIn(Long employeeId, Collection<TicketStatus> excluded);
    long countByAssignedToIsNullAndStatusNotIn(Collection<TicketStatus> excluded);
    long countByAssignedToIdAndSlaBreachedTrue(Long employeeId);

    List<Ticket> findBySlaBreachedFalseAndSlaDeadlineBeforeAndStatusNotIn(Instant now, Collection<TicketStatus> excluded);
    List<Ticket> findTop5ByCreatedByIdOrderByUpdatedAtDesc(Long userId);
    List<Ticket> findTop5ByAssignedToIdOrderByUpdatedAtDesc(Long employeeId);
    List<Ticket> findTop10ByOrderByCreatedAtDesc();

    @Query("SELECT t FROM Ticket t WHERE t.createdAt >= :since ORDER BY t.createdAt ASC")
    List<Ticket> findAllCreatedSince(@Param("since") Instant since);

    @Query("SELECT t.ticketNumber FROM Ticket t WHERE t.ticketType = :type ORDER BY t.id DESC")
    List<String> findLatestTicketNumbersByType(@Param("type") TicketType type, Pageable pageable);
}
