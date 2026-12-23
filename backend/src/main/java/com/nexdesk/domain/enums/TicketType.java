package com.nexdesk.domain.enums;

public enum TicketType {
    INCIDENT("INC"),
    SERVICE_REQUEST("SRQ"),
    PROBLEM("PRB"),
    CHANGE_REQUEST("CHG");

    private final String prefix;

    TicketType(String prefix) {
        this.prefix = prefix;
    }

    public String getPrefix() {
        return prefix;
    }
}
