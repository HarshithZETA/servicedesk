package com.nexdesk.controller;

import com.nexdesk.domain.entity.User;
import com.nexdesk.dto.sla.SlaPolicyDto;
import com.nexdesk.security.UserPrincipal;
import com.nexdesk.service.SlaService;
import com.nexdesk.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sla")
@RequiredArgsConstructor
public class SlaController {

    private final SlaService slaService;
    private final UserService userService;

    @GetMapping("/policies")
    public ResponseEntity<List<SlaPolicyDto>> listPolicies() {
        return ResponseEntity.ok(slaService.listPolicies());
    }

    @PostMapping("/policies")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SlaPolicyDto> createPolicy(@Valid @RequestBody SlaPolicyDto dto,
                                                     @AuthenticationPrincipal UserPrincipal principal,
                                                     HttpServletRequest req) {
        User actor = userService.findEntity(principal.getId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(slaService.createPolicy(dto, actor, req.getRemoteAddr()));
    }

    @PutMapping("/policies/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<SlaPolicyDto> updatePolicy(@PathVariable Long id,
                                                     @Valid @RequestBody SlaPolicyDto dto,
                                                     @AuthenticationPrincipal UserPrincipal principal,
                                                     HttpServletRequest req) {
        User actor = userService.findEntity(principal.getId());
        return ResponseEntity.ok(slaService.updatePolicy(id, dto, actor, req.getRemoteAddr()));
    }
}
