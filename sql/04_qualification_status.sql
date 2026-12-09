USE cyber_training_tracker;

SET @report_date = CAST('2026-12-08' AS DATE);

WITH requirement_summary AS (
    SELECT
        s.staff_id,
        s.full_name,
        r.role_name,
        q.qualification_id,
        q.qualification_name,
        COUNT(ec.credential_id) AS award_count,
        COUNT(ec.credential_id) - COUNT(ec.expires_on) AS non_expiring_count,
        MAX(ec.expires_on) AS latest_expiry
    FROM staff AS s
    JOIN roles AS r ON r.role_id = s.role_id
    JOIN role_requirements AS rr ON rr.role_id = s.role_id
    JOIN qualifications AS q ON q.qualification_id = rr.qualification_id
    LEFT JOIN earned_credentials AS ec
        ON ec.staff_id = s.staff_id
       AND ec.qualification_id = q.qualification_id
       AND ec.issued_on <= @report_date
    GROUP BY
        s.staff_id, s.full_name, r.role_name,
        q.qualification_id, q.qualification_name
)
SELECT
    full_name,
    role_name,
    qualification_name,
    award_count,
    latest_expiry,
    CASE
        WHEN award_count = 0 THEN 'Missing'
        WHEN non_expiring_count > 0 THEN 'Current'
        WHEN latest_expiry < @report_date THEN 'Expired'
        WHEN latest_expiry <= DATE_ADD(@report_date, INTERVAL 30 DAY)
            THEN 'Expiring soon'
        ELSE 'Current'
    END AS qualification_status
FROM requirement_summary
ORDER BY staff_id, qualification_id;