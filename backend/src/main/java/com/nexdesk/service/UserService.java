package com.nexdesk.service;

import com.nexdesk.common.exception.BusinessRuleException;
import com.nexdesk.common.exception.ResourceNotFoundException;
import com.nexdesk.domain.entity.Role;
import com.nexdesk.domain.entity.User;
import com.nexdesk.domain.enums.RoleName;
import com.nexdesk.dto.user.CreateUserRequest;
import com.nexdesk.dto.user.UpdateProfileRequest;
import com.nexdesk.dto.user.UpdateUserRequest;
import com.nexdesk.dto.user.UserSummaryDto;
import com.nexdesk.repository.RoleRepository;
import com.nexdesk.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class UserService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuditService auditService;

    @Transactional(readOnly = true)
    public Page<UserSummaryDto> listUsers(String search, RoleName role, Boolean active, Pageable pageable) {
        String normalizedSearch = (search == null || search.isBlank()) ? null : search.trim();
        return userRepository.searchUsers(normalizedSearch, role, active, pageable).map(UserSummaryDto::from);
    }

    @Transactional(readOnly = true)
    public List<UserSummaryDto> listActiveEmployees() {
        return userRepository.findByRoleNameAndActiveTrue(RoleName.EMPLOYEE)
                .stream().map(UserSummaryDto::from).toList();
    }

    @Transactional(readOnly = true)
    public UserSummaryDto getUser(Long id) {
        return UserSummaryDto.from(findEntity(id));
    }

    @Transactional
    public UserSummaryDto createUser(CreateUserRequest req, User actor, String ip) {
        String email = req.email().trim().toLowerCase();
        if (userRepository.existsByEmailIgnoreCase(email)) {
            throw new BusinessRuleException("A user with email " + email + " already exists");
        }
        Role role = roleRepository.findByName(req.role())
                .orElseThrow(() -> new ResourceNotFoundException("Role not found: " + req.role()));

        User user = User.builder()
                .fullName(req.fullName().trim())
                .email(email)
                .passwordHash(passwordEncoder.encode(req.password()))
                .department(req.department())
                .jobTitle(req.jobTitle())
                .phone(req.phone())
                .role(role)
                .active(true)
                .build();

        User saved = userRepository.save(user);
        auditService.record(actor, "USER_CREATED", "USER", saved.getId().toString(),
                "Created user " + saved.getEmail() + " with role " + role.getName(), ip);
        return UserSummaryDto.from(saved);
    }

    @Transactional
    public UserSummaryDto updateUser(Long id, UpdateUserRequest req, User actor, String ip) {
        User user = findEntity(id);
        if (req.fullName() != null && !req.fullName().isBlank()) user.setFullName(req.fullName().trim());
        if (req.department() != null) user.setDepartment(req.department().trim());
        if (req.jobTitle() != null) user.setJobTitle(req.jobTitle().trim());
        if (req.phone() != null) user.setPhone(req.phone().trim());
        if (req.active() != null) {
            if (user.getId().equals(actor.getId()) && !req.active()) {
                throw new BusinessRuleException("Administrators cannot deactivate their own account");
            }
            user.setActive(req.active());
        }
        if (req.role() != null) {
            Role role = roleRepository.findByName(req.role())
                    .orElseThrow(() -> new ResourceNotFoundException("Role not found"));
            user.setRole(role);
        }
        if (req.password() != null && !req.password().isBlank()) {
            user.setPasswordHash(passwordEncoder.encode(req.password()));
        }
        User saved = userRepository.save(user);
        auditService.record(actor, "USER_UPDATED", "USER", saved.getId().toString(),
                "Updated user " + saved.getEmail(), ip);
        return UserSummaryDto.from(saved);
    }

    @Transactional
    public void deactivateUser(Long id, User actor, String ip) {
        User user = findEntity(id);
        if (user.getId().equals(actor.getId())) {
            throw new BusinessRuleException("You cannot deactivate your own account");
        }
        user.setActive(false);
        userRepository.save(user);
        auditService.record(actor, "USER_DEACTIVATED", "USER", user.getId().toString(),
                "Deactivated user " + user.getEmail(), ip);
    }

    @Transactional
    public UserSummaryDto updateOwnProfile(Long userId, UpdateProfileRequest req) {
        User user = findEntity(userId);
        user.setFullName(req.fullName().trim());
        user.setDepartment(req.department());
        user.setJobTitle(req.jobTitle());
        user.setPhone(req.phone());
        return UserSummaryDto.from(userRepository.save(user));
    }

    public User findEntity(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
    }
}
