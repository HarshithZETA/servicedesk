package com.nexdesk.service;

import com.nexdesk.common.exception.BusinessRuleException;
import com.nexdesk.domain.entity.Role;
import com.nexdesk.domain.entity.Ticket;
import com.nexdesk.domain.entity.TicketCategory;
import com.nexdesk.domain.entity.User;
import com.nexdesk.domain.enums.*;
import com.nexdesk.dto.ticket.CreateCommentRequest;
import com.nexdesk.dto.ticket.UpdateStatusRequest;
import com.nexdesk.repository.*;
import com.nexdesk.security.UserPrincipal;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.access.AccessDeniedException;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TicketServiceTest {

    @Mock private TicketRepository ticketRepository;
    @Mock private TicketCategoryRepository categoryRepository;
    @Mock private UserRepository userRepository;
    @Mock private TicketCommentRepository commentRepository;
    @Mock private TicketAttachmentRepository attachmentRepository;
    @Mock private TicketActivityLogRepository activityLogRepository;
    @Mock private TicketAssignmentRepository assignmentRepository;
    @Mock private ChangeApprovalRepository changeApprovalRepository;
    @Mock private ProblemIncidentLinkRepository problemIncidentLinkRepository;
    @Spy  private TicketTransitionPolicy transitionPolicy = new TicketTransitionPolicy();
    @Mock private SlaService slaService;
    @Mock private FileStorageService fileStorageService;
    @Mock private NotificationService notificationService;
    @Mock private AuditService auditService;

    @InjectMocks private TicketService ticketService;

    @Test
    void blocksEndUserFromPostingInternalNotes() {
        User endUser = User.builder().id(10L).fullName("Alex").email("alex@test.io")
                .passwordHash("x").role(Role.builder().name(RoleName.USER).build()).active(true).build();
        Ticket ticket = Ticket.builder().id(1L).ticketNumber("INC10001").createdBy(endUser).build();

        when(ticketRepository.findById(1L)).thenReturn(Optional.of(ticket));
        when(userRepository.findById(10L)).thenReturn(Optional.of(endUser));

        assertThatThrownBy(() -> ticketService.addComment(1L, new CreateCommentRequest("internal", true), new UserPrincipal(endUser)))
                .isInstanceOf(AccessDeniedException.class);
    }

    @Test
    void blocksUnapprovedChangeRequestFromStartingImplementation() {
        User emp = User.builder().id(2L).fullName("Sarah").email("sarah@test.io")
                .passwordHash("x").role(Role.builder().name(RoleName.EMPLOYEE).build()).active(true).build();
        Ticket changeTicket = Ticket.builder()
                .id(5L).ticketNumber("CHG10001").ticketType(TicketType.CHANGE_REQUEST)
                .status(TicketStatus.OPEN).approvalStatus(ApprovalStatus.PENDING)
                .category(TicketCategory.builder().id(1L).name("Cloud").build())
                .createdBy(emp).build();

        when(ticketRepository.findById(5L)).thenReturn(Optional.of(changeTicket));
        when(userRepository.findById(2L)).thenReturn(Optional.of(emp));

        assertThatThrownBy(() -> ticketService.updateStatus(
                5L, new UpdateStatusRequest(TicketStatus.IN_PROGRESS, "Starting"), new UserPrincipal(emp), "127.0.0.1"))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("APPROVED");
    }

    @Test
    void derivesIncidentPriorityFromImpactAndUrgency() {
        assertThat(TicketService.calculatePriority(TicketImpact.HIGH, TicketUrgency.HIGH))
                .isEqualTo(TicketPriority.CRITICAL);
        assertThat(TicketService.calculatePriority(TicketImpact.HIGH, TicketUrgency.LOW))
                .isEqualTo(TicketPriority.MEDIUM);
        assertThat(TicketService.calculatePriority(TicketImpact.LOW, TicketUrgency.MEDIUM))
                .isEqualTo(TicketPriority.LOW);
    }
}
