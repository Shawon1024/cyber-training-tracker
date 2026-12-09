# Cybersecurity Training and Certification Tracker

A MySQL and Next.js dashboard for tracking role-based cybersecurity
training requirements, credential expiry and renewal history.

The demo uses fictional employees and qualifications. Open a requirement
to see the awards behind its status, or change the reporting date to see
how expiry affects the results.

## Dashboard preview

![Dashboard filtered to Daniel Roy, showing one Current requirement and two credential awards](docs/dashboard-renewal-demo.png)

Daniel's renewal appears as one **Current** requirement. His credential
history shows both the original expired award and the valid renewal.

## What the dashboard does

- Counts requirements in four statuses — Current, Expiring soon, Expired and Missing.
- Filters the report by employee, qualification and status.
- Shows award and renewal history for each employee–qualification pair.
- Runs the report for a selected date that can be shared in the URL.

## Database design

The schema uses five tables.

| Table | Purpose |
|---|---|
| `roles` | Stores job roles. |
| `staff` | Stores employees and their assigned roles. |
| `qualifications` | Stores the qualifications the organisation tracks. |
| `role_requirements` | Links each role to its required qualifications. |
| `earned_credentials` | Records awards and renewals with issue and expiry dates. |

The report starts with each employee's role requirements and uses a
`LEFT JOIN` to find awards issued by the reporting date. That keeps
requirements visible for employees who have never earned the qualification.
The report aggregates multiple awards into one status row per requirement.
Each award remains visible in the credential history.

An award is valid through its expiry date. **Expiring soon** covers awards
that expire on the reporting date or within the following 30 days. An
issued award with no expiry date counts as **Current**.

The editable entity relationship diagram is in `training-tracker-erd.drawio`.

## Run locally

### 1. Set up MySQL

Open MySQL Workbench and run these scripts in order against a fresh
project database.

1. `sql/01_create_database.sql`
2. `sql/02_create_tables.sql`
3. `sql/03_insert_sample_data.sql`
4. `sql/05_add_dashboard_demo_data.sql`

`sql/04_qualification_status.sql` is the standalone report for testing in
Workbench. The dashboard uses `dashboard/qualification-status.sql`,
which accepts the reporting date as a query parameter.

### 2. Configure the dashboard account

On a fresh setup, create a read-only MySQL account. Replace the placeholder
with your own password before running this SQL.

```sql
CREATE USER 'tracker_dashboard'@'127.0.0.1'
    IDENTIFIED BY 'REPLACE_WITH_A_STRONG_PASSWORD';

GRANT SELECT ON cyber_training_tracker.*
    TO 'tracker_dashboard'@'127.0.0.1';
```

Create `dashboard/.env.local` and set `DB_PASSWORD` to the same password.

```dotenv
DB_HOST=127.0.0.1
DB_USER=tracker_dashboard
DB_PASSWORD="YOUR_LOCAL_PASSWORD"
DB_NAME=cyber_training_tracker
```

From your working MySQL Workbench connection, run this command to retrieve
the server's RSA public key.

```sql
SHOW STATUS LIKE 'Caching_sha2_password_rsa_public_key';
```

Save the complete **Value** as `dashboard/mysql-public-key.pem`, including
the `BEGIN PUBLIC KEY` and `END PUBLIC KEY` lines. Use the public key from
the MySQL server your dashboard connects to. Keep `.env.local` and the
local PEM file out of the repository.

### 3. Start the dashboard

From the project root, run:

```bash
cd dashboard
npm install
npm run dev
```

Open the local URL printed in Terminal.

## Verify the demo

Set the reporting date to **8 December 2026** and reset the filters.
The report should show **10 requirements across 7 employees**.

| Current | Expiring soon | Expired | Missing |
|---:|---:|---:|---:|
| 3 | 2 | 2 | 3 |

- **Daniel Roy** has one **Current** requirement and two awards in his history.
- **Maya Ali** has one **Missing** requirement and zero awards.
- **Omar Rahman** has a **Current** award with no expiry date and another
  award that expires in exactly 30 days.

To verify the expiry boundary, search for **Aisha Khan** and run the
report for each date below.

| Reporting date | Expected status |
|---|---|
| 19 November 2026 | Current |
| 20 November 2026 | Expiring soon |
| 20 December 2026 | Expiring soon |
| 21 December 2026 | Expired |