export type ScreenId = 'overview' | 'workspace' | 'schema';

export interface HealthResponse {
  status: string;
  service: string;
  mode: 'live' | 'demo';
  model?: string;
  gemini_key_configured?: boolean;
  database_configured?: boolean;
  database_connected?: boolean;
  tenant_count?: number;
}

export interface PublicTenantRecord {
  slug: string;
  name: string;
  tagline: string | null;
  logo_url: string | null;
  logo_svg: string | null;
  theme_json: Record<string, string>;
}

export interface ColumnSchema {
  name: string;
  type: string;
  constraint: string;
}

export interface TableSchema {
  name: string;
  description: string;
  rls_enabled: boolean;
  columns: ColumnSchema[];
}

export interface SchemaResponse {
  tables: TableSchema[];
  readonly_role: string;
  rls_policy: string;
}

export interface AskClarificationResponse {
  status: 'needs_clarification';
  question: string;
  options: string[];
  original_question: string;
  tenant_slug: string;
  mode: 'live' | 'demo';
  model?: string;
  prompt_tokens?: number;
  candidates_tokens?: number;
  total_tokens?: number;
  cache_hit?: boolean;
}

export interface AskReadyResponse {
  status: 'ready';
  title: string;
  explanation: string;
  chart_type: 'kpi' | 'bar' | 'line' | 'table';
  sql_query: string;
  columns: string[];
  rows: (string | number | boolean | null)[][];
  row_count: number;
  execution_time_ms: number;
  tenant_id: string;
  tenant_slug: string;
  tenant_name: string;
  mode: 'live' | 'demo';
  model?: string;
  prompt_tokens?: number;
  candidates_tokens?: number;
  total_tokens?: number;
  cache_hit?: boolean;
}

export type AskResponse = AskClarificationResponse | AskReadyResponse;

export interface QueryHistoryEntry {
  id: string;
  prompt: string;
  clarification?: string;
  note: string;
  tenantSlug: string;
  timestamp: string;
}
