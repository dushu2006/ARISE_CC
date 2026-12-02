import { handleAPIResponse } from '../../lib/errorHandling';

const base = 'http://127.0.0.1:8000/api/v1';

export interface Task {
  task_id: string;
  kind: string;
  status: string;
  created_at: string;
  metadata: { approval_id?: string };
  error?: string;
  result?: { output?: unknown };
}

export async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(base + path, options);
  const data = await handleAPIResponse<T>(response);
  if (data === undefined) throw new Error('ARISE returned an empty response');
  return data;
}

export function post<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
}
