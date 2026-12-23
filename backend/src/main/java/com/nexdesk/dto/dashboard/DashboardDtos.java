package com.nexdesk.dto.dashboard;

import com.nexdesk.dto.ticket.TicketSummaryDto;

import java.util.List;
import java.util.Map;

public class DashboardDtos {

    public record NameCount(String name, long count) {}

    public record MonthlyTrend(String month, long created, long resolved) {}

    public record EmployeeWorkloadDto(
            Long employeeId,
            String fullName,
            String email,
            String department,
            long assignedActive,
            long inProgress,
            long resolvedTotal,
            long slaBreached,
            double slaComplianceRate
    ) {}

    public record AdminDashboardDto(
            long totalTickets,
            long openTickets,
            long inProgressTickets,
            long resolvedTickets,
            long slaBreaches,
            long criticalIncidents,
            List<EmployeeWorkloadDto> employeeWorkloads,
            List<NameCount> distributionByType,
            List<NameCount> distributionByPriority,
            List<MonthlyTrend> monthlyTrends,
            List<TicketSummaryDto> recentTickets
    ) {}

    public record EmployeeDashboardDto(
            long myAssignedTickets,
            long unassignedQueueCount,
            long pendingTickets,
            long highPriorityTickets,
            long overdueTickets,
            long resolvedTickets,
            double slaComplianceRate,
            List<NameCount> myTicketsByStatus,
            List<TicketSummaryDto> recentAssignedTickets
    ) {}

    public record UserDashboardDto(
            long myTotalTickets,
            long openTickets,
            long resolvedTickets,
            List<NameCount> ticketsByStatus,
            List<TicketSummaryDto> recentTickets
    ) {}

    public record TicketReportDto(
            long totalTickets,
            Map<String, Long> byStatus,
            Map<String, Long> byType,
            Map<String, Long> byPriority,
            Map<String, Long> byCategory,
            List<MonthlyTrend> monthlyTrends
    ) {}

    public record SlaReportDto(
            long totalEvaluated,
            long withinSla,
            long breached,
            double overallComplianceRate,
            List<PrioritySlaMetric> byPriority
    ) {}

    public record PrioritySlaMetric(
            String priority,
            long total,
            long breached,
            double complianceRate,
            double avgResolutionHours
    ) {}
}
