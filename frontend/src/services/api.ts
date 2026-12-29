import type {
  AskResponse,
  HealthResponse,
  PublicTenantRecord,
  SchemaResponse,
} from '../types/api';

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const payload = (await response.json()) as { detail?: string };
      if (payload.detail) detail = payload.detail;
    } catch {
      // ignore non-JSON error body
    }
    throw new Error(detail);
  }

  return (await response.json()) as T;
}

export function fetchHealth(): Promise<HealthResponse> {
  return requestJson<HealthResponse>('/api/health');
}

export function fetchTenant(slug: string): Promise<PublicTenantRecord> {
  return requestJson<PublicTenantRecord>(`/api/tenant?slug=${encodeURIComponent(slug)}`);
}

export function fetchSchema(): Promise<SchemaResponse> {
  return requestJson<SchemaResponse>('/api/schema');
}

export function askLedger(params: {
  question: string;
  tenant_slug: string;
  clarification?: string;
}): Promise<AskResponse> {
  return requestJson<AskResponse>('/api/ask', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}
