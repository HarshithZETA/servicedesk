package com.nexdesk.integration;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.nexdesk.domain.entity.*;
import com.nexdesk.domain.enums.*;
import com.nexdesk.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class SecurityAndTicketIntegrationTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private RoleRepository roleRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private TicketCategoryRepository categoryRepository;
    @Autowired private SlaPolicyRepository slaPolicyRepository;
    @Autowired private TicketRepository ticketRepository;
    @Autowired private PasswordEncoder passwordEncoder;

    private TicketCategory category;

    @BeforeEach
    void setUp() {
        ticketRepository.deleteAll();
        userRepository.deleteAll();
        categoryRepository.deleteAll();
        slaPolicyRepository.deleteAll();
        roleRepository.deleteAll();

        Role adminRole = roleRepository.save(Role.builder().name(RoleName.ADMIN).build());
        Role empRole = roleRepository.save(Role.builder().name(RoleName.EMPLOYEE).build());
        Role userRole = roleRepository.save(Role.builder().name(RoleName.USER).build());

        userRepository.save(User.builder().fullName("Admin One").email("admin@test.io")
                .passwordHash(passwordEncoder.encode("Password@123")).role(adminRole).active(true).build());
        userRepository.save(User.builder().fullName("Employee One").email("emp@test.io")
                .passwordHash(passwordEncoder.encode("Password@123")).role(empRole).active(true).build());
        userRepository.save(User.builder().fullName("User Alpha").email("user1@test.io")
                .passwordHash(passwordEncoder.encode("Password@123")).role(userRole).active(true).build());
        userRepository.save(User.builder().fullName("User Beta").email("user2@test.io")
                .passwordHash(passwordEncoder.encode("Password@123")).role(userRole).active(true).build());

        category = categoryRepository.save(TicketCategory.builder().name("Network").active(true).build());
        slaPolicyRepository.save(SlaPolicy.builder().name("High").priority(TicketPriority.HIGH)
                .responseTimeMinutes(120).resolutionTimeMinutes(480).active(true).build());
    }

    private String loginAndGetToken(String email) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"email\":\"" + email + "\",\"password\":\"Password@123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode node = objectMapper.readTree(res.getResponse().getContentAsString());
        assertThat(node.toString()).doesNotContain("passwordHash");
        return node.get("accessToken").asText();
    }

    @Test
    void enforcesRoleBoundariesIdorProtectionAndInternalNoteIsolation() throws Exception {
        String adminToken = loginAndGetToken("admin@test.io");
        String empToken = loginAndGetToken("emp@test.io");
        String user1Token = loginAndGetToken("user1@test.io");
        String user2Token = loginAndGetToken("user2@test.io");

        // 1. Unauthenticated request rejected with 401
        mockMvc.perform(get("/api/tickets")).andExpect(status().isUnauthorized());

        // 2. Employee cannot access Admin dashboard or User Management
        mockMvc.perform(get("/api/dashboard/admin").header("Authorization", "Bearer " + empToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/users").header("Authorization", "Bearer " + empToken))
                .andExpect(status().isForbidden());

        // 3. User 1 creates an Incident ticket
        MvcResult created = mockMvc.perform(post("/api/tickets")
                        .header("Authorization", "Bearer " + user1Token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"VPN Down\",\"description\":\"Cannot connect to corporate VPN from remote office\",\"ticketType\":\"INCIDENT\",\"categoryId\":" + category.getId() + ",\"priority\":\"HIGH\",\"impact\":\"HIGH\",\"urgency\":\"HIGH\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.ticketNumber").value("INC10001"))
                .andExpect(jsonPath("$.priority").value("CRITICAL"))
                .andExpect(jsonPath("$.service").value("Network Services"))
                .andExpect(jsonPath("$.assignmentGroup").value("Network Operations"))
                .andReturn();
        long ticketId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        // 4. IDOR Check: User 2 MUST NOT view User 1's private ticket
        mockMvc.perform(get("/api/tickets/" + ticketId)
                        .header("Authorization", "Bearer " + user2Token))
                .andExpect(status().isForbidden());

        // 5. Admin adds an internal note; User 1 MUST NOT see it, Employee/Admin CAN see it
        mockMvc.perform(post("/api/tickets/" + ticketId + "/comments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"body\":\"Secret internal triage note\",\"internal\":true}"))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/api/tickets/" + ticketId)
                        .header("Authorization", "Bearer " + user1Token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.comments.length()").value(0));

        mockMvc.perform(get("/api/tickets/" + ticketId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.comments.length()").value(1));

        // 6. Invalid status transition NEW -> CLOSED rejected with 400
        mockMvc.perform(patch("/api/tickets/" + ticketId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"CLOSED\"}"))
                .andExpect(status().isBadRequest());

        // 7. Logout revokes JWT immediately
        mockMvc.perform(post("/api/auth/logout").header("Authorization", "Bearer " + user1Token))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/auth/me").header("Authorization", "Bearer " + user1Token))
                .andExpect(status().isUnauthorized());
    }
}
