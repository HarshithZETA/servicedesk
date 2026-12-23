package com.nexdesk.controller;

import com.nexdesk.dto.auth.AuthResponse;
import com.nexdesk.dto.auth.LoginRequest;
import com.nexdesk.dto.user.UserSummaryDto;
import com.nexdesk.security.UserPrincipal;
import com.nexdesk.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpReq) {
        return ResponseEntity.ok(authService.login(request, httpReq.getRemoteAddr()));
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(@RequestHeader(value = "Authorization", required = false) String authHeader,
                                                      @AuthenticationPrincipal UserPrincipal principal,
                                                      HttpServletRequest httpReq) {
        authService.logout(authHeader, principal, httpReq.getRemoteAddr());
        return ResponseEntity.ok(Map.of("message", "Logged out successfully"));
    }

    @GetMapping("/me")
    public ResponseEntity<UserSummaryDto> me(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(authService.getCurrentUser(principal.getId()));
    }
}
