package com.nexdesk.repository;

import com.nexdesk.domain.entity.SlaPolicy;
import com.nexdesk.domain.enums.TicketPriority;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SlaPolicyRepository extends JpaRepository<SlaPolicy, Long> {
    Optional<SlaPolicy> findByPriorityAndActiveTrue(TicketPriority priority);
    Optional<SlaPolicy> findByPriority(TicketPriority priority);
}
