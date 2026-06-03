export interface Tag {
  id: number;
  name: string;
}

export interface TagWithCount extends Tag {
  report_count: number;
}

export interface Report {
  id: string;
  title: string;
  description: string | null;
  author: string;
  original_filename: string;
  mime_type: string;
  size_bytes: number;
  created_at: string;
  updated_at: string;
  tags: Tag[];
}

export interface ReportListResponse {
  items: Report[];
  total: number;
  page: number;
  page_size: number;
}

export interface ReportListParams {
  q?: string;
  tag?: string[];
  page?: number;
  page_size?: number;
  sort?: string;
}

export interface UploadReportPayload {
  file: File;
  title: string;
  author: string;
  description?: string;
  tags?: string;
}
