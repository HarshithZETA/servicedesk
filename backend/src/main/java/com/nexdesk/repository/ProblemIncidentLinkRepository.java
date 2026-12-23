package com.nexdesk.repository;

import com.nexdesk.domain.entity.ProblemIncidentLink;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ProblemIncidentLinkRepository extends JpaRepository<ProblemIncidentLink, Long> {
    List<ProblemIncidentLink> findByProblemTicketId(Long problemTicketId);
    List<ProblemIncidentLink> findByIncidentTicketId(Long incidentTicketId);
    boolean existsByProblemTicketIdAndIncidentTicketId(Long problemTicketId, Long incidentTicketId);
    long countByProblemTicketId(Long problemTicketId);
}
