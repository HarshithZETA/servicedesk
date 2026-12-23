package com.nexdesk.service;

import com.nexdesk.domain.entity.SlaPolicy;
import com.nexdesk.domain.entity.Ticket;
import com.nexdesk.domain.enums.TicketPriority;
import com.nexdesk.repository.SlaPolicyRepository;
import com.nexdesk.repository.TicketRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SlaServiceTest {

    @Mock private SlaPolicyRepository slaPolicyRepository;
    @Mock private TicketRepository ticketRepository;
    @Mock private AuditService auditService;
    @Mock private NotificationService notificationService;

    @InjectMocks private SlaService slaService;

    @Test
    void calculatesDeadlinesAndDetectsSlaBreachCorrectly() {
        SlaPolicy critical = SlaPolicy.builder()
                .id(1L).name("Critical").priority(TicketPriority.CRITICAL)
                .responseTimeMinutes(60).resolutionTimeMinutes(240).active(true).build();
        when(slaPolicyRepository.findByPriorityAndActiveTrue(TicketPriority.CRITICAL)).thenReturn(Optional.of(critical));

        Instant created = Instant.now().minus(5, ChronoUnit.HOURS);
        Ticket ticket = Ticket.builder().priority(TicketPriority.CRITICAL).createdAt(created).build();

        slaService.applySlaPolicy(ticket, created);

        assertThat(ticket.getSlaResponseDeadline()).isEqualTo(created.plus(60, ChronoUnit.MINUTES));
        assertThat(ticket.getSlaDeadline()).isEqualTo(created.plus(240, ChronoUnit.MINUTES));
        assertThat(ticket.isSlaBreached()).isTrue();
    }

    @Test
    void doesNotFlagBreachWhenResolvedBeforeDeadline() {
        Instant created = Instant.now().minus(3, ChronoUnit.HOURS);
        Ticket ticket = Ticket.builder()
                .priority(TicketPriority.HIGH)
                .createdAt(created)
                .slaDeadline(created.plus(8, ChronoUnit.HOURS))
                .resolvedAt(created.plus(2, ChronoUnit.HOURS))
                .build();

        boolean breached = slaService.evaluateBreach(ticket, Instant.now());
        assertThat(breached).isFalse();
        assertThat(ticket.isSlaBreached()).isFalse();
    }
}
