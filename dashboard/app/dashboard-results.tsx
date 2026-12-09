"use client";

import { useState } from "react";

const statuses = ["Current", "Expiring soon", "Expired", "Missing"] as const;
type Status = (typeof statuses)[number];

export type Award = {
  id: number;
  issuedOn: string;
  expiresOn: string | null;
};

export type Requirement = {
  id: string;
  employee: string;
  qualification: string;
  status: Status;
  awards: Award[];
};

const statusColours: Record<Status, string> = {
  Current: "bg-emerald-400/10 text-emerald-300",
  "Expiring soon": "bg-amber-400/10 text-amber-300",
  Expired: "bg-rose-400/10 text-rose-300",
  Missing: "bg-violet-400/10 text-violet-300",
};

const fieldClass =
  "mt-1 block w-full rounded-lg border border-slate-700 bg-slate-900 " +
  "px-3 py-2 text-sm text-slate-100 focus-visible:outline-2 " +
  "focus-visible:outline-sky-400";

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "UTC",
});

function formatDate(date: string) {
  return dateFormatter.format(new Date(`${date}T00:00:00Z`));
}

export default function DashboardResults({ rows }: { rows: Requirement[] }) {
  const [employeeSearch, setEmployeeSearch] = useState("");
  const [qualification, setQualification] = useState("");
  const [status, setStatus] = useState<Status | null>(null);

  const qualifications = [...new Set(rows.map((row) => row.qualification))]
    .sort((a, b) => a.localeCompare(b, "en-GB"));
  const search = employeeSearch.trim().toLocaleLowerCase("en-GB");

  const visibleRows = rows.filter((row) => {
    const matchesEmployee = row.employee.toLocaleLowerCase("en-GB").includes(search);
    const matchesQualification = !qualification || row.qualification === qualification;
    const matchesStatus = !status || row.status === status;

    return matchesEmployee && matchesQualification && matchesStatus;
  });

  function resetFilters() {
    setEmployeeSearch("");
    setQualification("");
    setStatus(null);
  }

  return (
    <>
      <section
        aria-label="Filter by qualification status"
        className="my-8 grid grid-cols-2 gap-4 sm:grid-cols-4"
      >
        {statuses.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={status === option}
            onClick={() => setStatus(status === option ? null : option)}
            className={`rounded-xl border bg-slate-900 p-5 text-left ${
              status === option
                ? "border-sky-400"
                : "border-slate-800 hover:border-slate-500"
            }`}
          >
            <StatusBadge status={option} />
            <span className="mt-3 block text-3xl font-semibold">
              {rows.filter((row) => row.status === option).length}
            </span>
          </button>
        ))}
      </section>

      <section aria-labelledby="requirements-heading">
        <h2 id="requirements-heading" className="mb-4 text-lg font-semibold">
          Staff requirements
        </h2>

        <div className="mb-4 grid gap-3 sm:grid-cols-2">
          <label className="text-sm text-slate-300">
            Search employees
            <input
              type="search"
              value={employeeSearch}
              onChange={(event) => setEmployeeSearch(event.target.value)}
              placeholder="Enter a name"
              className={fieldClass}
            />
          </label>

          <label className="text-sm text-slate-300">
            Qualification
            <select
              value={qualification}
              onChange={(event) => setQualification(event.target.value)}
              className={fieldClass}
            >
              <option value="">All qualifications</option>
              {qualifications.map((option) => (
                <option key={option} value={option}>{option}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p role="status" className="text-sm text-slate-400">
            Showing {visibleRows.length} of {rows.length} requirements
            {status && ` · ${status}`}
          </p>
          <button
            type="button"
            onClick={resetFilters}
            disabled={!employeeSearch && !qualification && !status}
            className="rounded-md px-2 py-1 text-sm text-sky-300
              enabled:hover:bg-slate-800 disabled:text-slate-500"
          >
            Reset filters
          </button>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-900 text-slate-300">
              <tr>
                <th scope="col" className="p-4">Employee</th>
                <th scope="col" className="p-4">Required qualification</th>
                <th scope="col" className="p-4">Status</th>
                <th scope="col" className="p-4">Credential history</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map((row) => (
                <tr key={row.id} className="border-t border-slate-800 align-top">
                  <th scope="row" className="p-4 font-medium">{row.employee}</th>
                  <td className="p-4">{row.qualification}</td>
                  <td className="p-4"><StatusBadge status={row.status} /></td>
                  <td className="min-w-48 p-4">
                    <CredentialHistory row={row} />
                  </td>
                </tr>
              ))}
              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-4 text-slate-400">
                    No requirements match these filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}

function StatusBadge({ status }: { status: Status }) {
  return (
    <span className={`inline-block rounded-full px-2 py-1 text-xs ${statusColours[status]}`}>
      {status}
    </span>
  );
}

function CredentialHistory({ row }: { row: Requirement }) {
  return (
    <details>
      <summary className="cursor-pointer text-sky-300">
        View history ({row.awards.length})
        <span className="sr-only"> for {row.employee}, {row.qualification}</span>
      </summary>

      {row.awards.length === 0 ? (
        <p className="mt-2 text-slate-400">
          No credentials recorded as of the report date.
        </p>
      ) : (
        <ul className="mt-2 space-y-2">
          {row.awards.map((award) => (
            <li key={award.id} className="rounded-md bg-slate-900 p-2 text-slate-300">
              <p>Issued {formatDate(award.issuedOn)}</p>
              <p>
                {award.expiresOn
                  ? `Expires ${formatDate(award.expiresOn)}`
                  : "No expiry date"}
              </p>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}