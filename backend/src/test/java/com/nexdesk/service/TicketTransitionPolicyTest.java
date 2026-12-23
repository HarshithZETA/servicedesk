package com.nexdesk.service;

import com.nexdesk.common.exception.BusinessRuleException;
import com.nexdesk.domain.enums.RoleName;
import com.nexdesk.domain.enums.TicketStatus;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThatNoException;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class TicketTransitionPolicyTest {

    private final TicketTransitionPolicy policy = new TicketTransitionPolicy();

    @Test
    void allowsValidEmployeeLifecycleTransitions() {
        assertThatNoException().isThrownBy(() -> policy.validateTransition(TicketStatus.NEW, TicketStatus.OPEN, RoleName.EMPLOYEE));
        assertThatNoException().isThrownBy(() -> policy.validateTransition(TicketStatus.OPEN, TicketStatus.IN_PROGRESS, RoleName.EMPLOYEE));
        assertThatNoException().isThrownBy(() -> policy.validateTransition(TicketStatus.IN_PROGRESS, TicketStatus.RESOLVED, RoleName.EMPLOYEE));
        assertThatNoException().isThrownBy(() -> policy.validateTransition(TicketStatus.RESOLVED, TicketStatus.CLOSED, RoleName.ADMIN));
    }

    @Test
    void rejectsInvalidTransitions() {
        assertThatThrownBy(() -> policy.validateTransition(TicketStatus.NEW, TicketStatus.CLOSED, RoleName.ADMIN))
                .isInstanceOf(BusinessRuleException.class)
                .hasMessageContaining("Invalid status transition");

        assertThatThrownBy(() -> policy.validateTransition(TicketStatus.CLOSED, TicketStatus.REOPENED, RoleName.ADMIN))
                .isInstanceOf(BusinessRuleException.class);
    }

    @Test
    void userCanOnlyReopenOrCloseResolvedTickets() {
        assertThatNoException().isThrownBy(() -> policy.validateTransition(TicketStatus.RESOLVED, TicketStatus.REOPENED, RoleName.USER));
        assertThatNoException().isThrownBy(() -> policy.validateTransition(TicketStatus.RESOLVED, TicketStatus.CLOSED, RoleName.USER));
        assertThatThrownBy(() -> policy.validateTransition(TicketStatus.OPEN, TicketStatus.IN_PROGRESS, RoleName.USER))
                .isInstanceOf(BusinessRuleException.class);
    }
}
