UPDATE tickets t
SET service = CASE
        WHEN c.name ILIKE '%network%' OR c.name ILIKE '%vpn%' THEN 'Network Services'
        WHEN c.name ILIKE '%hardware%' OR c.name ILIKE '%device%' THEN 'End User Computing'
        WHEN c.name ILIKE '%identity%' OR c.name ILIKE '%access%' THEN 'Identity and Access'
        WHEN c.name ILIKE '%cloud%' OR c.name ILIKE '%infrastructure%' THEN 'Cloud Platform'
        ELSE 'Service Desk'
    END,
    service_offering = CASE
        WHEN c.name ILIKE '%network%' OR c.name ILIKE '%vpn%' THEN 'VPN Support'
        WHEN c.name ILIKE '%hardware%' OR c.name ILIKE '%device%' THEN 'Laptop Support'
        WHEN c.name ILIKE '%identity%' OR c.name ILIKE '%access%' THEN 'Account Access'
        WHEN c.name ILIKE '%cloud%' OR c.name ILIKE '%infrastructure%' THEN 'Cloud Support'
        ELSE 'General Support'
    END,
    assignment_group = CASE
        WHEN c.name ILIKE '%network%' OR c.name ILIKE '%vpn%' THEN 'Network Operations'
        WHEN c.name ILIKE '%hardware%' OR c.name ILIKE '%device%' THEN 'End User Computing'
        WHEN c.name ILIKE '%identity%' OR c.name ILIKE '%access%' THEN 'Identity Services'
        WHEN c.name ILIKE '%cloud%' OR c.name ILIKE '%infrastructure%' THEN 'Cloud Operations'
        ELSE 'Service Desk'
    END
FROM ticket_categories c
WHERE t.category_id = c.id
  AND t.ticket_type = 'INCIDENT'
  AND (t.service IS NULL OR t.service_offering IS NULL OR t.assignment_group IS NULL);
