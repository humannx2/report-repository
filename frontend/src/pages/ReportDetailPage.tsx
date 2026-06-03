import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";

import { buildDownloadUrl } from "../api/client";
import { deleteReport, getReport } from "../api/reports";
import {
  fileExtensionLabel,
  formatBytes,
  formatDate,
} from "../lib/format";

export default function ReportDetailPage() {
  const { id = "" } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [confirming, setConfirming] = useState(false);

  const reportQuery = useQuery({
    queryKey: ["report", id],
    queryFn: () => getReport(id),
    enabled: !!id,
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteReport(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      await queryClient.invalidateQueries({ queryKey: ["tags"] });
      queryClient.removeQueries({ queryKey: ["report", id] });
      navigate("/");
    },
  });

  if (reportQuery.isLoading) {
    return <div className="card h-64 animate-pulse" />;
  }

  if (reportQuery.isError || !reportQuery.data) {
    return (
      <div className="card flex flex-col items-center gap-3 p-10 text-center">
        <h2 className="text-lg font-semibold">Report not found</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">
          It may have been deleted or the link is invalid.
        </p>
        <Link to="/" className="btn-primary">
          Back to reports
        </Link>
      </div>
    );
  }

  const report = reportQuery.data;
  const ext = fileExtensionLabel(report.original_filename);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/"
          className="text-sm text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
        >
          &larr; Back to reports
        </Link>
      </div>

      <article className="card p-6">
        <div className="flex items-start gap-4">
          <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-900/30 dark:text-brand-200 dark:ring-brand-800">
            <span className="text-xs font-semibold">{ext}</span>
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
              {report.title}
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              by <span className="font-medium">{report.author}</span> -{" "}
              uploaded {formatDate(report.created_at)}
            </p>
          </div>
        </div>

        {report.description && (
          <p className="mt-5 whitespace-pre-wrap text-sm leading-6 text-slate-700 dark:text-slate-200">
            {report.description}
          </p>
        )}

        {report.tags.length > 0 && (
          <div className="mt-5 flex flex-wrap gap-1.5">
            {report.tags.map((tag) => (
              <Link
                key={tag.id}
                to={`/?tag=${encodeURIComponent(tag.name)}`}
                className="chip hover:bg-brand-100 dark:hover:bg-brand-900/60"
              >
                #{tag.name}
              </Link>
            ))}
          </div>
        )}

        <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 text-sm dark:border-slate-800">
          <Meta label="Filename" value={report.original_filename} />
          <Meta label="Type" value={report.mime_type} />
          <Meta label="Size" value={formatBytes(report.size_bytes)} />
          <Meta label="Last updated" value={formatDate(report.updated_at)} />
        </dl>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
          <a href={buildDownloadUrl(report.id)} className="btn-primary">
            Download
          </a>
          {!confirming ? (
            <button
              type="button"
              className="btn-secondary text-rose-600 ring-rose-200 hover:bg-rose-50 dark:text-rose-300 dark:ring-rose-900/60 dark:hover:bg-rose-950/40"
              onClick={() => setConfirming(true)}
            >
              Delete
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <span className="text-sm text-slate-500 dark:text-slate-400">
                Delete this report?
              </span>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setConfirming(false)}
                disabled={deleteMutation.isPending}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => deleteMutation.mutate()}
                disabled={deleteMutation.isPending}
              >
                {deleteMutation.isPending ? "Deleting..." : "Confirm delete"}
              </button>
            </div>
          )}
        </div>

        {deleteMutation.isError && (
          <p className="mt-3 text-sm text-rose-600 dark:text-rose-300">
            Could not delete report. Please try again.
          </p>
        )}
      </article>
    </div>
  );
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </dt>
      <dd className="mt-1 break-words text-slate-800 dark:text-slate-100">
        {value}
      </dd>
    </div>
  );
}
