package com.nexdesk.service;

import com.nexdesk.common.exception.ResourceNotFoundException;
import com.nexdesk.domain.entity.User;
import com.nexdesk.dto.auth.AuthResponse;
import com.nexdesk.dto.auth.LoginRequest;
import com.nexdesk.dto.user.UserSummaryDto;
import com.nexdesk.repository.UserRepository;
import com.nexdesk.security.JwtTokenProvider;
import com.nexdesk.security.TokenDenylistService;
import com.nexdesk.security.UserPrincipal;
import io.jsonwebtoken.Claims;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;
    private final TokenDenylistService tokenDenylistService;
    private final UserRepository userRepository;
    private final AuditService auditService;

    @Transactional
    public AuthResponse login(LoginRequest request, String ipAddress) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.email().trim().toLowerCase(), request.password()));
        UserPrincipal principal = (UserPrincipal) auth.getPrincipal();
        User user = userRepository.findById(principal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String token = jwtTokenProvider.generateToken(principal);
        auditService.record(user, "USER_LOGIN", "AUTH", user.getId().toString(),
                "Authenticated successfully with role " + user.getRole().getName(), ipAddress);

        return new AuthResponse(token, "Bearer", jwtTokenProvider.getExpirationMs(), UserSummaryDto.from(user));
    }

    @Transactional
    public void logout(String bearerHeader, UserPrincipal principal, String ipAddress) {
        if (bearerHeader != null && bearerHeader.startsWith("Bearer ")) {
            String token = bearerHeader.substring(7);
            Claims claims = jwtTokenProvider.parseClaims(token);
            tokenDenylistService.revoke(claims.getId(), claims.getExpiration().toInstant());
        }
        userRepository.findById(principal.getId()).ifPresent(user ->
                auditService.record(user, "USER_LOGOUT", "AUTH", user.getId().toString(), "User logged out", ipAddress));
    }

    @Transactional(readOnly = true)
    public UserSummaryDto getCurrentUser(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return UserSummaryDto.from(user);
    }
}
