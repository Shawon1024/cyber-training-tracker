import {
  Suspense,
} from "react";
import mysql, {
  type Pool,
  type RowDataPacket,
} from "mysql2/promise";
import Image from "next/image";
import DashboardResults, {
  type Award,
  type Requirement,
} from "./dashboard-results";

const defaultReportDate =
  "2026-12-08";

type SearchParams =
  Promise<
    Record<
      string,
      string | string[] | undefined
    >
  >;

interface RequirementRow
  extends RowDataPacket {
  staff_id:
    number;

  full_name:
    string;

  qualification_id:
    number;

  qualification_name:
    string;

  qualification_status:
    Requirement["status"];
}

interface CredentialRow
  extends RowDataPacket {
  staff_id:
    number;

  qualification_id:
    number;

  credential_id:
    number;

  issued_on:
    string;

  expires_on:
    string | null;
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

const reportDateFormatter =
  new Intl.DateTimeFormat(
    "en-GB",
    {
      dateStyle:
        "long",

      timeZone:
        "UTC",
    },
  );

const globalForDatabase =
  globalThis as typeof globalThis & {
    cyberTrainingTrackerPool?:
      Pool;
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

  const port =
    Number.parseInt(
      process.env.DB_PORT ??
        "3306",
      10,
    );

  if (
    !Number.isInteger(
      port,
    ) ||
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

      ssl:
        tlsEnabled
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
      .slice(
        0,
        10,
      ) === value
  );
}

function ShieldMark() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="h-9 w-9"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M24 4 40 10v11c0 10.6-6.5 18.1-16 23C14.5 39.1 8 31.6 8 21V10l16-6Z"
        fill="rgba(49,233,129,0.12)"
        stroke="#31e981"
        strokeWidth="2"
      />

      <path
        d="m16.5 24 5 5 10-11"
        stroke="#91f5ba"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ExternalArrow() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-4 w-4"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path
        d="M7 5h8v8M15 5 5 15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DatabaseIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      aria-hidden="true"
    >
      <ellipse
        cx="12"
        cy="5"
        rx="8"
        ry="3"
      />

      <path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5" />

      <path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
    </svg>
  );
}

export default function Dashboard({
  searchParams,
}: {
  searchParams:
    SearchParams;
}) {
  return (
    <div className="min-h-screen overflow-hidden">
      <header className="border-b border-white/10 bg-[#031a16]/80 backdrop-blur-xl">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-5 px-6 py-4 lg:px-8">
          <a
            href="https://meetshawon.com"
            className="group inline-flex items-center gap-3"
            aria-label="Visit Meet Shawon portfolio"
          >
            <ShieldMark />

            <Image
              src="/logo.png"
              alt="Meet Shawon"
              width={190}
              height={60}
              priority
              className="h-11 w-auto object-contain sm:h-12"
            />

            <span className="hidden border-l border-white/10 pl-3 sm:block">
              <span className="block text-xs font-semibold uppercase tracking-[0.18em] text-green-300">
                Interactive Lab
              </span>

              <span className="mt-1 block text-xs text-gray-500">
                Cybersecurity project demo
              </span>
            </span>
          </a>

          <a
            href="https://meetshawon.com/projects"
            className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-medium text-gray-300 transition hover:border-green-400/30 hover:bg-green-400/10 hover:text-green-200"
          >
            View portfolio

            <ExternalArrow />
          </a>
        </div>
      </header>

      <main>
        <section className="relative px-6 pb-14 pt-16 lg:px-8 lg:pb-20 lg:pt-24">
          <div
            className="pointer-events-none absolute left-1/2 top-8 h-72 w-72 -translate-x-1/2 rounded-full bg-green-400/10 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-end">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-green-400/20 bg-green-400/[0.08] px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.18em] text-green-300">
                <span className="h-2 w-2 rounded-full bg-green-400 shadow-[0_0_14px_rgba(49,233,129,0.8)]" />

                Live portfolio demonstration
              </div>

              <h1 className="mt-7 max-w-4xl text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
                Cybersecurity Training
                and Certification{" "}
                <span className="text-green-300">
                  Tracker
                </span>
              </h1>

              <p className="mt-6 max-w-3xl text-lg leading-8 text-gray-300">
                A server-rendered compliance dashboard showing which
                qualifications employees require, which credentials they have
                earned, and which requirements are current, expiring, expired,
                or missing.
              </p>

              <div className="mt-8 flex flex-wrap gap-2.5">
                {[
                  "Next.js",
                  "TypeScript",
                  "MySQL",
                  "TiDB Cloud",
                  "Vercel",
                  "Parameterized SQL",
                ].map(
                  (
                    technology,
                  ) => (
                    <span
                      key={
                        technology
                      }
                      className="rounded-full border border-white/10 bg-white/[0.035] px-3 py-1.5 text-sm text-gray-300"
                    >
                      {
                        technology
                      }
                    </span>
                  ),
                )}
              </div>
            </div>

            <aside className="rounded-3xl border border-white/10 bg-white/[0.045] p-6 shadow-2xl shadow-black/20 backdrop-blur-md">
              <div className="flex items-center gap-3 text-cyan-300">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-400/10">
                  <DatabaseIcon />
                </span>

                <p className="text-sm font-semibold uppercase tracking-[0.18em]">
                  Demo dataset
                </p>
              </div>

              <dl className="mt-6 grid grid-cols-2 gap-4">
                <div className="rounded-2xl border border-white/10 bg-black/10 p-4">
                  <dt className="text-sm text-gray-400">
                    Employees
                  </dt>

                  <dd className="mt-1 text-2xl font-semibold text-white">
                    7
                  </dd>
                </div>

                <div className="rounded-2xl border border-white/10 bg-black/10 p-4">
                  <dt className="text-sm text-gray-400">
                    Requirements
                  </dt>

                  <dd className="mt-1 text-2xl font-semibold text-white">
                    10
                  </dd>
                </div>
              </dl>

              <p className="mt-5 text-sm leading-6 text-gray-400">
                All people, roles, qualifications, and credential records in
                this demonstration are fictional.
              </p>
            </aside>
          </div>
        </section>

        <section
          id="dashboard"
          className="border-y border-white/10 bg-black/10 px-6 py-14 lg:px-8 lg:py-20"
        >
          <div className="mx-auto w-full max-w-7xl">
            <Suspense
              fallback={
                <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-8">
                  <p
                    role="status"
                    className="text-gray-400"
                  >
                    Loading training report…
                  </p>
                </div>
              }
            >
              <DashboardReport
                searchParams={
                  searchParams
                }
              />
            </Suspense>
          </div>
        </section>
      </main>

      <footer className="px-6 py-8 lg:px-8">
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-4 text-sm text-gray-500 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Built by Md Samsudduha Shawon as a portfolio demonstration.
          </p>

          <div className="flex flex-wrap gap-5">
            <a
              href="https://meetshawon.com"
              className="transition hover:text-green-300"
            >
              Portfolio
            </a>

            <a
              href="https://github.com/Shawon1024/cyber-training-tracker"
              className="inline-flex items-center gap-1.5 transition hover:text-green-300"
            >
              Source code

              <ExternalArrow />
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}

async function DashboardReport({
  searchParams,
}: {
  searchParams:
    SearchParams;
}) {
  const {
    date,
  } = await searchParams;

  const reportDate =
    isReportDate(
      date,
    )
      ? date
      : defaultReportDate;

  const invalidDate =
    date !== undefined &&
    !isReportDate(
      date,
    );

  const formattedDate =
    reportDateFormatter.format(
      new Date(
        `${reportDate}T00:00:00Z`,
      ),
    );

  const database =
    getDatabasePool();

  const [
    [
      requirements,
    ],
    [
      credentials,
    ],
  ] =
    await Promise.all([
      database.execute<
        RequirementRow[]
      >(
        reportSql,
        [
          reportDate,
        ],
      ),

      database.execute<
        CredentialRow[]
      >(
        credentialHistorySql,
        [
          reportDate,
        ],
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
      (
        row,
      ) => {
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
      <div className="rounded-3xl border border-white/10 bg-white/[0.045] p-6 shadow-2xl shadow-black/20 backdrop-blur-md md:p-8">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-green-400">
              Interactive SQL report
            </p>

            <h2 className="mt-3 text-2xl font-semibold text-white sm:text-3xl">
              Qualification status overview
            </h2>

            <p className="mt-3 max-w-2xl leading-7 text-gray-400">
              Reporting position as of{" "}
              <span className="font-medium text-gray-200">
                {
                  formattedDate
                }
              </span>
              . Select another date to rerun the parameterized compliance
              report.
            </p>
          </div>

          <form
            method="get"
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <label className="block text-sm font-medium text-gray-300">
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
                className="mt-2 block w-full rounded-xl border border-white/10 bg-black/20 px-4 py-3 text-white [color-scheme:dark] transition focus:border-green-400/60 focus:outline-none sm:w-auto"
              />
            </label>

            <button
              type="submit"
              className="inline-flex min-h-12 items-center justify-center rounded-xl bg-green-400 px-5 py-3 text-sm font-semibold text-[#032018] transition hover:bg-green-300"
            >
              Run report
            </button>
          </form>
        </div>

        {invalidDate && (
          <p
            role="status"
            className="mt-5 rounded-xl border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm text-amber-200"
          >
            The URL date was invalid. The default report for{" "}
            {
              formattedDate
            }{" "}
            is shown instead.
          </p>
        )}
      </div>

      <DashboardResults
        rows={
          rows
        }
      />
    </>
  );
}