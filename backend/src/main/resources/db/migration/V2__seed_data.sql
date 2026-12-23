-- ============================================================
-- NexDesk Enterprise ITSM - Development & Demo Seed Data (V2)
-- ============================================================

-- 1. Roles
INSERT INTO roles (name, description) VALUES
    ('ADMIN', 'Full platform administrator with user, SLA, and audit control'),
    ('EMPLOYEE', 'IT support engineer managing and resolving tickets'),
    ('USER', 'Enterprise end-user submitting and tracking IT requests')
ON CONFLICT (name) DO NOTHING;

-- 2. Default SLA Policies
INSERT INTO sla_policies (name, priority, response_time_minutes, resolution_time_minutes, active) VALUES
    ('Critical Incident SLA', 'CRITICAL', 60, 240, TRUE),
    ('High Priority SLA', 'HIGH', 120, 480, TRUE),
    ('Standard Medium SLA', 'MEDIUM', 240, 1440, TRUE),
    ('Low Priority SLA', 'LOW', 480, 4320, TRUE)
ON CONFLICT (priority) DO NOTHING;

-- 3. Ticket Categories
INSERT INTO ticket_categories (name, description, active) VALUES
    ('Network & VPN', 'Connectivity, Wi-Fi, VPN, firewall, and DNS issues', TRUE),
    ('Hardware & Devices', 'Laptops, monitors, peripherals, and docking stations', TRUE),
    ('Software & Licensing', 'Enterprise software installation, updates, and licenses', TRUE),
    ('Identity & Access', 'SSO, MFA resets, RBAC permissions, and account onboarding', TRUE),
    ('Cloud & Infrastructure', 'Kubernetes, AWS/GCP resources, CI/CD, and production services', TRUE),
    ('Email & Collaboration', 'Workspace email, calendar, Slack/Teams, and conferencing', TRUE)
ON CONFLICT (name) DO NOTHING;
