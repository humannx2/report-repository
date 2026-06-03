import { apiClient } from "./client";
import type { TagWithCount } from "./types";

export async function listTags(): Promise<TagWithCount[]> {
  const { data } = await apiClient.get<TagWithCount[]>("/tags");
  return data;
}
