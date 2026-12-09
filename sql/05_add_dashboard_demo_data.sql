USE cyber_training_tracker;

START TRANSACTION;

INSERT INTO roles (role_id, role_name)
VALUES
    (2, 'Security Analyst'),
    (3, 'IT Auditor');

INSERT INTO qualifications (qualification_id, qualification_name)
VALUES
    (2, 'Incident Response Fundamentals'),
    (3, 'Security Operations Fundamentals'),
    (4, 'Audit Evidence Workshop');

INSERT INTO role_requirements (role_id, qualification_id)
VALUES
    (2, 2),
    (2, 3),
    (3, 3),
    (3, 4);

INSERT INTO staff (staff_id, full_name, role_id)
VALUES
    (5, 'Priya Shah', 2),
    (6, 'Omar Rahman', 3),
    (7, 'Ellie Morgan', 2);

INSERT INTO earned_credentials
    (credential_id, staff_id, qualification_id, issued_on, expires_on)
VALUES
    (5, 5, 2, '2026-09-01', '2027-09-01'),
    (6, 6, 3, '2026-01-07', '2027-01-07'),
    (7, 6, 4, '2026-06-15', NULL),
    (8, 7, 2, '2025-11-30', '2026-11-30');

COMMIT;

-- Verify the number of people and assigned requirements by role.
SELECT
    r.role_name,
    COUNT(DISTINCT s.staff_id) AS employee_count,
    COUNT(rr.qualification_id) AS requirement_count
FROM roles AS r
JOIN staff AS s ON s.role_id = r.role_id
JOIN role_requirements AS rr ON rr.role_id = r.role_id
GROUP BY r.role_id, r.role_name
ORDER BY r.role_id;