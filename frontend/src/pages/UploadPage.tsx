import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDropzone } from "react-dropzone";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import axios from "axios";

import { uploadReport } from "../api/reports";
import { formatBytes } from "../lib/format";

interface FormState {
  title: string;
  author: string;
  description: string;
  tags: string;
}

const INITIAL: FormState = {
  title: "",
  author: "",
  description: "",
  tags: "",
};

const ACCEPTED = {
  "application/pdf": [".pdf"],
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
    ".docx",
  ],
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [
    ".xlsx",
  ],
  "text/csv": [".csv"],
  "text/markdown": [".md"],
};

export default function UploadPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState<FormState>(INITIAL);
  const [progress, setProgress] = useState(0);

  const mutation = useMutation({
    mutationFn: async () => {
      if (!file) throw new Error("Please choose a file to upload.");
      return uploadReport(
        {
          file,
          title: form.title.trim(),
          author: form.author.trim(),
          description: form.description.trim() || undefined,
          tags: form.tags.trim() || undefined,
        },
        setProgress,
      );
    },
    onSuccess: async (report) => {
      await queryClient.invalidateQueries({ queryKey: ["reports"] });
      await queryClient.invalidateQueries({ queryKey: ["tags"] });
      navigate(`/reports/${report.id}`);
    },
  });

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: ACCEPTED,
    multiple: false,
    onDrop: (accepted) => {
      if (accepted[0]) {
        setFile(accepted[0]);
        setForm((prev) =>
          prev.title ? prev : { ...prev, title: stripExt(accepted[0].name) },
        );
      }
    },
  });

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setProgress(0);
    mutation.mutate();
  };

  const errorMessage = mutation.isError ? extractError(mutation.error) : null;

  return (
    <div className="mx-auto max-w-2xl">
      <header className="mb-6">
        <h1 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">
          Upload a report
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Supported file types: PDF, DOCX, XLSX, CSV, MD.
        </p>
      </header>

      <form onSubmit={onSubmit} className="space-y-5">
        <div
          {...getRootProps()}
          className={[
            "card flex cursor-pointer flex-col items-center justify-center gap-2 border-2 border-dashed p-8 text-center transition-colors",
            isDragActive
              ? "border-brand-500 bg-brand-50/60 dark:bg-brand-900/20"
              : "border-slate-200 hover:border-brand-400 dark:border-slate-700 dark:hover:border-brand-500",
          ].join(" ")}
        >
          <input {...getInputProps()} />
          <UploadIcon />
          {file ? (
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {file.name}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {formatBytes(file.size)} - click or drop to replace
              </p>
            </div>
          ) : (
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                {isDragActive ? "Drop the file here" : "Click or drag a file"}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                One file per upload, max 50 MB.
              </p>
            </div>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" required>
            <input
              required
              maxLength={255}
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="input"
              placeholder="e.g. Q2 Engineering Report"
            />
          </Field>
          <Field label="Author" required>
            <input
              required
              maxLength={120}
              value={form.author}
              onChange={(e) => setForm({ ...form, author: e.target.value })}
              className="input"
              placeholder="Your name"
            />
          </Field>
        </div>

        <Field label="Description">
          <textarea
            rows={3}
            maxLength={10000}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="input"
            placeholder="What is this report about?"
          />
        </Field>

        <Field label="Tags" hint="Comma separated, e.g. engineering, quarterly">
          <input
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
            className="input"
            placeholder="engineering, quarterly"
          />
        </Field>

        {mutation.isPending && (
          <div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className="h-full bg-brand-600 transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Uploading... {progress}%
            </p>
          </div>
        )}

        {errorMessage && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-200">
            {errorMessage}
          </div>
        )}

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            className="btn-secondary"
            onClick={() => navigate(-1)}
            disabled={mutation.isPending}
          >
            Cancel
          </button>
          <button
            type="submit"
            className="btn-primary"
            disabled={mutation.isPending || !file}
          >
            {mutation.isPending ? "Uploading..." : "Upload report"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Field({
  label,
  hint,
  required,
  children,
}: {
  label: string;
  hint?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 inline-flex items-center gap-1 text-sm font-medium text-slate-700 dark:text-slate-200">
        {label}
        {required && <span className="text-rose-500">*</span>}
      </span>
      {children}
      {hint && (
        <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">
          {hint}
        </span>
      )}
    </label>
  );
}

function UploadIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-8 w-8 text-brand-500">
      <path
        d="M12 16V4m0 0L7 9m5-5l5 5M5 20h14"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function stripExt(name: string): string {
  const idx = name.lastIndexOf(".");
  return idx > 0 ? name.slice(0, idx) : name;
}

function extractError(err: unknown): string {
  if (axios.isAxiosError(err)) {
    const detail = err.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail) && detail[0]?.msg) return detail[0].msg;
    return err.message;
  }
  if (err instanceof Error) return err.message;
  return "Upload failed.";
}
