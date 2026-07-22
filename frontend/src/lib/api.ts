import type { AnalysisJob, DigitalTwin, Issue, IssueReviewPayload, KnowledgeBase, Project, ProjectDetail, SimulationResult } from "../types";

const API_BASE = (import.meta.env.VITE_API_BASE || "").replace(/\/$/, "");

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, options);
  if (!response.ok) {
    let message = `请求失败 (${response.status})`;
    try {
      const payload = await response.json();
      message = payload.detail || payload.message || message;
    } catch {
      // Keep the HTTP status fallback.
    }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  listProjects: () => request<{ items: Project[] }>("/api/projects"),
  getProject: (id: number) => request<ProjectDetail>(`/api/projects/${id}`),
  getDemo: () => request<ProjectDetail>("/api/demo"),
  createProject: (payload: { name: string; location: string; latitude?: number; longitude?: number }) =>
    request<ProjectDetail>("/api/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  updateProject: (id: number, payload: Partial<Pick<Project, "name" | "location" | "latitude" | "longitude">>) =>
    request<ProjectDetail>(`/api/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  deleteProject: (id: number) => request<void>(`/api/projects/${id}`, { method: "DELETE" }),
  uploadFiles: (id: number, files: File[]) => {
    const form = new FormData();
    files.forEach((file) => form.append("files", file));
    return request<{ project: ProjectDetail }>(`/api/projects/${id}/uploads`, { method: "POST", body: form });
  },
  deleteFile: (projectId: number, fileId: number) =>
    request<void>(`/api/projects/${projectId}/uploads/${fileId}`, { method: "DELETE" }),
  analyze: (id: number) => request<{ message: string; job: AnalysisJob }>(`/api/projects/${id}/analyze`, { method: "POST" }),
  getJob: (id: number) => request<AnalysisJob>(`/api/jobs/${id}`),
  listJobs: (projectId: number) => request<{ items: AnalysisJob[] }>(`/api/projects/${projectId}/jobs`),
  getTwin: (projectId: number) => request<DigitalTwin>(`/api/projects/${projectId}/twin`),
  getKnowledge: (query = "", category = "") => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (category) params.set("category", category);
    return request<KnowledgeBase>(`/api/knowledge${params.size ? `?${params}` : ""}`);
  },
  simulate: (projectId: number, budget: number, objective: string) =>
    request<{ items: SimulationResult[]; recommended: string | null; assumption: string }>(`/api/projects/${projectId}/simulations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ budget, objective }),
    }),
  reviewIssue: (projectId: number, issueId: string, payload: IssueReviewPayload) =>
    request<{ items: Issue[] }>(`/api/projects/${projectId}/issues/${encodeURIComponent(issueId)}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }),
  reportUrl: (id: number, format: "pdf" | "md") => `${API_BASE}/api/projects/${id}/report.${format}`,
  exportUrl: (id: number) => `${API_BASE}/api/projects/${id}/export.json`,
  assetUrl: (path: string) => `${API_BASE}${path}`,
};
