package com.nexdesk.service;

import com.nexdesk.domain.entity.Ticket;
import com.nexdesk.domain.entity.User;
import com.nexdesk.domain.enums.RoleName;
import com.nexdesk.domain.enums.TicketPriority;
import com.nexdesk.domain.enums.TicketStatus;
import com.nexdesk.domain.enums.TicketType;
import com.nexdesk.dto.dashboard.DashboardDtos.*;
import com.nexdesk.dto.ticket.TicketSummaryDto;
import com.nexdesk.repository.TicketRepository;
import com.nexdesk.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.*;

@Service
@RequiredArgsConstructor
public class DashboardReportService {

    private static final Set<TicketStatus> OPEN_STATUSES = Set.of(TicketStatus.NEW, TicketStatus.OPEN, TicketStatus.REOPENED);
    private static final Set<TicketStatus> RESOLVED_STATUSES = Set.of(TicketStatus.RESOLVED, TicketStatus.CLOSED);
    private static final Set<TicketStatus> ACTIVE_STATUSES = Set.of(
            TicketStatus.NEW, TicketStatus.OPEN, TicketStatus.IN_PROGRESS, TicketStatus.ON_HOLD, TicketStatus.REOPENED);

    private final TicketRepository ticketRepository;
    private final UserRepository userRepository;

    @Transactional(readOnly = true)
    public AdminDashboardDto getAdminDashboard() {
        long total = ticketRepository.count();
        long open = ticketRepository.countByStatusIn(OPEN_STATUSES);
        long inProgress = ticketRepository.countByStatus(TicketStatus.IN_PROGRESS);
        long resolved = ticketRepository.countByStatusIn(RESOLVED_STATUSES);
        long slaBreaches = ticketRepository.countBySlaBreachedTrue();
        long criticalIncidents = ticketRepository.countByTicketTypeAndPriorityAndStatusNotIn(
                TicketType.INCIDENT, TicketPriority.CRITICAL, RESOLVED_STATUSES);

        List<EmployeeWorkloadDto> workloads = getEmployeeWorkloads();
        List<NameCount> byType = Arrays.stream(TicketType.values())
                .map(t -> new NameCount(t.name(), ticketRepository.countByTicketType(t))).toList();
        List<NameCount> byPriority = Arrays.stream(TicketPriority.values())
                .map(p -> new NameCount(p.name(), ticketRepository.countByPriority(p))).toList();
        List<MonthlyTrend> trends = buildMonthlyTrends(6);
        List<TicketSummaryDto> recent = ticketRepository.findTop10ByOrderByCreatedAtDesc()
                .stream().map(TicketSummaryDto::from).toList();

        return new AdminDashboardDto(
                total, open, inProgress, resolved, slaBreaches, criticalIncidents,
                workloads, byType, byPriority, trends, recent
        );
    }

    @Transactional(readOnly = true)
    public EmployeeDashboardDto getEmployeeDashboard(Long employeeId) {
        long assignedActive = ticketRepository.countByAssignedToIdAndStatusIn(employeeId, ACTIVE_STATUSES);
        long unassigned = ticketRepository.countByAssignedToIsNullAndStatusNotIn(RESOLVED_STATUSES);
        long pending = ticketRepository.countByAssignedToIdAndStatusIn(employeeId, Set.of(TicketStatus.OPEN, TicketStatus.ON_HOLD, TicketStatus.REOPENED));
        long highPriority = ticketRepository.countByAssignedToIdAndPriorityInAndStatusNotIn(
                employeeId, Set.of(TicketPriority.HIGH, TicketPriority.CRITICAL), RESOLVED_STATUSES);
        long overdue = ticketRepository.countByAssignedToIdAndSlaBreachedTrueAndStatusNotIn(employeeId, RESOLVED_STATUSES);
        long resolved = ticketRepository.countByAssignedToIdAndStatusIn(employeeId, RESOLVED_STATUSES);

        long totalHandled = ticketRepository.countByAssignedToId(employeeId);
        long totalBreached = ticketRepository.countByAssignedToIdAndSlaBreachedTrue(employeeId);
        double compliance = totalHandled == 0 ? 100.0 : round1(((totalHandled - totalBreached) * 100.0) / totalHandled);

        List<NameCount> byStatus = Arrays.stream(TicketStatus.values())
                .map(s -> new NameCount(s.name(), ticketRepository.countByAssignedToIdAndStatusIn(employeeId, Set.of(s))))
                .filter(nc -> nc.count() > 0).toList();

        List<TicketSummaryDto> recent = ticketRepository.findTop5ByAssignedToIdOrderByUpdatedAtDesc(employeeId)
                .stream().map(TicketSummaryDto::from).toList();

        return new EmployeeDashboardDto(
                assignedActive, unassigned, pending, highPriority, overdue, resolved,
                compliance, byStatus, recent
        );
    }

    @Transactional(readOnly = true)
    public UserDashboardDto getUserDashboard(Long userId) {
        long total = ticketRepository.countByCreatedById(userId);
        long open = ticketRepository.countByCreatedByIdAndStatusIn(userId, ACTIVE_STATUSES);
        long resolved = ticketRepository.countByCreatedByIdAndStatusIn(userId, RESOLVED_STATUSES);

        List<NameCount> byStatus = Arrays.stream(TicketStatus.values())
                .map(s -> new NameCount(s.name(), ticketRepository.countByCreatedByIdAndStatusIn(userId, Set.of(s))))
                .filter(nc -> nc.count() > 0).toList();

        List<TicketSummaryDto> recent = ticketRepository.findTop5ByCreatedByIdOrderByUpdatedAtDesc(userId)
                .stream().map(TicketSummaryDto::from).toList();

        return new UserDashboardDto(total, open, resolved, byStatus, recent);
    }

    @Transactional(readOnly = true)
    public List<EmployeeWorkloadDto> getEmployeeWorkloads() {
        List<User> employees = userRepository.findByRoleName(RoleName.EMPLOYEE);
        List<EmployeeWorkloadDto> result = new ArrayList<>();
        for (User emp : employees) {
            long active = ticketRepository.countByAssignedToIdAndStatusIn(emp.getId(), ACTIVE_STATUSES);
            long inProg = ticketRepository.countByAssignedToIdAndStatusIn(emp.getId(), Set.of(TicketStatus.IN_PROGRESS));
            long resolved = ticketRepository.countByAssignedToIdAndStatusIn(emp.getId(), RESOLVED_STATUSES);
            long total = ticketRepository.countByAssignedToId(emp.getId());
            long breached = ticketRepository.countByAssignedToIdAndSlaBreachedTrue(emp.getId());
            double rate = total == 0 ? 100.0 : round1(((total - breached) * 100.0) / total);
            result.add(new EmployeeWorkloadDto(
                    emp.getId(), emp.getFullName(), emp.getEmail(), emp.getDepartment(),
                    active, inProg, resolved, breached, rate
            ));
        }
        return result;
    }

    @Transactional(readOnly = true)
    public TicketReportDto getTicketReport() {
        List<Ticket> all = ticketRepository.findAll();
        Map<String, Long> byStatus = new LinkedHashMap<>();
        Map<String, Long> byType = new LinkedHashMap<>();
        Map<String, Long> byPriority = new LinkedHashMap<>();
        Map<String, Long> byCategory = new LinkedHashMap<>();

        for (Ticket t : all) {
            byStatus.merge(t.getStatus().name(), 1L, Long::sum);
            byType.merge(t.getTicketType().name(), 1L, Long::sum);
            byPriority.merge(t.getPriority().name(), 1L, Long::sum);
            byCategory.merge(t.getCategory().getName(), 1L, Long::sum);
        }
        return new TicketReportDto(all.size(), byStatus, byType, byPriority, byCategory, buildMonthlyTrends(6));
    }

    @Transactional(readOnly = true)
    public SlaReportDto getSlaReport() {
        List<Ticket> all = ticketRepository.findAll();
        long total = all.size();
        long breached = all.stream().filter(Ticket::isSlaBreached).count();
        long within = total - breached;
        double overallRate = total == 0 ? 100.0 : round1((within * 100.0) / total);

        List<PrioritySlaMetric> byPriority = new ArrayList<>();
        for (TicketPriority p : TicketPriority.values()) {
            List<Ticket> group = all.stream().filter(t -> t.getPriority() == p).toList();
            long gTotal = group.size();
            long gBreached = group.stream().filter(Ticket::isSlaBreached).count();
            double rate = gTotal == 0 ? 100.0 : round1(((gTotal - gBreached) * 100.0) / gTotal);
            double avgHours = group.stream()
                    .filter(t -> t.getResolvedAt() != null)
                    .mapToDouble(t -> Duration.between(t.getCreatedAt(), t.getResolvedAt()).toMinutes() / 60.0)
                    .average().orElse(0.0);
            byPriority.add(new PrioritySlaMetric(p.name(), gTotal, gBreached, rate, round1(avgHours)));
        }

        return new SlaReportDto(total, within, breached, overallRate, byPriority);
    }

    private List<MonthlyTrend> buildMonthlyTrends(int months) {
        YearMonth current = YearMonth.now(ZoneOffset.UTC);
        Instant since = current.minusMonths(months - 1L).atDay(1).atStartOfDay().toInstant(ZoneOffset.UTC);
        List<Ticket> recent = ticketRepository.findAllCreatedSince(since);

        Map<YearMonth, long[]> buckets = new LinkedHashMap<>();
        for (int i = months - 1; i >= 0; i--) {
            buckets.put(current.minusMonths(i), new long[]{0, 0});
        }
        for (Ticket t : recent) {
            YearMonth createdYm = YearMonth.from(t.getCreatedAt().atZone(ZoneOffset.UTC));
            if (buckets.containsKey(createdYm)) {
                buckets.get(createdYm)[0]++;
            }
            if (t.getResolvedAt() != null) {
                YearMonth resolvedYm = YearMonth.from(t.getResolvedAt().atZone(ZoneOffset.UTC));
                if (buckets.containsKey(resolvedYm)) {
                    buckets.get(resolvedYm)[1]++;
                }
            }
        }
        DateTimeFormatter fmt = DateTimeFormatter.ofPattern("MMM yyyy");
        return buckets.entrySet().stream()
                .map(e -> new MonthlyTrend(e.getKey().format(fmt), e.getValue()[0], e.getValue()[1]))
                .toList();
    }

    private double round1(double val) {
        return Math.round(val * 10.0) / 10.0;
    }
}
