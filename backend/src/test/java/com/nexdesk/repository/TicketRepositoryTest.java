package com.nexdesk.repository;

import com.nexdesk.domain.entity.*;
import com.nexdesk.domain.enums.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.orm.jpa.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@ActiveProfiles("test")
class TicketRepositoryTest {

    @Autowired private RoleRepository roleRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private TicketCategoryRepository categoryRepository;
    @Autowired private TicketRepository ticketRepository;

    @Test
    void findsOverdueTicketsAndCountsByRoleOwnership() {
        Role userRole = roleRepository.save(Role.builder().name(RoleName.USER).build());
        User user = userRepository.save(User.builder()
                .fullName("Jane Doe").email("jane@test.io").passwordHash("hash").role(userRole).active(true).build());
        TicketCategory cat = categoryRepository.save(TicketCategory.builder().name("Cloud").active(true).build());

        Ticket overdue = ticketRepository.save(Ticket.builder()
                .ticketNumber("INC10099").title("DB Latency").description("High latency on cluster")
                .ticketType(TicketType.INCIDENT).category(cat).priority(TicketPriority.CRITICAL)
                .status(TicketStatus.OPEN).createdBy(user)
                .slaDeadline(Instant.now().minus(10, ChronoUnit.MINUTES))
                .slaBreached(false).build());

        List<Ticket> found = ticketRepository.findBySlaBreachedFalseAndSlaDeadlineBeforeAndStatusNotIn(
                Instant.now(), Set.of(TicketStatus.RESOLVED, TicketStatus.CLOSED));

        assertThat(found).extracting(Ticket::getTicketNumber).containsExactly(overdue.getTicketNumber());
        assertThat(ticketRepository.countByCreatedById(user.getId())).isEqualTo(1L);
    }
}
