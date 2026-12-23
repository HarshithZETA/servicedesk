package com.nexdesk.domain;

import java.util.Locale;

public record IncidentDefaults(String service, String serviceOffering, String assignmentGroup) {
    public static IncidentDefaults forCategory(String categoryName) {
        String category = categoryName.toLowerCase(Locale.ROOT);
        if (category.contains("network") || category.contains("vpn")) {
            return new IncidentDefaults("Network Services", "VPN Support", "Network Operations");
        }
        if (category.contains("hardware") || category.contains("device")) {
            return new IncidentDefaults("End User Computing", "Laptop Support", "End User Computing");
        }
        if (category.contains("identity") || category.contains("access")) {
            return new IncidentDefaults("Identity and Access", "Account Access", "Identity Services");
        }
        if (category.contains("cloud") || category.contains("infrastructure")) {
            return new IncidentDefaults("Cloud Platform", "Cloud Support", "Cloud Operations");
        }
        return new IncidentDefaults("Service Desk", "General Support", "Service Desk");
    }
}
