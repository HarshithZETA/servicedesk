package com.nexdesk.service;

import com.nexdesk.common.exception.BusinessRuleException;
import com.nexdesk.common.exception.ResourceNotFoundException;
import com.nexdesk.domain.entity.SlaPolicy;
import com.nexdesk.domain.entity.Ticket;
import com.nexdesk.domain.entity.User;
import com.nexdesk.domain.enums.TicketPriority;
import com.nexdesk.domain.enums.TicketStatus;
import com.nexdesk.dto.sla.SlaPolicyDto;
import com.nexdesk.repository.SlaPolicyRepository;
import com.nexdesk.repository.TicketRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class SlaService {

    private static final Set<TicketStatus> TERMINAL_STATUSES = Set.of(TicketStatus.RESOLVED, TicketStatus.CLOSED);

    private final SlaPolicyRepository slaPolicyRepository;
    private final TicketRepository ticketRepository;
    private final AuditService auditService;
    private final NotificationService notificationService;

    @Transactional(readOnly = true)
    public List<SlaPolicyDto> listPolicies() {
        return slaPolicyRepository.findAll().stream().map(SlaPolicyDto::from).toList();
    }

    @Transactional
    public SlaPolicyDto createPolicy(SlaPolicyDto dto, User actor, String ip) {
        if (slaPolicyRepository.findByPriority(dto.priority()).isPresent()) {
            throw new BusinessRuleException("An SLA policy already exists for priority " + dto.priority());
        }
        if (dto.responseTimeMinutes() > dto.resolutionTimeMinutes()) {
            throw new BusinessRuleException("Response time must not exceed resolution time");
        }
        SlaPolicy policy = SlaPolicy.builder()
                .name(dto.name().trim())
                .priority(dto.priority())
                .responseTimeMinutes(dto.responseTimeMinutes())
                .resolutionTimeMinutes(dto.resolutionTimeMinutes())
                .active(dto.active())
                .build();
        SlaPolicy saved = slaPolicyRepository.save(policy);
        auditService.record(actor, "SLA_POLICY_CREATED", "SLA_POLICY", saved.getId().toString(),
                "Created SLA policy for " + saved.getPriority(), ip);
        return SlaPolicyDto.from(saved);
    }

    @Transactional
    public SlaPolicyDto updatePolicy(Long id, SlaPolicyDto dto, User actor, String ip) {
        SlaPolicy policy = slaPolicyRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("SLA policy not found"));
        if (dto.responseTimeMinutes() > dto.resolutionTimeMinutes()) {
            throw new BusinessRuleException("Response time must not exceed resolution time");
        }
        policy.setName(dto.name().trim());
        policy.setResponseTimeMinutes(dto.responseTimeMinutes());
        policy.setResolutionTimeMinutes(dto.resolutionTimeMinutes());
        policy.setActive(dto.active());
        SlaPolicy saved = slaPolicyRepository.save(policy);
        auditService.record(actor, "SLA_POLICY_UPDATED", "SLA_POLICY", saved.getId().toString(),
                "Updated SLA policy " + saved.getPriority() + " (" + saved.getResponseTimeMinutes() + "m/" + saved.getResolutionTimeMinutes() + "m)", ip);
        return SlaPolicyDto.from(saved);
    }

    public void applySlaPolicy(Ticket ticket, Instant baseTime) {
        TicketPriority priority = ticket.getPriority();
        SlaPolicy policy = slaPolicyRepository.findByPriorityAndActiveTrue(priority)
                .orElse(null);
        ticket.setSlaPolicy(policy);
        if (policy != null) {
            ticket.setSlaResponseDeadline(baseTime.plus(policy.getResponseTimeMinutes(), ChronoUnit.MINUTES));
            ticket.setSlaDeadline(baseTime.plus(policy.getResolutionTimeMinutes(), ChronoUnit.MINUTES));
        } else {
            int fallbackHours = switch (priority) {
                case CRITICAL -> 4;
                case HIGH -> 8;
                case MEDIUM -> 24;
                case LOW -> 72;
            };
            ticket.setSlaResponseDeadline(baseTime.plus(Math.max(1, fallbackHours / 4), ChronoUnit.HOURS));
            ticket.setSlaDeadline(baseTime.plus(fallbackHours, ChronoUnit.HOURS));
        }
        evaluateBreach(ticket, Instant.now());
    }

    public boolean evaluateBreach(Ticket ticket, Instant evaluationTime) {
        if (ticket.getSlaDeadline() == null) return false;
        Instant comparison = (ticket.getResolvedAt() != null) ? ticket.getResolvedAt() : evaluationTime;
        boolean breached = comparison.isAfter(ticket.getSlaDeadline());
        ticket.setSlaBreached(breached);
        return breached;
    }

    @Scheduled(fixedDelayString = "60000")
    @Transactional
    public void detectSlaBreaches() {
        Instant now = Instant.now();
        List<Ticket> overdue = ticketRepository.findBySlaBreachedFalseAndSlaDeadlineBeforeAndStatusNotIn(
                now, TERMINAL_STATUSES);
        for (Ticket ticket : overdue) {
            ticket.setSlaBreached(true);
            ticketRepository.save(ticket);
            if (ticket.getAssignedTo() != null) {
                notificationService.notifyUser(
                        ticket.getAssignedTo(), ticket,
                        "SLA Breached: " + ticket.getTicketNumber(),
                        "Ticket '" + ticket.getTitle() + "' has exceeded its SLA resolution deadline."
                );
            }
        }
    }
}
