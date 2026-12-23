package com.nexdesk.controller;

import com.nexdesk.domain.enums.TicketPriority;
import com.nexdesk.domain.enums.TicketStatus;
import com.nexdesk.domain.enums.TicketType;
import com.nexdesk.dto.ticket.*;
import com.nexdesk.security.UserPrincipal;
import com.nexdesk.service.TicketService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/tickets")
@RequiredArgsConstructor
public class TicketController {

    private final TicketService ticketService;

    @GetMapping
    public ResponseEntity<Page<TicketSummaryDto>> listTickets(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String scope,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) TicketType type,
            @RequestParam(required = false) TicketStatus status,
            @RequestParam(required = false) TicketPriority priority,
            @RequestParam(required = false) Long categoryId,
            @PageableDefault(size = 15, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(ticketService.searchTickets(
                principal, scope, search, type, status, priority, categoryId, pageable));
    }

    @PostMapping
    public ResponseEntity<TicketDetailDto> createTicket(@Valid @RequestBody CreateTicketRequest request,
                                                        @AuthenticationPrincipal UserPrincipal principal,
                                                        HttpServletRequest httpReq) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ticketService.createTicket(request, principal, httpReq.getRemoteAddr()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("@ticketSecurity.canView(#id, authentication)")
    public ResponseEntity<TicketDetailDto> getTicket(@PathVariable Long id,
                                                     @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ticketService.getTicketDetail(id, principal));
    }

    @PutMapping("/{id}")
    @PreAuthorize("@ticketSecurity.canModify(#id, authentication)")
    public ResponseEntity<TicketDetailDto> updateTicket(@PathVariable Long id,
                                                        @Valid @RequestBody UpdateTicketRequest request,
                                                        @AuthenticationPrincipal UserPrincipal principal,
                                                        HttpServletRequest httpReq) {
        return ResponseEntity.ok(ticketService.updateTicket(id, request, principal, httpReq.getRemoteAddr()));
    }

    @PatchMapping("/{id}/status")
    @PreAuthorize("@ticketSecurity.canModify(#id, authentication)")
    public ResponseEntity<TicketDetailDto> updateStatus(@PathVariable Long id,
                                                        @Valid @RequestBody UpdateStatusRequest request,
                                                        @AuthenticationPrincipal UserPrincipal principal,
                                                        HttpServletRequest httpReq) {
        return ResponseEntity.ok(ticketService.updateStatus(id, request, principal, httpReq.getRemoteAddr()));
    }

    @PatchMapping("/{id}/assign")
    @PreAuthorize("hasAnyRole('ADMIN', 'EMPLOYEE') and @ticketSecurity.canView(#id, authentication)")
    public ResponseEntity<TicketDetailDto> assignTicket(@PathVariable Long id,
                                                        @Valid @RequestBody AssignTicketRequest request,
                                                        @AuthenticationPrincipal UserPrincipal principal,
                                                        HttpServletRequest httpReq) {
        return ResponseEntity.ok(ticketService.assignTicket(id, request, principal, httpReq.getRemoteAddr()));
    }

    @PostMapping("/{id}/comments")
    @PreAuthorize("@ticketSecurity.canView(#id, authentication)")
    public ResponseEntity<TicketCommentDto> addComment(@PathVariable Long id,
                                                       @Valid @RequestBody CreateCommentRequest request,
                                                       @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ticketService.addComment(id, request, principal));
    }

    @GetMapping("/{id}/history")
    @PreAuthorize("@ticketSecurity.canView(#id, authentication)")
    public ResponseEntity<List<TicketActivityDto>> getHistory(@PathVariable Long id) {
        return ResponseEntity.ok(ticketService.getHistory(id));
    }

    @PostMapping(value = "/{id}/attachments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("@ticketSecurity.canView(#id, authentication)")
    public ResponseEntity<TicketAttachmentDto> uploadAttachment(@PathVariable Long id,
                                                                @RequestParam("file") MultipartFile file,
                                                                @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ticketService.uploadAttachment(id, file, principal));
    }

    @GetMapping("/{id}/attachments/{attachmentId}")
    @PreAuthorize("@ticketSecurity.canView(#id, authentication)")
    public ResponseEntity<Resource> downloadAttachment(@PathVariable Long id,
                                                       @PathVariable Long attachmentId) {
        TicketService.AttachmentDownload dl = ticketService.downloadAttachment(id, attachmentId);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(dl.contentType()))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + dl.filename() + "\"")
                .body(dl.resource());
    }

    @PostMapping("/{id}/approvals")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ChangeApprovalDto> recordApproval(@PathVariable Long id,
                                                            @Valid @RequestBody ApprovalDecisionRequest request,
                                                            @AuthenticationPrincipal UserPrincipal principal,
                                                            HttpServletRequest httpReq) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ticketService.recordApproval(id, request, principal, httpReq.getRemoteAddr()));
    }

    @PostMapping("/{id}/link-incident")
    @PreAuthorize("hasAnyRole('ADMIN', 'EMPLOYEE')")
    public ResponseEntity<TicketDetailDto> linkIncident(@PathVariable Long id,
                                                        @Valid @RequestBody LinkIncidentRequest request,
                                                        @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ticketService.linkIncidentToProblem(id, request, principal));
    }
}
