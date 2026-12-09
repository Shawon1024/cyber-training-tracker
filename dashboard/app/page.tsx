import { Suspense } from "react";
import mysql, {
  type Pool,
  type RowDataPacket,
} from "mysql2/promise";

import DashboardResults, {
  type Award,
  type Requirement,
} from "./dashboard-results";

const defaultReportDate = "2026-12-08";

type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

interface RequirementRow extends RowDataPacket {
  staff_id: number;
  full_name: string;
  qualification_id: number;
  qualification_name: string;
  qualification_status: Requirement["status"];
}

interface CredentialRow extends RowDataPacket {
  staff_id: number;
  qualification_id: number;
  credential_id: number;
  issued_on: string;
  expires_on: string | null;
}

const reportSql = `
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
          COUNT(ec.credential_id) - COUNT(ec.expires_on)
              AS non_expiring_count,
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
          WHEN rs.latest_expiry <= DATE_ADD(
              p.report_date,
              INTERVAL 30 DAY
          ) THEN 'Expiring soon'
          ELSE 'Current'
      END AS qualification_status
  FROM requirement_summary AS rs
  CROSS JOIN report_params AS p
  ORDER BY
      rs.staff_id,
      rs.qualification_id
`;

const credentialHistorySql = `
  SELECT
      ec.staff_id,
      ec.qualification_id,
      ec.credential_id,
      ec.issued_on,
      ec.expires_on
  FROM earned_credentials AS ec
  JOIN staff AS s
      ON s.staff_id = ec.staff_id
  JOIN role_requirements AS rr
      ON rr.role_id = s.role_id
     AND rr.qualification_id = ec.qualification_id
  WHERE ec.issued_on <= CAST(? AS DATE)
  ORDER BY
      ec.issued_on DESC,
      ec.credential_id DESC
`;

const reportDateFormatter = new Intl.DateTimeFormat(
  "en-GB",
  {
    dateStyle: "long",
    timeZone: "UTC",
  },
);

const globalForDatabase =
  globalThis as typeof globalThis & {
    cyberTrainingTrackerPool?: Pool;
  };

function getDatabasePool() {
  if (
    globalForDatabase
      .cyberTrainingTrackerPool
  ) {
    return globalForDatabase
      .cyberTrainingTrackerPool;
  }

  const requiredVariables = [
    "DB_HOST",
    "DB_USER",
    "DB_PASSWORD",
    "DB_NAME",
  ] as const;

  const missingVariables =
    requiredVariables.filter(
      (name) =>
        !process.env[name],
    );

  if (
    missingVariables.length >
    0
  ) {
    throw new Error(
      `Missing database environment variables: ${missingVariables.join(", ")}`,
    );
  }

  const port = Number.parseInt(
    process.env.DB_PORT ??
      "3306",
    10,
  );

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error(
      "DB_PORT must be a valid TCP port number.",
    );
  }

  const tlsEnabled =
    process.env.DB_SSL ===
    "true";

  const pool =
    mysql.createPool({
      host:
        process.env.DB_HOST,

      port,

      user:
        process.env.DB_USER,

      password:
        process.env
          .DB_PASSWORD,

      database:
        process.env.DB_NAME,

      ssl: tlsEnabled
        ? {
            minVersion:
              "TLSv1.2",

            rejectUnauthorized:
              true,
          }
        : undefined,

      waitForConnections:
        true,

      connectionLimit:
        4,

      maxIdle:
        4,

      idleTimeout:
        60_000,

      queueLimit:
        0,

      connectTimeout:
        10_000,

      enableKeepAlive:
        true,

      keepAliveInitialDelay:
        0,

      dateStrings:
        true,
    });

  globalForDatabase
    .cyberTrainingTrackerPool =
    pool;

  return pool;
}

function isReportDate(
  value:
    | string
    | string[]
    | undefined,
): value is string {
  if (
    typeof value !==
      "string" ||
    !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(
      value,
    )
  ) {
    return false;
  }

  const date =
    new Date(
      `${value}T00:00:00Z`,
    );

  return (
    Number.isFinite(
      date.getTime(),
    ) &&
    date
      .toISOString()
      .slice(0, 10) ===
      value
  );
}

export default function Dashboard({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-semibold">
          Cybersecurity Training
          Tracker
        </h1>

        <Suspense
          fallback={
            <p
              role="status"
              className="mt-8 text-slate-400"
            >
              Loading training
              report…
            </p>
          }
        >
          <DashboardReport
            searchParams={
              searchParams
            }
          />
        </Suspense>
      </div>
    </main>
  );
}

async function DashboardReport({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const {
    date,
  } = await searchParams;

  const reportDate =
    isReportDate(date)
      ? date
      : defaultReportDate;

  const invalidDate =
    date !== undefined &&
    !isReportDate(date);

  const formattedDate =
    reportDateFormatter.format(
      new Date(
        `${reportDate}T00:00:00Z`,
      ),
    );

  const database =
    getDatabasePool();

  const [
    [requirements],
    [credentials],
  ] = await Promise.all([
    database.execute<
      RequirementRow[]
    >(
      reportSql,
      [reportDate],
    ),

    database.execute<
      CredentialRow[]
    >(
      credentialHistorySql,
      [reportDate],
    ),
  ]);

  const awardsByRequirement =
    new Map<
      string,
      Award[]
    >();

  for (
    const credential of
    credentials
  ) {
    const key =
      `${credential.staff_id}-${credential.qualification_id}`;

    const awards =
      awardsByRequirement.get(
        key,
      ) ?? [];

    awards.push({
      id:
        credential
          .credential_id,

      issuedOn:
        credential.issued_on,

      expiresOn:
        credential.expires_on,
    });

    awardsByRequirement.set(
      key,
      awards,
    );
  }

  const rows:
    Requirement[] =
    requirements.map(
      (row) => {
        const key =
          `${row.staff_id}-${row.qualification_id}`;

        return {
          id:
            key,

          employee:
            row.full_name,

          qualification:
            row
              .qualification_name,

          status:
            row
              .qualification_status,

          awards:
            awardsByRequirement.get(
              key,
            ) ?? [],
        };
      },
    );

  return (
    <>
      <p className="mt-2 text-slate-400">
        Demo report ·{" "}
        {formattedDate}
      </p>

      <form
        method="get"
        className="mt-6 flex flex-wrap items-end gap-3"
      >
        <label className="block text-sm text-slate-300">
          Reporting date

          <input
            type="date"
            name="date"
            defaultValue={
              reportDate
            }
            min="1000-01-01"
            max="9999-12-31"
            required
            className="mt-1 block rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-slate-100 [color-scheme:dark]"
          />
        </label>

        <button
          type="submit"
          className="rounded-lg bg-sky-300 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-sky-200"
        >
          Run report
        </button>
      </form>

      {invalidDate && (
        <p
          role="status"
          className="mt-2 text-sm text-amber-300"
        >
          The URL date was
          invalid. Showing the
          default report for{" "}
          {formattedDate}.
        </p>
      )}

      <DashboardResults
        rows={rows}
      />
    </>
  );
}