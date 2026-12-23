package com.nexdesk.security;

import com.nexdesk.domain.entity.Ticket;
import com.nexdesk.domain.enums.RoleName;
import com.nexdesk.repository.TicketRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;

@Service("ticketSecurity")
@RequiredArgsConstructor
public class TicketSecurityService {

    private final TicketRepository ticketRepository;

    public boolean canView(Long ticketId, Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UserPrincipal principal)) {
            return false;
        }
        if (principal.hasRole(RoleName.ADMIN)) {
            return true;
        }
        return ticketRepository.findById(ticketId)
                .map(ticket -> canPrincipalView(principal, ticket))
                .orElse(true); // Let service throw clean 404 when missing
    }

    public boolean canModify(Long ticketId, Authentication authentication) {
        if (authentication == null || !(authentication.getPrincipal() instanceof UserPrincipal principal)) {
            return false;
        }
        if (principal.hasRole(RoleName.ADMIN)) {
            return true;
        }
        return ticketRepository.findById(ticketId)
                .map(ticket -> {
                    if (principal.hasRole(RoleName.EMPLOYEE)) {
                        return ticket.getAssignedTo() == null
                                || ticket.getAssignedTo().getId().equals(principal.getId());
                    }
                    return ticket.getCreatedBy().getId().equals(principal.getId());
                })
                .orElse(true);
    }

    private boolean canPrincipalView(UserPrincipal principal, Ticket ticket) {
        if (principal.hasRole(RoleName.EMPLOYEE)) {
            return ticket.getAssignedTo() == null
                    || ticket.getAssignedTo().getId().equals(principal.getId())
                    || ticket.getCreatedBy().getId().equals(principal.getId());
        }
        return ticket.getCreatedBy().getId().equals(principal.getId());
    }
}
