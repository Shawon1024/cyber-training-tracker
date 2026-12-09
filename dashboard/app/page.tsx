import { readFileSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { Suspense } from "react";
import { authPlugins } from "mysql2";
import mysql, { type RowDataPacket } from "mysql2/promise";
import DashboardResults, {
  type Award,
  type Requirement,
} from "./dashboard-results";

const defaultReportDate = "2026-12-08";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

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

const db = mysql.createPool({
  host: process.env.DB_HOST,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  connectionLimit: 4,
  dateStrings: true,
  authPlugins: {
    caching_sha2_password: authPlugins.caching_sha2_password({
      serverPublicKey: readFileSync(
        path.join(process.cwd(), "mysql-public-key.pem"),
        "utf8",
      ),
    }),
  },
});

const credentialHistorySql = `
  SELECT
      ec.staff_id,
      ec.qualification_id,
      ec.credential_id,
      ec.issued_on,
      ec.expires_on
  FROM earned_credentials AS ec
  JOIN staff AS s ON s.staff_id = ec.staff_id
  JOIN role_requirements AS rr
      ON rr.role_id = s.role_id
     AND rr.qualification_id = ec.qualification_id
  WHERE ec.issued_on <= CAST(? AS DATE)
  ORDER BY ec.issued_on DESC, ec.credential_id DESC
`;

const reportDateFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "long",
  timeZone: "UTC",
});

function isReportDate(value: string | string[] | undefined): value is string {
  if (typeof value !== "string" || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00Z`);

  return (
    Number.isFinite(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

export default function Dashboard({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="min-h-screen bg-slate-950 px-6 py-12 text-slate-100">
      <div className="mx-auto max-w-5xl">
        <h1 className="text-3xl font-semibold">Cybersecurity Training Tracker</h1>

        <Suspense
          fallback={
            <p role="status" className="mt-8 text-slate-400">
              Loading training report…
            </p>
          }
        >
          <DashboardReport searchParams={searchParams} />
        </Suspense>
      </div>
    </main>
  );
}

async function DashboardReport({ searchParams }: { searchParams: SearchParams }) {
  const { date } = await searchParams;
  const reportDate = isReportDate(date) ? date : defaultReportDate;
  const invalidDate = date !== undefined && !isReportDate(date);
  const formattedDate = reportDateFormatter.format(
    new Date(`${reportDate}T00:00:00Z`),
  );

  const sql = await readFile(
    path.join(process.cwd(), "qualification-status.sql"),
    "utf8",
  );

  const [[requirements], [credentials]] = await Promise.all([
    db.execute<RequirementRow[]>(sql, [reportDate]),
    db.execute<CredentialRow[]>(credentialHistorySql, [reportDate]),
  ]);

  const awardsByRequirement = new Map<string, Award[]>();

  for (const credential of credentials) {
    const key = `${credential.staff_id}-${credential.qualification_id}`;
    const awards = awardsByRequirement.get(key) ?? [];

    awards.push({
      id: credential.credential_id,
      issuedOn: credential.issued_on,
      expiresOn: credential.expires_on,
    });

    awardsByRequirement.set(key, awards);
  }

  const rows: Requirement[] = requirements.map((row) => {
    const key = `${row.staff_id}-${row.qualification_id}`;

    return {
      id: key,
      employee: row.full_name,
      qualification: row.qualification_name,
      status: row.qualification_status,
      awards: awardsByRequirement.get(key) ?? [],
    };
  });

  return (
    <>
      <p className="mt-2 text-slate-400">Demo report · {formattedDate}</p>

      <form method="get" className="mt-6 flex flex-wrap items-end gap-3">
        <label className="block text-sm text-slate-300">
          Reporting date
          <input
            type="date"
            name="date"
            defaultValue={reportDate}
            min="1000-01-01"
            max="9999-12-31"
            required
            className="mt-1 block rounded-lg border border-slate-700
              bg-slate-900 px-3 py-2 text-slate-100 [color-scheme:dark]"
          />
        </label>

        <button
          type="submit"
          className="rounded-lg bg-sky-300 px-4 py-2 text-sm
            font-semibold text-slate-950 hover:bg-sky-200"
        >
          Run report
        </button>
      </form>

      {invalidDate && (
        <p role="status" className="mt-2 text-sm text-amber-300">
          The URL date was invalid. Showing the default report for {formattedDate}.
        </p>
      )}

      <DashboardResults rows={rows} />
    </>
  );
}