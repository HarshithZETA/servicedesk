package com.nexdesk.controller;

import com.nexdesk.domain.entity.User;
import com.nexdesk.domain.enums.RoleName;
import com.nexdesk.dto.user.CreateUserRequest;
import com.nexdesk.dto.user.UpdateProfileRequest;
import com.nexdesk.dto.user.UpdateUserRequest;
import com.nexdesk.dto.user.UserSummaryDto;
import com.nexdesk.security.UserPrincipal;
import com.nexdesk.service.UserService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
@RequiredArgsConstructor
public class UserController {

    private final UserService userService;

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Page<UserSummaryDto>> listUsers(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) RoleName role,
            @RequestParam(required = false) Boolean active,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(userService.listUsers(search, role, active, pageable));
    }

    @GetMapping("/employees")
    @PreAuthorize("hasAnyRole('ADMIN', 'EMPLOYEE')")
    public ResponseEntity<List<UserSummaryDto>> listEmployees() {
        return ResponseEntity.ok(userService.listActiveEmployees());
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserSummaryDto> createUser(@Valid @RequestBody CreateUserRequest request,
                                                     @AuthenticationPrincipal UserPrincipal principal,
                                                     HttpServletRequest httpReq) {
        User actor = userService.findEntity(principal.getId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(userService.createUser(request, actor, httpReq.getRemoteAddr()));
    }

    @GetMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN') or #id == authentication.principal.id")
    public ResponseEntity<UserSummaryDto> getUser(@PathVariable Long id) {
        return ResponseEntity.ok(userService.getUser(id));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<UserSummaryDto> updateUser(@PathVariable Long id,
                                                     @Valid @RequestBody UpdateUserRequest request,
                                                     @AuthenticationPrincipal UserPrincipal principal,
                                                     HttpServletRequest httpReq) {
        User actor = userService.findEntity(principal.getId());
        return ResponseEntity.ok(userService.updateUser(id, request, actor, httpReq.getRemoteAddr()));
    }

    @PutMapping("/me/profile")
    public ResponseEntity<UserSummaryDto> updateMyProfile(@Valid @RequestBody UpdateProfileRequest request,
                                                          @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(userService.updateOwnProfile(principal.getId(), request));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<Map<String, String>> deactivateUser(@PathVariable Long id,
                                                              @AuthenticationPrincipal UserPrincipal principal,
                                                              HttpServletRequest httpReq) {
        User actor = userService.findEntity(principal.getId());
        userService.deactivateUser(id, actor, httpReq.getRemoteAddr());
        return ResponseEntity.ok(Map.of("message", "User account deactivated"));
    }
}
