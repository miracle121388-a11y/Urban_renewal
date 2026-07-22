export type ProjectStatus = "draft" | "ready" | "queued" | "analyzing" | "completed" | "failed";

export interface Project {
  id: number;
  name: string;
  location: string;
  latitude: number;
  longitude: number;
  status: ProjectStatus;
  progress: number;
  current_stage: string;
  overall_score: number | null;
  is_demo: number;
  created_at: string;
  analyzed_at: string | null;
  file_count?: number;
}

export interface UploadFileItem {
  id: number;
  project_id: number;
  file_name: string;
  file_type: string;
  file_size: number;
  storage_path: string;
  uploaded_at: string;
  url: string;
  kind: "image" | "pdf" | "text";
}

export interface Metric {
  key: string;
  name: string;
  score: number;
  change: string;
  tone: string;
}

export interface Issue {
  id: string;
  title: string;
  category: string;
  severity: "high" | "medium" | "low";
  score: number;
  lat: number;
  lng: number;
  description: string;
  evidence: string;
  recommendation: string;
  review: {
    status: "pending" | "confirmed" | "rejected";
    note: string;
    reviewer: string;
    updated_at: string | null;
  };
}

export interface IssueReviewPayload {
  status: Issue["review"]["status"];
  note: string;
  reviewer: string;
  latitude: number;
  longitude: number;
  severity: Issue["severity"];
}

export interface AnalysisJob {
  id: number;
  project_id: number;
  status: "queued" | "running" | "completed" | "failed";
  progress: number;
  current_stage: string;
  ai_mode: "demo" | "rules" | "rules-fallback" | "deepseek";
  error: string | null;
  created_at: string;
  started_at: string | null;
  completed_at: string | null;
}

export interface NeedItem {
  name: string;
  percentage: number;
  mentions: number;
  groups: string[];
  sentiment: string;
}

export interface Strategy {
  id: string;
  name: string;
  recommended: boolean;
  tagline: string;
  description: string;
  cost: string;
  duration: string;
  level: string;
  actions: string[];
  scores: Record<string, number>;
  total: number;
}

export interface Priority {
  phase: string;
  period: string;
  title: string;
  items: string[];
  budget: string;
}

export interface PipelineStage {
  key: string;
  name: string;
  status: "pending" | "running" | "completed";
  detail: string;
}

export interface Analysis {
  summary?: {
    overall_score: number;
    level: string;
    headline: string;
    narrative: string;
    confidence: number;
    evidence_count: number;
    ai_mode: string;
    is_preliminary?: boolean;
    fallback_reason?: string;
  };
  metrics?: Metric[];
  issues?: Issue[];
  needs?: {
    sample_size: number;
    interview_count: number;
    items: NeedItem[];
    conflicts: { title: string; description: string }[];
    quote: string;
  };
  strategies?: Strategy[];
  priorities?: Priority[];
  pipeline?: PipelineStage[];
  expert?: {
    provider: "deepseek";
    model: string;
    notes: string[];
    evidence_boundary: string;
  };
}

export interface ProjectDetail {
  project: Project;
  files: UploadFileItem[];
  analysis: Analysis;
  report_available: boolean;
  ai_mode: string;
  latest_job: AnalysisJob | null;
}

export interface TwinIssue {
  id: number;
  building_id: number;
  source_issue_id: string | null;
  type: string;
  description: string;
  severity: "high" | "medium" | "low";
  confidence: number;
  evidence: string;
  status: string;
}

export interface TwinBuilding {
  id: number;
  block_id: number;
  code: string;
  name: string;
  latitude: number;
  longitude: number;
  height: number;
  age: number;
  structure_type: string;
  condition_score: number;
  historical_level: string;
  risk_level: "高" | "中" | "低";
  photo_url: string;
  ai_description: string;
  issues: TwinIssue[];
}

export interface TwinPlan {
  id: number;
  block_id: number;
  code: string;
  name: string;
  objective: string;
  budget: number;
  duration: string;
  total_score: number;
  resident_score: number;
  economic_score: number;
  culture_score: number;
  feasibility_score: number;
  actions: string[];
  before_label: string;
  after_label: string;
}

export interface DigitalTwin {
  ready: boolean;
  block: {
    id: number;
    project_id: number;
    name: string;
    location: string;
    latitude: number;
    longitude: number;
    construction_year: number;
    area: number;
    population: number;
    historical_value: string;
    current_status: string;
  };
  buildings: TwinBuilding[];
  issues: (TwinIssue & { building_code: string })[];
  needs: { need: string; count: number; priority: number }[];
  plans: TwinPlan[];
  stats: { building_count: number; issue_count: number; interview_count: number; archive_completeness: number };
}

export interface Regulation {
  id: number;
  title: string;
  category: string;
  content: string;
  source: string;
  tags: string;
  created_at: string;
}

export interface KnowledgeBase {
  items: Regulation[];
  categories: { name: string; count: number }[];
  stats: { documents: number; categories: number; indexed: number; last_updated: string };
  retrieval_note: string;
}

export interface SimulationResult extends TwinPlan {
  feasible: boolean;
  fit_score: number;
  budget_gap: number;
}

export type ViewKey = "overview" | "evidence" | "twin" | "diagnosis" | "needs" | "strategies" | "knowledge" | "report";
