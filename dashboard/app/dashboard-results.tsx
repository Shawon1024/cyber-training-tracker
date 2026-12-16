"use client";

import {
  useState,
} from "react";

const statuses = [
  "Current",
  "Expiring soon",
  "Expired",
  "Missing",
] as const;

type Status =
  (typeof statuses)[number];

export type Award = {
  id:
    number;

  issuedOn:
    string;

  expiresOn:
    string | null;
};

export type Requirement = {
  id:
    string;

  employee:
    string;

  qualification:
    string;

  status:
    Status;

  awards:
    Award[];
};

const statusBadgeColours:
  Record<
    Status,
    string
  > = {
  Current:
    "border-emerald-400/20 bg-emerald-400/10 text-emerald-200",

  "Expiring soon":
    "border-amber-400/20 bg-amber-400/10 text-amber-200",

  Expired:
    "border-rose-400/20 bg-rose-400/10 text-rose-200",

  Missing:
    "border-violet-400/20 bg-violet-400/10 text-violet-200",
};

const statusCardColours:
  Record<
    Status,
    string
  > = {
  Current:
    "hover:border-emerald-400/35 aria-pressed:border-emerald-400/60 aria-pressed:bg-emerald-400/[0.08]",

  "Expiring soon":
    "hover:border-amber-400/35 aria-pressed:border-amber-400/60 aria-pressed:bg-amber-400/[0.08]",

  Expired:
    "hover:border-rose-400/35 aria-pressed:border-rose-400/60 aria-pressed:bg-rose-400/[0.08]",

  Missing:
    "hover:border-violet-400/35 aria-pressed:border-violet-400/60 aria-pressed:bg-violet-400/[0.08]",
};

const fieldClass =
  "mt-2 block w-full rounded-xl border border-white/10 " +
  "bg-black/20 px-4 py-3 text-sm text-white transition " +
  "placeholder:text-gray-600 focus:border-green-400/60 " +
  "focus:outline-none";

const dateFormatter =
  new Intl.DateTimeFormat(
    "en-GB",
    {
      dateStyle:
        "medium",

      timeZone:
        "UTC",
    },
  );

function formatDate(
  date:
    string,
) {
  return dateFormatter.format(
    new Date(
      `${date}T00:00:00Z`,
    ),
  );
}

function ChevronIcon() {
  return (
    <svg
      viewBox="0 0 20 20"
      className="h-4 w-4 transition group-open:rotate-180"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      aria-hidden="true"
    >
      <path
        d="m5 7.5 5 5 5-5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function DashboardResults({
  rows,
}: {
  rows:
    Requirement[];
}) {
  const [
    employeeSearch,
    setEmployeeSearch,
  ] =
    useState("");

  const [
    qualification,
    setQualification,
  ] =
    useState("");

  const [
    status,
    setStatus,
  ] =
    useState<
      Status | null
    >(
      null,
    );

  const qualifications = [
    ...new Set(
      rows.map(
        (
          row,
        ) =>
          row.qualification,
      ),
    ),
  ].sort(
    (
      first,
      second,
    ) =>
      first.localeCompare(
        second,
        "en-GB",
      ),
  );

  const search =
    employeeSearch
      .trim()
      .toLocaleLowerCase(
        "en-GB",
      );

  const visibleRows =
    rows.filter(
      (
        row,
      ) => {
        const matchesEmployee =
          row.employee
            .toLocaleLowerCase(
              "en-GB",
            )
            .includes(
              search,
            );

        const matchesQualification =
          !qualification ||
          row.qualification ===
            qualification;

        const matchesStatus =
          !status ||
          row.status ===
            status;

        return (
          matchesEmployee &&
          matchesQualification &&
          matchesStatus
        );
      },
    );

  function resetFilters() {
    setEmployeeSearch(
      "",
    );

    setQualification(
      "",
    );

    setStatus(
      null,
    );
  }

  const filtersActive =
    Boolean(
      employeeSearch ||
        qualification ||
        status,
    );

  return (
    <>
      <section
        aria-label="Filter by qualification status"
        className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4"
      >
        {statuses.map(
          (
            option,
          ) => {
            const count =
              rows.filter(
                (
                  row,
                ) =>
                  row.status ===
                  option,
              ).length;

            return (
              <button
                key={
                  option
                }
                type="button"
                aria-pressed={
                  status ===
                  option
                }
                onClick={
                  () =>
                    setStatus(
                      status ===
                        option
                        ? null
                        : option,
                    )
                }
                className={`group rounded-2xl border border-white/10 bg-white/[0.04] p-5 text-left shadow-lg shadow-black/10 backdrop-blur-sm transition ${statusCardColours[option]}`}
              >
                <StatusBadge
                  status={
                    option
                  }
                />

                <span className="mt-5 block text-3xl font-semibold text-white">
                  {
                    count
                  }
                </span>

                <span className="mt-1 block text-xs text-gray-500">
                  requirements
                </span>
              </button>
            );
          },
        )}
      </section>

      <section
        aria-labelledby="requirements-heading"
        className="mt-8 rounded-3xl border border-white/10 bg-white/[0.04] p-5 shadow-2xl shadow-black/15 backdrop-blur-md md:p-8"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-cyan-300">
              Detailed results
            </p>

            <h2
              id="requirements-heading"
              className="mt-2 text-2xl font-semibold text-white"
            >
              Staff requirements
            </h2>

            <p className="mt-2 text-sm leading-6 text-gray-400">
              Search employees, filter qualifications, or select a status card
              to inspect the report.
            </p>
          </div>

          <p className="rounded-full border border-white/10 bg-black/10 px-3 py-1.5 text-xs text-gray-400">
            Fictional demonstration data
          </p>
        </div>

        <div className="mt-7 grid gap-4 md:grid-cols-2">
          <label className="text-sm font-medium text-gray-300">
            Search employees

            <input
              type="search"
              value={
                employeeSearch
              }
              onChange={
                (
                  event,
                ) =>
                  setEmployeeSearch(
                    event.target
                      .value,
                  )
              }
              placeholder="Enter an employee name"
              className={
                fieldClass
              }
            />
          </label>

          <label className="text-sm font-medium text-gray-300">
            Qualification

            <select
              value={
                qualification
              }
              onChange={
                (
                  event,
                ) =>
                  setQualification(
                    event.target
                      .value,
                  )
              }
              className={
                fieldClass
              }
            >
              <option value="">
                All qualifications
              </option>

              {qualifications.map(
                (
                  option,
                ) => (
                  <option
                    key={
                      option
                    }
                    value={
                      option
                    }
                  >
                    {
                      option
                    }
                  </option>
                ),
              )}
            </select>
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-5">
          <p
            role="status"
            className="text-sm text-gray-400"
          >
            Showing{" "}
            <span className="font-medium text-gray-200">
              {
                visibleRows.length
              }
            </span>{" "}
            of{" "}
            <span className="font-medium text-gray-200">
              {
                rows.length
              }
            </span>{" "}
            requirements
            {status &&
              ` · ${status}`}
          </p>

          <button
            type="button"
            onClick={
              resetFilters
            }
            disabled={
              !filtersActive
            }
            className="rounded-lg px-3 py-2 text-sm font-medium text-green-300 transition enabled:hover:bg-green-400/10 enabled:hover:text-green-200 disabled:cursor-not-allowed disabled:text-gray-600"
          >
            Reset filters
          </button>
        </div>

        <div className="mt-5 hidden overflow-hidden rounded-2xl border border-white/10 md:block">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-white/[0.045] text-gray-300">
                <tr>
                  <th
                    scope="col"
                    className="px-5 py-4 font-semibold"
                  >
                    Employee
                  </th>

                  <th
                    scope="col"
                    className="px-5 py-4 font-semibold"
                  >
                    Required qualification
                  </th>

                  <th
                    scope="col"
                    className="px-5 py-4 font-semibold"
                  >
                    Status
                  </th>

                  <th
                    scope="col"
                    className="px-5 py-4 font-semibold"
                  >
                    Credential history
                  </th>
                </tr>
              </thead>

              <tbody>
                {visibleRows.map(
                  (
                    row,
                  ) => (
                    <tr
                      key={
                        row.id
                      }
                      className="border-t border-white/10 align-top transition hover:bg-white/[0.025]"
                    >
                      <th
                        scope="row"
                        className="px-5 py-5 font-medium text-white"
                      >
                        {
                          row.employee
                        }
                      </th>

                      <td className="px-5 py-5 text-gray-300">
                        {
                          row.qualification
                        }
                      </td>

                      <td className="px-5 py-5">
                        <StatusBadge
                          status={
                            row.status
                          }
                        />
                      </td>

                      <td className="min-w-56 px-5 py-5">
                        <CredentialHistory
                          row={
                            row
                          }
                        />
                      </td>
                    </tr>
                  ),
                )}

                {visibleRows.length ===
                  0 && (
                  <tr>
                    <td
                      colSpan={
                        4
                      }
                      className="px-5 py-10 text-center text-gray-400"
                    >
                      No requirements match these filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-5 grid gap-4 md:hidden">
          {visibleRows.map(
            (
              row,
            ) => (
              <article
                key={
                  row.id
                }
                className="rounded-2xl border border-white/10 bg-black/10 p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-medium text-white">
                      {
                        row.employee
                      }
                    </p>

                    <p className="mt-2 text-sm leading-6 text-gray-400">
                      {
                        row.qualification
                      }
                    </p>
                  </div>

                  <StatusBadge
                    status={
                      row.status
                    }
                  />
                </div>

                <div className="mt-4 border-t border-white/10 pt-4">
                  <CredentialHistory
                    row={
                      row
                    }
                  />
                </div>
              </article>
            ),
          )}

          {visibleRows.length ===
            0 && (
            <div className="rounded-2xl border border-white/10 bg-black/10 p-6 text-center text-sm text-gray-400">
              No requirements match these filters.
            </div>
          )}
        </div>
      </section>
    </>
  );
}

function StatusBadge({
  status,
}: {
  status:
    Status;
}) {
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${statusBadgeColours[status]}`}
    >
      {
        status
      }
    </span>
  );
}

function CredentialHistory({
  row,
}: {
  row:
    Requirement;
}) {
  return (
    <details className="group">
      <summary className="inline-flex list-none items-center gap-2 text-sm font-medium text-green-300 transition hover:text-green-200">
        View history (
        {
          row.awards.length
        }
        )

        <ChevronIcon />

        <span className="sr-only">
          {" "}
          for{" "}
          {
            row.employee
          }
          ,{" "}
          {
            row.qualification
          }
        </span>
      </summary>

      {row.awards.length ===
      0 ? (
        <p className="mt-3 rounded-xl border border-white/10 bg-black/10 p-3 text-sm leading-6 text-gray-400">
          No credentials recorded as of the report date.
        </p>
      ) : (
        <ul className="mt-3 space-y-2">
          {row.awards.map(
            (
              award,
            ) => (
              <li
                key={
                  award.id
                }
                className="rounded-xl border border-white/10 bg-black/15 p-3 text-sm text-gray-300"
              >
                <p>
                  Issued{" "}
                  {
                    formatDate(
                      award.issuedOn,
                    )
                  }
                </p>

                <p className="mt-1 text-gray-500">
                  {award.expiresOn
                    ? `Expires ${formatDate(award.expiresOn)}`
                    : "No expiry date"}
                </p>
              </li>
            ),
          )}
        </ul>
      )}
    </details>
  );
}