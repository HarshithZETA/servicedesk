package com.nexdesk.repository;

import com.nexdesk.domain.entity.ChangeApproval;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ChangeApprovalRepository extends JpaRepository<ChangeApproval, Long> {
    List<ChangeApproval> findByTicketIdOrderByDecidedAtDesc(Long ticketId);
}
