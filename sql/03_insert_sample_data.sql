USE cyber_training_tracker;

START TRANSACTION;

INSERT INTO roles (role_id, role_name)
VALUES (1, 'IT Technician');

INSERT INTO qualifications (qualification_id, qualification_name)
VALUES (1, 'Network Fundamentals');

INSERT INTO role_requirements (role_id, qualification_id)
VALUES (1, 1);

INSERT INTO staff (staff_id, full_name, role_id)
VALUES
    (1, 'Maya Ali', 1),
    (2, 'Daniel Roy', 1),
    (3, 'Aisha Khan', 1),
    (4, 'Sam Patel', 1);

INSERT INTO earned_credentials
    (credential_id, staff_id, qualification_id, issued_on, expires_on)
VALUES
    (1, 2, 1, '2025-11-15', '2026-11-15'),
    (2, 2, 1, '2026-11-15', '2027-11-15'),
    (3, 3, 1, '2025-12-20', '2026-12-20'),
    (4, 4, 1, '2025-11-30', '2026-11-30');

COMMIT;

-- Verify each employee's requirement and show every matching award.
SELECT
    s.full_name,
    q.qualification_name,
    ec.credential_id,
    ec.issued_on,
    ec.expires_on
FROM staff AS s
JOIN role_requirements AS rr ON rr.role_id = s.role_id
JOIN qualifications AS q ON q.qualification_id = rr.qualification_id
LEFT JOIN earned_credentials AS ec
    ON ec.staff_id = s.staff_id
   AND ec.qualification_id = q.qualification_id
ORDER BY s.staff_id, ec.issued_on;