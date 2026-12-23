package com.nexdesk.domain.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "problem_incident_links",
       uniqueConstraints = @UniqueConstraint(columnNames = {"problem_ticket_id", "incident_ticket_id"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ProblemIncidentLink {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "problem_ticket_id", nullable = false)
    private Ticket problemTicket;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "incident_ticket_id", nullable = false)
    private Ticket incidentTicket;

    @ManyToOne(fetch = FetchType.EAGER, optional = false)
    @JoinColumn(name = "linked_by_id", nullable = false)
    private User linkedBy;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = Instant.now();
    }
}
