import { Link } from "react-router-dom";

import type { Report } from "../api/types";
import { buildDownloadUrl } from "../api/client";
import {
  fileExtensionLabel,
  formatBytes,
  formatDate,
} from "../lib/format";

interface ReportCardProps {
  report: Report;
}

export default function ReportCard({ report }: ReportCardProps) {
  const ext = fileExtensionLabel(report.original_filename);

  return (
    <article className="card flex flex-col gap-3 p-4 transition-shadow hover:shadow-lg">
      <div className="flex items-start gap-3">
        <FileBadge ext={ext} />
        <div className="min-w-0 flex-1">
          <Link
            to={`/reports/${report.id}`}
            className="block truncate text-base font-semibold text-slate-900 hover:text-brand-700 dark:text-slate-100 dark:hover:text-brand-300"
            title={report.title}
          >
            {report.title}
          </Link>
          <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
            by {report.author} - {formatDate(report.created_at)}
          </p>
        </div>
      </div>

      {report.description && (
        <p className="line-clamp-2 text-sm text-slate-600 dark:text-slate-300">
          {report.description}
        </p>
      )}

      {report.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {report.tags.map((tag) => (
            <span key={tag.id} className="chip">
              #{tag.name}
            </span>
          ))}
        </div>
      )}

      <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <span>{formatBytes(report.size_bytes)}</span>
        <a
          href={buildDownloadUrl(report.id)}
          className="inline-flex items-center gap-1 font-medium text-brand-600 hover:text-brand-700 hover:underline dark:text-brand-300 dark:hover:text-brand-200"
        >
          Download
          <DownloadIcon />
        </a>
      </div>
    </article>
  );
}

function FileBadge({ ext }: { ext: string }) {
  return (
    <div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-lg bg-brand-50 text-brand-700 ring-1 ring-brand-200 dark:bg-brand-900/30 dark:text-brand-200 dark:ring-brand-800">
      <span className="text-[10px] font-semibold leading-none">{ext}</span>
    </div>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5">
      <path
        d="M12 4v10m0 0l-4-4m4 4l4-4M5 20h14"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
