import type { TagWithCount } from "../api/types";

interface TagFilterProps {
  tags: TagWithCount[];
  selected: string[];
  onToggle: (name: string) => void;
  onClear: () => void;
  isLoading?: boolean;
}

export default function TagFilter({
  tags,
  selected,
  onToggle,
  onClear,
  isLoading = false,
}: TagFilterProps) {
  return (
    <aside className="card p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Tags
        </h2>
        {selected.length > 0 && (
          <button
            type="button"
            className="text-xs font-medium text-brand-600 hover:underline dark:text-brand-300"
            onClick={onClear}
          >
            Clear
          </button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="h-7 animate-pulse rounded-md bg-slate-100 dark:bg-slate-800"
            />
          ))}
        </div>
      ) : tags.length === 0 ? (
        <p className="text-xs text-slate-500 dark:text-slate-400">
          No tags yet. Add tags when uploading a report.
        </p>
      ) : (
        <ul className="flex flex-col gap-1">
          {tags.map((tag) => {
            const isSelected = selected.includes(tag.name);
            return (
              <li key={tag.id}>
                <button
                  type="button"
                  onClick={() => onToggle(tag.name)}
                  className={[
                    "flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-sm transition-colors",
                    isSelected
                      ? "bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200"
                      : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800",
                  ].join(" ")}
                >
                  <span className="truncate">{tag.name}</span>
                  <span className="ml-2 inline-flex min-w-[1.75rem] justify-center rounded-full bg-slate-100 px-2 text-xs font-medium text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                    {tag.report_count}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </aside>
  );
}
