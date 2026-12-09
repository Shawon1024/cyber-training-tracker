WITH report_params AS (
    SELECT CAST(? AS DATE) AS report_date
),
requirement_summary AS (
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
    JOIN roles AS r
        ON r.role_id = s.role_id
    JOIN role_requirements AS rr
        ON rr.role_id = r.role_id
    JOIN qualifications AS q
        ON q.qualification_id = rr.qualification_id
    CROSS JOIN report_params AS p
    LEFT JOIN earned_credentials AS ec
        ON ec.staff_id = s.staff_id
       AND ec.qualification_id = q.qualification_id
       AND ec.issued_on <= p.report_date
    GROUP BY
        s.staff_id,
        s.full_name,
        r.role_name,
        q.qualification_id,
        q.qualification_name
)
SELECT
    rs.staff_id,
    rs.full_name,
    rs.role_name,
    rs.qualification_id,
    rs.qualification_name,
    rs.award_count,
    rs.latest_expiry,
    CASE
        WHEN rs.award_count = 0 THEN 'Missing'
        WHEN rs.non_expiring_count > 0 THEN 'Current'
        WHEN rs.latest_expiry < p.report_date THEN 'Expired'
        WHEN rs.latest_expiry <= DATE_ADD(p.report_date, INTERVAL 30 DAY)
            THEN 'Expiring soon'
        ELSE 'Current'
    END AS qualification_status
FROM requirement_summary AS rs
CROSS JOIN report_params AS p
ORDER BY rs.staff_id, rs.qualification_id;