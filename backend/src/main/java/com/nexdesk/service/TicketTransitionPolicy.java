package com.nexdesk.service;

import com.nexdesk.common.exception.BusinessRuleException;
import com.nexdesk.domain.enums.RoleName;
import com.nexdesk.domain.enums.TicketStatus;
import org.springframework.stereotype.Component;

import java.util.EnumMap;
import java.util.Map;
import java.util.Set;

@Component
public class TicketTransitionPolicy {

    private static final Map<TicketStatus, Set<TicketStatus>> TRANSITIONS = new EnumMap<>(TicketStatus.class);

    static {
        TRANSITIONS.put(TicketStatus.NEW, Set.of(TicketStatus.OPEN));
        TRANSITIONS.put(TicketStatus.OPEN, Set.of(TicketStatus.IN_PROGRESS, TicketStatus.ON_HOLD));
        TRANSITIONS.put(TicketStatus.IN_PROGRESS, Set.of(TicketStatus.ON_HOLD, TicketStatus.RESOLVED));
        TRANSITIONS.put(TicketStatus.ON_HOLD, Set.of(TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED));
        TRANSITIONS.put(TicketStatus.RESOLVED, Set.of(TicketStatus.CLOSED, TicketStatus.REOPENED));
        TRANSITIONS.put(TicketStatus.REOPENED, Set.of(TicketStatus.IN_PROGRESS, TicketStatus.ON_HOLD, TicketStatus.RESOLVED));
        TRANSITIONS.put(TicketStatus.CLOSED, Set.of());
    }

    public Set<TicketStatus> getAllowedTransitions(TicketStatus current, RoleName role) {
        Set<TicketStatus> base = TRANSITIONS.getOrDefault(current, Set.of());
        if (role == RoleName.USER) {
            if (current == TicketStatus.RESOLVED) {
                return Set.of(TicketStatus.REOPENED, TicketStatus.CLOSED);
            }
            return Set.of();
        }
        return base;
    }

    public void validateTransition(TicketStatus current, TicketStatus target, RoleName role) {
        if (current == target) {
            throw new BusinessRuleException("Ticket is already in status " + current);
        }
        Set<TicketStatus> allowed = getAllowedTransitions(current, role);
        if (!allowed.contains(target)) {
            throw new BusinessRuleException(
                    "Invalid status transition from " + current + " to " + target + " for role " + role);
        }
    }
}
