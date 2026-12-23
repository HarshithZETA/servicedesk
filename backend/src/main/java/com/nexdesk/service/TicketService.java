package com.nexdesk.service;

import com.nexdesk.common.exception.BusinessRuleException;
import com.nexdesk.common.exception.ResourceNotFoundException;
import com.nexdesk.domain.IncidentDefaults;
import com.nexdesk.domain.entity.*;
import com.nexdesk.domain.enums.*;
import com.nexdesk.dto.ticket.*;
import com.nexdesk.repository.*;
import com.nexdesk.security.UserPrincipal;
import jakarta.persistence.criteria.Predicate;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class TicketService {

    private final TicketRepository ticketRepository;
    private final TicketCategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final TicketCommentRepository commentRepository;
    private final TicketAttachmentRepository attachmentRepository;
    private final TicketActivityLogRepository activityLogRepository;
    private final TicketAssignmentRepository assignmentRepository;
    private final ChangeApprovalRepository changeApprovalRepository;
    private final ProblemIncidentLinkRepository problemIncidentLinkRepository;
    private final TicketTransitionPolicy transitionPolicy;
    private final SlaService slaService;
    private final FileStorageService fileStorageService;
    private final NotificationService notificationService;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public Page<TicketSummaryDto> searchTickets(UserPrincipal principal,
                                                String scope,
                                                String search,
                                                TicketType type,
                                                TicketStatus status,
                                                TicketPriority priority,
                                                Long categoryId,
                                                Pageable pageable) {
        Specification<Ticket> spec = (root, query, cb) -> {
            List<Predicate> predicates = new ArrayList<>();

            // Role-enforced visibility boundaries
            if (principal.hasRole(RoleName.USER)) {
                predicates.add(cb.equal(root.get("createdBy").get("id"), principal.getId()));
            } else if (principal.hasRole(RoleName.EMPLOYEE)) {
                if ("unassigned".equalsIgnoreCase(scope)) {
                    predicates.add(cb.isNull(root.get("assignedTo")));
                } else if ("mine".equalsIgnoreCase(scope)) {
                    predicates.add(cb.equal(root.get("assignedTo").get("id"), principal.getId()));
                } else {
                    predicates.add(cb.or(
                            cb.equal(root.get("assignedTo").get("id"), principal.getId()),
                            cb.isNull(root.get("assignedTo")),
                            cb.equal(root.get("createdBy").get("id"), principal.getId())
                    ));
                }
            } else if (principal.hasRole(RoleName.ADMIN)) {
                if ("mine".equalsIgnoreCase(scope)) {
                    predicates.add(cb.or(
                            cb.equal(root.get("assignedTo").get("id"), principal.getId()),
                            cb.equal(root.get("createdBy").get("id"), principal.getId())
                    ));
                } else if ("unassigned".equalsIgnoreCase(scope)) {
                    predicates.add(cb.isNull(root.get("assignedTo")));
                }
            }

            if (search != null && !search.isBlank()) {
                String pattern = "%" + search.trim().toLowerCase() + "%";
                predicates.add(cb.or(
                        cb.like(cb.lower(root.get("ticketNumber")), pattern),
                        cb.like(cb.lower(root.get("title")), pattern),
                        cb.like(cb.lower(root.get("description")), pattern)
                ));
            }
            if (type != null) predicates.add(cb.equal(root.get("ticketType"), type));
            if (status != null) predicates.add(cb.equal(root.get("status"), status));
            if (priority != null) predicates.add(cb.equal(root.get("priority"), priority));
            if (categoryId != null) predicates.add(cb.equal(root.get("category").get("id"), categoryId));

            return cb.and(predicates.toArray(new Predicate[0]));
        };

        return ticketRepository.findAll(spec, pageable).map(TicketSummaryDto::from);
    }

    @Transactional
    public TicketDetailDto createTicket(CreateTicketRequest req, UserPrincipal principal, String ip) {
        User creator = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Creator not found"));
        TicketCategory category = categoryRepository.findById(req.categoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Ticket category not found"));

        if (principal.hasRole(RoleName.USER)
                && (req.ticketType() == TicketType.PROBLEM || req.ticketType() == TicketType.CHANGE_REQUEST)) {
            throw new AccessDeniedException("Only IT staff and administrators can create Problem or Change tickets");
        }

        User assignee = null;
        if (req.assignedToId() != null) {
            if (principal.hasRole(RoleName.USER)) {
                throw new AccessDeniedException("End users cannot directly assign tickets");
            }
            assignee = validateAssignee(req.assignedToId());
        }

        Instant now = Instant.now();
        String ticketNumber = generateTicketNumber(req.ticketType());
        ApprovalStatus initialApproval = (req.ticketType() == TicketType.CHANGE_REQUEST
                || req.ticketType() == TicketType.SERVICE_REQUEST) ? ApprovalStatus.PENDING : null;
        boolean severityProvided = req.impact() != null || req.urgency() != null;
        TicketImpact impact = req.impact() != null ? req.impact()
                : severityProvided ? TicketImpact.MEDIUM : impactForPriority(req.priority());
        TicketUrgency urgency = req.urgency() != null ? req.urgency()
                : severityProvided ? TicketUrgency.MEDIUM : urgencyForPriority(req.priority());
        IncidentDefaults defaults = IncidentDefaults.forCategory(category.getName());
        TicketPriority priority = req.ticketType() == TicketType.INCIDENT
                && severityProvided
                ? calculatePriority(impact, urgency)
                : req.priority();

        Ticket ticket = Ticket.builder()
                .ticketNumber(ticketNumber)
                .title(req.title().trim())
                .description(req.description().trim())
                .ticketType(req.ticketType())
                .category(category)
                .priority(priority)
                .contactType(req.contactType() != null ? req.contactType() : TicketContactType.SELF_SERVICE)
                .impact(impact)
                .urgency(urgency)
                .subcategory(req.subcategory())
                .service(req.service() != null ? req.service()
                        : req.ticketType() == TicketType.INCIDENT ? defaults.service() : null)
                .serviceOffering(req.serviceOffering() != null ? req.serviceOffering()
                        : req.ticketType() == TicketType.INCIDENT ? defaults.serviceOffering() : null)
                .assignmentGroup(req.assignmentGroup() != null ? req.assignmentGroup()
                        : req.ticketType() == TicketType.INCIDENT ? defaults.assignmentGroup() : null)
                .status(assignee != null ? TicketStatus.OPEN : TicketStatus.NEW)
                .createdBy(creator)
                .assignedTo(assignee)
                .catalogItem(req.catalogItem())
                .approvalStatus(initialApproval)
                .rootCause(req.rootCause())
                .workaround(req.workaround())
                .implementationPlan(req.implementationPlan())
                .riskAssessment(req.riskAssessment())
                .scheduledStart(req.scheduledStart())
                .scheduledEnd(req.scheduledEnd())
                .createdAt(now)
                .build();

        slaService.applySlaPolicy(ticket, now);
        Ticket saved = ticketRepository.save(ticket);

        logActivity(saved, creator, "TICKET_CREATED", "status", null, saved.getStatus().name(),
                "Created " + saved.getTicketType() + " ticket " + saved.getTicketNumber());

        if (assignee != null) {
            recordAssignment(saved, assignee, creator);
            notificationService.notifyUser(assignee, saved, "New Ticket Assigned: " + saved.getTicketNumber(),
                    "You have been assigned ticket '" + saved.getTitle() + "'.");
        }

        auditService.record(creator, "TICKET_CREATED", "TICKET", saved.getTicketNumber(),
                "Type=" + saved.getTicketType() + ", Priority=" + saved.getPriority(), ip);

        return buildDetailDto(saved, principal);
    }

    @Transactional(readOnly = true)
    public TicketDetailDto getTicketDetail(Long id, UserPrincipal principal) {
        Ticket ticket = findTicket(id);
        return buildDetailDto(ticket, principal);
    }

    @Transactional
    public TicketDetailDto updateTicket(Long id, UpdateTicketRequest req, UserPrincipal principal, String ip) {
        Ticket ticket = findTicket(id);
        User actor = findUser(principal.getId());

        if (principal.hasRole(RoleName.USER) && ticket.getStatus() != TicketStatus.NEW && ticket.getStatus() != TicketStatus.OPEN) {
            throw new BusinessRuleException("Users can only edit tickets while in NEW or OPEN status");
        }

        if (req.title() != null && !req.title().isBlank() && !req.title().equals(ticket.getTitle())) {
            logActivity(ticket, actor, "FIELD_UPDATED", "title", ticket.getTitle(), req.title().trim(), "Updated title");
            ticket.setTitle(req.title().trim());
        }
        if (req.description() != null && !req.description().isBlank()) {
            ticket.setDescription(req.description().trim());
        }
        if (req.categoryId() != null && !req.categoryId().equals(ticket.getCategory().getId())) {
            TicketCategory cat = categoryRepository.findById(req.categoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found"));
            logActivity(ticket, actor, "FIELD_UPDATED", "category", ticket.getCategory().getName(), cat.getName(), "Changed category");
            ticket.setCategory(cat);
        }
        boolean incidentSeverityChanged = false;
        if (ticket.getTicketType() == TicketType.INCIDENT) {
            if (req.contactType() != null) ticket.setContactType(req.contactType());
            if (req.subcategory() != null) ticket.setSubcategory(req.subcategory());
            if (req.service() != null) ticket.setService(req.service());
            if (req.serviceOffering() != null) ticket.setServiceOffering(req.serviceOffering());
        }
        if (!principal.hasRole(RoleName.USER) && ticket.getTicketType() == TicketType.INCIDENT) {
            if (req.impact() != null && req.impact() != ticket.getImpact()) {
                ticket.setImpact(req.impact());
                incidentSeverityChanged = true;
            }
            if (req.urgency() != null && req.urgency() != ticket.getUrgency()) {
                ticket.setUrgency(req.urgency());
                incidentSeverityChanged = true;
            }
            if (req.assignmentGroup() != null) ticket.setAssignmentGroup(req.assignmentGroup());
        }

        TicketPriority requestedPriority = incidentSeverityChanged
                ? calculatePriority(ticket.getImpact(), ticket.getUrgency())
                : req.priority();
        if (requestedPriority != null && requestedPriority != ticket.getPriority()) {
            if (principal.hasRole(RoleName.USER)) {
                throw new AccessDeniedException("Only IT staff or administrators can change priority after creation");
            }
            logActivity(ticket, actor, "PRIORITY_CHANGED", "priority", ticket.getPriority().name(), requestedPriority.name(),
                    "Recalculated SLA policy for priority " + requestedPriority);
            ticket.setPriority(requestedPriority);
            slaService.applySlaPolicy(ticket, ticket.getCreatedAt());
        }

        if (!principal.hasRole(RoleName.USER)) {
            if (req.rootCause() != null) ticket.setRootCause(req.rootCause());
            if (req.workaround() != null) ticket.setWorkaround(req.workaround());
            if (req.permanentSolution() != null) ticket.setPermanentSolution(req.permanentSolution());
            if (req.implementationPlan() != null) ticket.setImplementationPlan(req.implementationPlan());
            if (req.riskAssessment() != null) ticket.setRiskAssessment(req.riskAssessment());
            if (req.scheduledStart() != null) ticket.setScheduledStart(req.scheduledStart());
            if (req.scheduledEnd() != null) ticket.setScheduledEnd(req.scheduledEnd());
            if (req.implementationOutcome() != null) ticket.setImplementationOutcome(req.implementationOutcome());
        }

        Ticket saved = ticketRepository.save(ticket);
        auditService.record(actor, "TICKET_UPDATED", "TICKET", saved.getTicketNumber(), "Updated ticket details", ip);
        return buildDetailDto(saved, principal);
    }

    static TicketPriority calculatePriority(TicketImpact impact, TicketUrgency urgency) {
        return switch (impact) {
            case HIGH -> switch (urgency) {
                case HIGH -> TicketPriority.CRITICAL;
                case MEDIUM -> TicketPriority.HIGH;
                case LOW -> TicketPriority.MEDIUM;
            };
            case MEDIUM -> switch (urgency) {
                case HIGH -> TicketPriority.HIGH;
                case MEDIUM -> TicketPriority.MEDIUM;
                case LOW -> TicketPriority.LOW;
            };
            case LOW -> urgency == TicketUrgency.HIGH ? TicketPriority.MEDIUM : TicketPriority.LOW;
        };
    }

    private static TicketImpact impactForPriority(TicketPriority priority) {
        return switch (priority) {
            case CRITICAL, HIGH -> TicketImpact.HIGH;
            case MEDIUM -> TicketImpact.MEDIUM;
            case LOW -> TicketImpact.LOW;
        };
    }

    private static TicketUrgency urgencyForPriority(TicketPriority priority) {
        return switch (priority) {
            case CRITICAL -> TicketUrgency.HIGH;
            case HIGH, MEDIUM -> TicketUrgency.MEDIUM;
            case LOW -> TicketUrgency.LOW;
        };
    }

    @Transactional
    public TicketDetailDto updateStatus(Long id, UpdateStatusRequest req, UserPrincipal principal, String ip) {
        Ticket ticket = findTicket(id);
        User actor = findUser(principal.getId());

        TicketStatus previous = ticket.getStatus();
        TicketStatus target = req.status();
        transitionPolicy.validateTransition(previous, target, principal.getRole());

        // Change Request workflow gate: cannot move to IN_PROGRESS without APPROVED decision
        if (ticket.getTicketType() == TicketType.CHANGE_REQUEST
                && target == TicketStatus.IN_PROGRESS
                && ticket.getApprovalStatus() != ApprovalStatus.APPROVED) {
            throw new BusinessRuleException("Change Request must be APPROVED before moving to IN_PROGRESS");
        }

        ticket.setStatus(target);
        Instant now = Instant.now();

        if (!principal.hasRole(RoleName.USER) && ticket.getFirstResponseAt() == null
                && (target == TicketStatus.OPEN || target == TicketStatus.IN_PROGRESS)) {
            ticket.setFirstResponseAt(now);
        }
        if (target == TicketStatus.RESOLVED) {
            ticket.setResolvedAt(now);
            slaService.evaluateBreach(ticket, now);
        } else if (target == TicketStatus.CLOSED) {
            if (ticket.getResolvedAt() == null) ticket.setResolvedAt(now);
            ticket.setClosedAt(now);
            slaService.evaluateBreach(ticket, ticket.getResolvedAt());
        } else if (target == TicketStatus.REOPENED) {
            ticket.setResolvedAt(null);
            ticket.setClosedAt(null);
        }

        Ticket saved = ticketRepository.save(ticket);
        String detailMsg = (req.note() != null && !req.note().isBlank())
                ? "Transitioned from " + previous + " to " + target + ": " + req.note().trim()
                : "Transitioned from " + previous + " to " + target;

        logActivity(saved, actor, "STATUS_CHANGED", "status", previous.name(), target.name(), detailMsg);

        if (!actor.getId().equals(saved.getCreatedBy().getId())) {
            notificationService.notifyUser(saved.getCreatedBy(), saved,
                    "Ticket " + saved.getTicketNumber() + " Updated",
                    "Status changed from " + previous + " to " + target + ".");
        }
        auditService.record(actor, "TICKET_STATUS_UPDATED", "TICKET", saved.getTicketNumber(),
                previous + " -> " + target, ip);

        return buildDetailDto(saved, principal);
    }

    @Transactional
    public TicketDetailDto assignTicket(Long id, AssignTicketRequest req, UserPrincipal principal, String ip) {
        Ticket ticket = findTicket(id);
        User actor = findUser(principal.getId());

        if (principal.hasRole(RoleName.USER)) {
            throw new AccessDeniedException("Users are not permitted to assign tickets");
        }
        if (principal.hasRole(RoleName.EMPLOYEE) && !req.employeeId().equals(principal.getId())) {
            throw new AccessDeniedException("Employees can only self-assign unassigned tickets");
        }
        if (principal.hasRole(RoleName.EMPLOYEE) && ticket.getAssignedTo() != null
                && !ticket.getAssignedTo().getId().equals(principal.getId())) {
            throw new BusinessRuleException("Ticket is already assigned to another support engineer");
        }

        User assignee = validateAssignee(req.employeeId());
        String oldAssignee = ticket.getAssignedTo() != null ? ticket.getAssignedTo().getFullName() : "Unassigned";

        ticket.setAssignedTo(assignee);
        if (ticket.getStatus() == TicketStatus.NEW) {
            ticket.setStatus(TicketStatus.OPEN);
        }
        if (ticket.getFirstResponseAt() == null) {
            ticket.setFirstResponseAt(Instant.now());
        }

        Ticket saved = ticketRepository.save(ticket);
        recordAssignment(saved, assignee, actor);

        logActivity(saved, actor, "TICKET_ASSIGNED", "assignedTo", oldAssignee, assignee.getFullName(),
                "Assigned to " + assignee.getFullName());
        notificationService.notifyUser(assignee, saved, "Ticket Assigned: " + saved.getTicketNumber(),
                "Ticket '" + saved.getTitle() + "' has been assigned to you by " + actor.getFullName() + ".");
        auditService.record(actor, "TICKET_ASSIGNED", "TICKET", saved.getTicketNumber(),
                "Assigned to " + assignee.getEmail(), ip);

        return buildDetailDto(saved, principal);
    }

    @Transactional
    public TicketCommentDto addComment(Long id, CreateCommentRequest req, UserPrincipal principal) {
        Ticket ticket = findTicket(id);
        User actor = findUser(principal.getId());

        if (req.internal() && principal.hasRole(RoleName.USER)) {
            throw new AccessDeniedException("End users are not permitted to add internal notes");
        }

        if (!principal.hasRole(RoleName.USER) && !req.internal() && ticket.getFirstResponseAt() == null) {
            ticket.setFirstResponseAt(Instant.now());
            ticketRepository.save(ticket);
        }

        TicketComment comment = commentRepository.save(TicketComment.builder()
                .ticket(ticket)
                .author(actor)
                .body(req.body().trim())
                .internal(req.internal())
                .build());

        logActivity(ticket, actor, req.internal() ? "INTERNAL_NOTE_ADDED" : "COMMENT_ADDED",
                "comment", null, null,
                req.internal() ? "Added an internal staff note" : "Posted a public comment");

        if (!req.internal()) {
            if (!actor.getId().equals(ticket.getCreatedBy().getId())) {
                notificationService.notifyUser(ticket.getCreatedBy(), ticket,
                        "New Reply on " + ticket.getTicketNumber(),
                        actor.getFullName() + " commented on your ticket.");
            } else if (ticket.getAssignedTo() != null) {
                notificationService.notifyUser(ticket.getAssignedTo(), ticket,
                        "Customer Reply on " + ticket.getTicketNumber(),
                        actor.getFullName() + " replied on ticket " + ticket.getTicketNumber() + ".");
            }
        }
        return TicketCommentDto.from(comment);
    }

    @Transactional
    public TicketAttachmentDto uploadAttachment(Long ticketId, MultipartFile file, UserPrincipal principal) {
        Ticket ticket = findTicket(ticketId);
        User actor = findUser(principal.getId());

        FileStorageService.StoredFile stored = fileStorageService.store(file);
        TicketAttachment attachment = attachmentRepository.save(TicketAttachment.builder()
                .ticket(ticket)
                .uploadedBy(actor)
                .originalFilename(stored.originalFilename())
                .storedFilename(stored.storedFilename())
                .contentType(stored.contentType())
                .fileSize(stored.fileSize())
                .build());

        logActivity(ticket, actor, "ATTACHMENT_UPLOADED", "attachment", null, stored.originalFilename(),
                "Uploaded attachment " + stored.originalFilename());
        return TicketAttachmentDto.from(attachment);
    }

    @Transactional(readOnly = true)
    public AttachmentDownload downloadAttachment(Long ticketId, Long attachmentId) {
        TicketAttachment attachment = attachmentRepository.findByIdAndTicketId(attachmentId, ticketId)
                .orElseThrow(() -> new ResourceNotFoundException("Attachment not found"));
        Resource resource = fileStorageService.loadAsResource(attachment.getStoredFilename());
        return new AttachmentDownload(attachment.getOriginalFilename(), attachment.getContentType(), resource);
    }

    @Transactional
    public ChangeApprovalDto recordApproval(Long ticketId, ApprovalDecisionRequest req, UserPrincipal principal, String ip) {
        if (!principal.hasRole(RoleName.ADMIN)) {
            throw new AccessDeniedException("Only administrators can approve or reject requests");
        }
        Ticket ticket = findTicket(ticketId);
        if (ticket.getTicketType() != TicketType.CHANGE_REQUEST && ticket.getTicketType() != TicketType.SERVICE_REQUEST) {
            throw new BusinessRuleException("Approvals apply only to Change Requests and Service Requests");
        }
        User approver = findUser(principal.getId());

        ChangeApproval saved = changeApprovalRepository.save(ChangeApproval.builder()
                .ticket(ticket)
                .approver(approver)
                .decision(req.decision())
                .comments(req.comments())
                .decidedAt(Instant.now())
                .build());

        ticket.setApprovalStatus(req.decision());
        if (req.decision() == ApprovalStatus.APPROVED && ticket.getStatus() == TicketStatus.NEW) {
            ticket.setStatus(TicketStatus.OPEN);
        }
        ticketRepository.save(ticket);

        logActivity(ticket, approver, "APPROVAL_RECORDED", "approvalStatus", null, req.decision().name(),
                "Approval decision: " + req.decision() + (req.comments() != null ? " — " + req.comments() : ""));
        auditService.record(approver, "TICKET_APPROVAL", "TICKET", ticket.getTicketNumber(),
                "Decision=" + req.decision(), ip);

        return ChangeApprovalDto.from(saved);
    }

    @Transactional
    public TicketDetailDto linkIncidentToProblem(Long problemId, LinkIncidentRequest req, UserPrincipal principal) {
        if (principal.hasRole(RoleName.USER)) {
            throw new AccessDeniedException("Only IT staff can link incidents to problems");
        }
        Ticket problem = findTicket(problemId);
        if (problem.getTicketType() != TicketType.PROBLEM) {
            throw new BusinessRuleException("Target ticket must be a PROBLEM record");
        }
        Ticket incident = findTicket(req.incidentTicketId());
        if (incident.getTicketType() != TicketType.INCIDENT) {
            throw new BusinessRuleException("Linked ticket must be an INCIDENT record");
        }
        if (problemIncidentLinkRepository.existsByProblemTicketIdAndIncidentTicketId(problemId, incident.getId())) {
            throw new BusinessRuleException("Incident " + incident.getTicketNumber() + " is already linked to this problem");
        }

        User actor = findUser(principal.getId());
        problemIncidentLinkRepository.save(ProblemIncidentLink.builder()
                .problemTicket(problem)
                .incidentTicket(incident)
                .linkedBy(actor)
                .build());

        logActivity(problem, actor, "INCIDENT_LINKED", "linkedIncident", null, incident.getTicketNumber(),
                "Linked incident " + incident.getTicketNumber());
        return buildDetailDto(problem, principal);
    }

    @Transactional(readOnly = true)
    public List<TicketActivityDto> getHistory(Long ticketId) {
        findTicket(ticketId);
        return activityLogRepository.findByTicketIdOrderByCreatedAtDesc(ticketId)
                .stream().map(TicketActivityDto::from).toList();
    }

    private TicketDetailDto buildDetailDto(Ticket ticket, UserPrincipal principal) {
        List<TicketComment> comments = principal.hasRole(RoleName.USER)
                ? commentRepository.findByTicketIdAndInternalFalseOrderByCreatedAtAsc(ticket.getId())
                : commentRepository.findByTicketIdOrderByCreatedAtAsc(ticket.getId());

        List<TicketAttachmentDto> attachments = attachmentRepository.findByTicketIdOrderByCreatedAtDesc(ticket.getId())
                .stream().map(TicketAttachmentDto::from).toList();
        List<TicketActivityDto> history = activityLogRepository.findByTicketIdOrderByCreatedAtDesc(ticket.getId())
                .stream().map(TicketActivityDto::from).toList();
        List<ChangeApprovalDto> approvals = changeApprovalRepository.findByTicketIdOrderByDecidedAtDesc(ticket.getId())
                .stream().map(ChangeApprovalDto::from).toList();
        List<TicketSummaryDto> linkedIncidents = problemIncidentLinkRepository.findByProblemTicketId(ticket.getId())
                .stream().map(link -> TicketSummaryDto.from(link.getIncidentTicket())).toList();

        Set<TicketStatus> allowed = transitionPolicy.getAllowedTransitions(ticket.getStatus(), principal.getRole());

        return TicketDetailDto.of(
                ticket, allowed,
                comments.stream().map(TicketCommentDto::from).toList(),
                attachments, history, approvals, linkedIncidents
        );
    }

    private void recordAssignment(Ticket ticket, User assignee, User assignedBy) {
        assignmentRepository.findFirstByTicketIdAndUnassignedAtIsNullOrderByAssignedAtDesc(ticket.getId())
                .ifPresent(prev -> {
                    prev.setUnassignedAt(Instant.now());
                    assignmentRepository.save(prev);
                });
        assignmentRepository.save(TicketAssignment.builder()
                .ticket(ticket)
                .assignedTo(assignee)
                .assignedBy(assignedBy)
                .assignedAt(Instant.now())
                .build());
    }

    private void logActivity(Ticket ticket, User actor, String action, String field, String oldVal, String newVal, String details) {
        activityLogRepository.save(TicketActivityLog.builder()
                .ticket(ticket)
                .actor(actor)
                .action(action)
                .fieldName(field)
                .oldValue(oldVal)
                .newValue(newVal)
                .details(details)
                .build());
    }

    private User validateAssignee(Long userId) {
        User user = findUser(userId);
        if (!user.isActive()) {
            throw new BusinessRuleException("Cannot assign ticket to a deactivated user");
        }
        if (user.getRole().getName() == RoleName.USER) {
            throw new BusinessRuleException("Tickets can only be assigned to EMPLOYEE or ADMIN accounts");
        }
        return user;
    }

    private synchronized String generateTicketNumber(TicketType type) {
        List<String> latest = ticketRepository.findLatestTicketNumbersByType(type, PageRequest.of(0, 1));
        int nextNum = 10001;
        if (!latest.isEmpty()) {
            String digits = latest.get(0).replaceAll("[^0-9]", "");
            if (!digits.isEmpty()) {
                nextNum = Integer.parseInt(digits) + 1;
            }
        }
        return type.getPrefix() + nextNum;
    }

    private Ticket findTicket(Long id) {
        return ticketRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Ticket not found with id: " + id));
    }

    private User findUser(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
    }

    public record AttachmentDownload(String filename, String contentType, Resource resource) {}
}
