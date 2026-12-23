package com.nexdesk.controller;

import com.nexdesk.dto.dashboard.DashboardDtos.*;
import com.nexdesk.service.DashboardReportService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
public class ReportController {

    private final DashboardReportService dashboardReportService;

    @GetMapping("/tickets")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<TicketReportDto> ticketReport() {
        return ResponseEntity.ok(dashboardReportService.getTicketReport());
    }

    @GetMapping("/employees")
    @PreAuthorize("hasAnyRole('ADMIN', 'EMPLOYEE')")
    public ResponseEntity<List<EmployeeWorkloadDto>> employeeReport() {
        return ResponseEntity.ok(dashboardReportService.getEmployeeWorkloads());
    }

    @GetMapping("/sla")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SlaReportDto> slaReport() {
        return ResponseEntity.ok(dashboardReportService.getSlaReport());
    }
}
