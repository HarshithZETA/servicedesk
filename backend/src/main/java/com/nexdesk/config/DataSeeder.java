package com.nexdesk.config;

import com.nexdesk.domain.IncidentDefaults;
import com.nexdesk.domain.entity.*;
import com.nexdesk.domain.enums.*;
import com.nexdesk.repository.*;
import com.nexdesk.service.SlaService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

@Component
@Profile("!test")
@RequiredArgsConstructor
@Slf4j
public class DataSeeder implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserRepository userRepository;
    private final TicketCategoryRepository categoryRepository;
    private final SlaPolicyRepository slaPolicyRepository;
    private final TicketRepository ticketRepository;
    private final TicketCommentRepository commentRepository;
    private final TicketActivityLogRepository activityLogRepository;
    private final ProblemIncidentLinkRepository linkRepository;
    private final ChangeApprovalRepository approvalRepository;
    private final AuditLogRepository auditLogRepository;
    private final SlaService slaService;
    private final PasswordEncoder passwordEncoder;

    @Override
    @Transactional
    public void run(String... args) {
        if (userRepository.count() > 0) return;
        log.info("Seeding NexDesk enterprise demo users and ITSM records...");

        Role adminRole = roleRepository.findByName(RoleName.ADMIN).orElseThrow();
        Role empRole = roleRepository.findByName(RoleName.EMPLOYEE).orElseThrow();
        Role userRole = roleRepository.findByName(RoleName.USER).orElseThrow();

        User admin = userRepository.save(User.builder()
                .fullName("Elena Vance").email("admin@nexdesk.io")
                .passwordHash(passwordEncoder.encode("Admin@123"))
                .department("IT Operations").jobTitle("ITSM Platform Director").phone("+1-555-0100")
                .role(adminRole).active(true).build());

        User emp1 = userRepository.save(User.builder()
                .fullName("Sarah Chen").email("sarah.chen@nexdesk.io")
                .passwordHash(passwordEncoder.encode("Employee@123"))
                .department("Infrastructure & SRE").jobTitle("Senior Support Engineer").phone("+1-555-0101")
                .role(empRole).active(true).build());

        User emp2 = userRepository.save(User.builder()
                .fullName("Marcus Reed").email("marcus.reed@nexdesk.io")
                .passwordHash(passwordEncoder.encode("Employee@123"))
                .department("Workplace IT").jobTitle("IT Support Specialist").phone("+1-555-0102")
                .role(empRole).active(true).build());

        User user1 = userRepository.save(User.builder()
                .fullName("Alex Rivera").email("alex.rivera@nexdesk.io")
                .passwordHash(passwordEncoder.encode("User@123"))
                .department("Finance").jobTitle("Senior Financial Analyst").phone("+1-555-0201")
                .role(userRole).active(true).build());

        User user2 = userRepository.save(User.builder()
                .fullName("Priya Nair").email("priya.nair@nexdesk.io")
                .passwordHash(passwordEncoder.encode("User@123"))
                .department("Product Engineering").jobTitle("Staff Software Engineer").phone("+1-555-0202")
                .role(userRole).active(true).build());

        TicketCategory network = categoryRepository.findByNameIgnoreCase("Network & VPN").orElseThrow();
        TicketCategory hardware = categoryRepository.findByNameIgnoreCase("Hardware & Devices").orElseThrow();
        TicketCategory access = categoryRepository.findByNameIgnoreCase("Identity & Access").orElseThrow();
        TicketCategory cloud = categoryRepository.findByNameIgnoreCase("Cloud & Infrastructure").orElseThrow();

        Instant now = Instant.now();

        // 1. Critical Incident (In Progress)
        Ticket inc1 = createSeedTicket("INC10001", "Production VPN Gateway Dropping Connections (APAC)",
                "Multiple remote engineers report intermittent IPSec VPN disconnects every 15 minutes on gateway-apac-02.",
                TicketType.INCIDENT, network, TicketPriority.CRITICAL, TicketStatus.IN_PROGRESS,
                user2, emp1, now.minus(2, ChronoUnit.HOURS), null);

        // 2. High Incident (Breached SLA example)
        Ticket inc2 = createSeedTicket("INC10002", "SSO Login Loop Affecting Finance ERP Portal",
                "SAML assertion fails with HTTP 403 after Okta redirect for Finance team members.",
                TicketType.INCIDENT, access, TicketPriority.HIGH, TicketStatus.OPEN,
                user1, emp1, now.minus(11, ChronoUnit.HOURS), null);

        // 3. Unassigned Incident
        createSeedTicket("INC10003", "External Monitor Flickering on USB-C Dock",
                "ThinkPad dock disconnects HDMI display intermittently when waking from sleep.",
                TicketType.INCIDENT, hardware, TicketPriority.MEDIUM, TicketStatus.NEW,
                user1, null, now.minus(3, ChronoUnit.HOURS), null);

        // 4. Resolved Incident
        Ticket inc4 = createSeedTicket("INC10004", "Shared Printer Offline on Floor 4 East",
                "HP LaserJet Enterprise shows spooler offline error across Windows workstations.",
                TicketType.INCIDENT, hardware, TicketPriority.LOW, TicketStatus.RESOLVED,
                user2, emp2, now.minus(30, ChronoUnit.HOURS), now.minus(24, ChronoUnit.HOURS));

        // 5. Service Request
        Ticket srq1 = createSeedTicket("SRQ10001", "Provision MacBook Pro M3 & JetBrains License",
                "Onboarding equipment and software license request for incoming backend engineer.",
                TicketType.SERVICE_REQUEST, hardware, TicketPriority.MEDIUM, TicketStatus.IN_PROGRESS,
                user2, emp2, now.minus(16, ChronoUnit.HOURS), null);
        srq1.setCatalogItem("Developer Workstation Bundle");
        srq1.setApprovalStatus(ApprovalStatus.APPROVED);
        ticketRepository.save(srq1);

        // 6. Problem Record linked to INC10001 & INC10002
        Ticket prb1 = createSeedTicket("PRB10001", "Recurring Edge Router BGP Flap Causing VPN & SSO Timeouts",
                "Root cause investigation into recurring latency spikes across edge transit links.",
                TicketType.PROBLEM, network, TicketPriority.HIGH, TicketStatus.IN_PROGRESS,
                emp1, emp1, now.minus(20, ChronoUnit.HOURS), null);
        prb1.setRootCause("Memory leak in router firmware v17.3 causing BGP keepalive misses under peak load.");
        prb1.setWorkaround("Failover APAC VPN traffic to secondary gateway-apac-01.");
        prb1.setPermanentSolution("Upgrade edge router cluster to patched firmware v17.4.2 during Sunday maintenance.");
        ticketRepository.save(prb1);

        linkRepository.save(ProblemIncidentLink.builder().problemTicket(prb1).incidentTicket(inc1).linkedBy(emp1).build());
        linkRepository.save(ProblemIncidentLink.builder().problemTicket(prb1).incidentTicket(inc2).linkedBy(emp1).build());

        // 7. Change Request with Approval
        Ticket chg1 = createSeedTicket("CHG10001", "Upgrade Production PostgreSQL Cluster 15.6 -> 16.4",
                "Planned zero-downtime blue/green database upgrade for core enterprise services.",
                TicketType.CHANGE_REQUEST, cloud, TicketPriority.HIGH, TicketStatus.OPEN,
                emp1, emp1, now.minus(12, ChronoUnit.HOURS), null);
        chg1.setImplementationPlan("1. Snapshot primary DB\n2. Sync logical replica on PG 16.4\n3. Cutover PgBouncer pool\n4. Verify health checks");
        chg1.setRiskAssessment("Medium risk: Brief 15-second connection pause during pool cutover. Rollback via standby promotion.");
        chg1.setScheduledStart(now.plus(48, ChronoUnit.HOURS));
        chg1.setScheduledEnd(now.plus(50, ChronoUnit.HOURS));
        chg1.setApprovalStatus(ApprovalStatus.APPROVED);
        ticketRepository.save(chg1);

        approvalRepository.save(ChangeApproval.builder()
                .ticket(chg1).approver(admin).decision(ApprovalStatus.APPROVED)
                .comments("CAB approved for Sunday 02:00 UTC maintenance window.").decidedAt(now.minus(5, ChronoUnit.HOURS)).build());

        // Comments (Public + Internal)
        commentRepository.save(TicketComment.builder().ticket(inc1).author(emp1)
                .body("We have confirmed packet drops on gateway-apac-02 and rerouted active sessions to the backup node.")
                .internal(false).build());
        commentRepository.save(TicketComment.builder().ticket(inc1).author(emp1)
                .body("Internal SRE Note: Correlated with PRB10001 BGP flap telemetry; capturing pcap logs before reboot.")
                .internal(true).build());

        // Activity logs
        activityLogRepository.save(TicketActivityLog.builder()
                .ticket(inc1).actor(user2).action("TICKET_CREATED").fieldName("status")
                .newValue("NEW").details("Incident reported via NexDesk portal").build());
        activityLogRepository.save(TicketActivityLog.builder()
                .ticket(inc1).actor(emp1).action("STATUS_CHANGED").fieldName("status")
                .oldValue("OPEN").newValue("IN_PROGRESS").details("Investigation started by SRE team").build());

        // Initial Audit Log
        auditLogRepository.save(AuditLog.builder()
                .actor(admin).actorEmail(admin.getEmail()).action("SYSTEM_INITIALIZED")
                .entityType("SYSTEM").entityId("bootstrap").details("Initial seed dataset verified").ipAddress("127.0.0.1").build());

        log.info("NexDesk seed completed successfully (demo tickets created).");
    }

    private Ticket createSeedTicket(String num, String title, String desc, TicketType type,
                                    TicketCategory cat, TicketPriority priority, TicketStatus status,
                                    User creator, User assignee, Instant createdAt, Instant resolvedAt) {
        Ticket t = Ticket.builder()
                .ticketNumber(num).title(title).description(desc).ticketType(type)
                .category(cat).priority(priority).status(status)
                .createdBy(creator).assignedTo(assignee)
                .firstResponseAt(assignee != null ? createdAt.plus(25, ChronoUnit.MINUTES) : null)
                .createdAt(createdAt).resolvedAt(resolvedAt)
                .build();
        if (type == TicketType.INCIDENT) {
            IncidentDefaults defaults = IncidentDefaults.forCategory(cat.getName());
            t.setService(defaults.service());
            t.setServiceOffering(defaults.serviceOffering());
            t.setAssignmentGroup(defaults.assignmentGroup());
            switch (priority) {
                case CRITICAL -> {
                    t.setImpact(TicketImpact.HIGH);
                    t.setUrgency(TicketUrgency.HIGH);
                }
                case HIGH -> {
                    t.setImpact(TicketImpact.HIGH);
                    t.setUrgency(TicketUrgency.MEDIUM);
                }
                case LOW -> {
                    t.setImpact(TicketImpact.LOW);
                    t.setUrgency(TicketUrgency.LOW);
                }
                case MEDIUM -> {
                    t.setImpact(TicketImpact.MEDIUM);
                    t.setUrgency(TicketUrgency.MEDIUM);
                }
            }
        }
        slaService.applySlaPolicy(t, createdAt);
        return ticketRepository.save(t);
    }
}
