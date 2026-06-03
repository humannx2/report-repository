import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";

import ReportCard from "../components/ReportCard";
import SearchBar from "../components/SearchBar";
import TagFilter from "../components/TagFilter";
import { listReports } from "../api/reports";
import { listTags } from "../api/tags";

const PAGE_SIZE = 12;

export default function ReportsListPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const q = searchParams.get("q") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  const selectedTags = useMemo(
    () => searchParams.getAll("tag"),
    [searchParams],
  );

  const updateParams = (mut: (next: URLSearchParams) => void) => {
    const next = new URLSearchParams(searchParams);
    mut(next);
    setSearchParams(next, { replace: true });
  };

  const setQ = (value: string) =>
    updateParams((next) => {
      if (value) next.set("q", value);
      else next.delete("q");
      next.delete("page");
    });

  const toggleTag = (name: string) =>
    updateParams((next) => {
      const current = next.getAll("tag");
      next.delete("tag");
      if (current.includes(name)) {
        current.filter((t) => t !== name).forEach((t) => next.append("tag", t));
      } else {
        [...current, name].forEach((t) => next.append("tag", t));
      }
      next.delete("page");
    });

  const clearTags = () =>
    updateParams((next) => {
      next.delete("tag");
      next.delete("page");
    });

  const setPage = (next: number) =>
    updateParams((sp) => {
      if (next <= 1) sp.delete("page");
      else sp.set("page", String(next));
    });

  const reportsQuery = useQuery({
    queryKey: ["reports", { q, page, tags: selectedTags }],
    queryFn: () =>
      listReports({
        q: q || undefined,
        tag: selectedTags.length ? selectedTags : undefined,
        page,
        page_size: PAGE_SIZE,
      }),
    placeholderData: (previous) => previous,
  });

  const tagsQuery = useQuery({
    queryKey: ["tags"],
    queryFn: listTags,
  });

  const totalPages = reportsQuery.data
    ? Math.max(1, Math.ceil(reportsQuery.data.total / PAGE_SIZE))
    : 1;

  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr]">
      <div className="space-y-4">
        <TagFilter
          tags={tagsQuery.data ?? []}
          selected={selectedTags}
          onToggle={toggleTag}
          onClear={clearTags}
          isLoading={tagsQuery.isLoading}
        />
      </div>

      <section className="space-y-5">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
              Reports
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {reportsQuery.data
                ? `${reportsQuery.data.total} report${reportsQuery.data.total === 1 ? "" : "s"}`
                : "Loading reports..."}
            </p>
          </div>
          <Link to="/upload" className="btn-primary self-start sm:self-auto">
            <PlusIcon />
            Upload report
          </Link>
        </header>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="flex-1">
            <SearchBar value={q} onChange={setQ} />
          </div>
          {selectedTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {selectedTags.map((t) => (
                <button
                  key={t}
                  onClick={() => toggleTag(t)}
                  className="chip hover:bg-brand-100 dark:hover:bg-brand-900/60"
                  title="Remove filter"
                >
                  #{t} <span aria-hidden="true">×</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {reportsQuery.isLoading ? (
          <SkeletonGrid />
        ) : reportsQuery.isError ? (
          <ErrorBanner
            message="Couldn't load reports."
            onRetry={() => reportsQuery.refetch()}
          />
        ) : reportsQuery.data && reportsQuery.data.items.length === 0 ? (
          <EmptyState q={q} hasFilters={selectedTags.length > 0} />
        ) : (
          <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {reportsQuery.data?.items.map((report) => (
                <ReportCard key={report.id} report={report} />
              ))}
            </div>
            {totalPages > 1 && (
              <Pagination
                page={page}
                totalPages={totalPages}
                onChange={setPage}
              />
            )}
          </>
        )}
      </section>
    </div>
  );
}

function SkeletonGrid() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="card h-44 animate-pulse" />
      ))}
    </div>
  );
}

function EmptyState({ q, hasFilters }: { q: string; hasFilters: boolean }) {
  const filtered = q || hasFilters;
  return (
    <div className="card flex flex-col items-center justify-center gap-3 p-10 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand-600 dark:bg-brand-900/30 dark:text-brand-300">
        <DocIcon />
      </div>
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
        {filtered ? "No matching reports" : "No reports yet"}
      </h3>
      <p className="max-w-sm text-sm text-slate-500 dark:text-slate-400">
        {filtered
          ? "Try clearing filters or adjusting your search."
          : "Get started by uploading your first report."}
      </p>
      {!filtered && (
        <Link to="/upload" className="btn-primary mt-1">
          Upload report
        </Link>
      )}
    </div>
  );
}

function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="card flex items-center justify-between gap-3 border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
      <span>{message}</span>
      <button className="btn-secondary" onClick={onRetry}>
        Retry
      </button>
    </div>
  );
}

function Pagination({
  page,
  totalPages,
  onChange,
}: {
  page: number;
  totalPages: number;
  onChange: (next: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <button
        className="btn-secondary"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
      >
        Previous
      </button>
      <span className="text-sm text-slate-500 dark:text-slate-400">
        Page {page} of {totalPages}
      </span>
      <button
        className="btn-secondary"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
      >
        Next
      </button>
    </div>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function DocIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6">
      <path
        d="M7 3h7l5 5v13a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zm7 0v5h5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}
