ALTER TABLE tickets
    ADD COLUMN contact_type VARCHAR(20) NOT NULL DEFAULT 'SELF_SERVICE',
    ADD COLUMN impact VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    ADD COLUMN urgency VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',
    ADD COLUMN subcategory VARCHAR(100),
    ADD COLUMN service VARCHAR(120),
    ADD COLUMN service_offering VARCHAR(120),
    ADD COLUMN assignment_group VARCHAR(120);

UPDATE tickets
SET impact = CASE priority
        WHEN 'CRITICAL' THEN 'HIGH'
        WHEN 'HIGH' THEN 'HIGH'
        WHEN 'LOW' THEN 'LOW'
        ELSE 'MEDIUM'
    END,
    urgency = CASE priority
        WHEN 'CRITICAL' THEN 'HIGH'
        WHEN 'HIGH' THEN 'MEDIUM'
        WHEN 'LOW' THEN 'LOW'
        ELSE 'MEDIUM'
    END
WHERE ticket_type = 'INCIDENT';
