import type { AxiosProgressEvent } from "axios";

import { apiClient } from "./client";
import type {
  Report,
  ReportListParams,
  ReportListResponse,
  UploadReportPayload,
} from "./types";

export async function listReports(
  params: ReportListParams = {},
): Promise<ReportListResponse> {
  const { data } = await apiClient.get<ReportListResponse>("/reports", {
    params,
    paramsSerializer: {
      indexes: null,
    },
  });
  return data;
}

export async function getReport(id: string): Promise<Report> {
  const { data } = await apiClient.get<Report>(`/reports/${id}`);
  return data;
}

export async function deleteReport(id: string): Promise<void> {
  await apiClient.delete(`/reports/${id}`);
}

export async function uploadReport(
  payload: UploadReportPayload,
  onProgress?: (percent: number) => void,
): Promise<Report> {
  const formData = new FormData();
  formData.append("file", payload.file);
  formData.append("title", payload.title);
  formData.append("author", payload.author);
  if (payload.description) formData.append("description", payload.description);
  if (payload.tags) formData.append("tags", payload.tags);

  const { data } = await apiClient.post<Report>("/reports", formData, {
    onUploadProgress: (event: AxiosProgressEvent) => {
      if (!onProgress || !event.total) return;
      onProgress(Math.round((event.loaded / event.total) * 100));
    },
  });
  return data;
}
