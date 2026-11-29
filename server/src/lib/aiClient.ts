import { env } from '../config/env.js';
import { HttpError } from './emailPolicy.js';

export class AiUnavailableError extends HttpError {
  constructor(message = 'The AI service is currently unavailable. Please try again in a few minutes.') {
    super(503, message);
  }
}

interface AiRequestOptions {
  method?: 'GET' | 'POST';
  json?: unknown;
  form?: FormData;
  timeoutMs?: number;
}

/** Calls the internal FastAPI service. Only the API server holds the shared key; browsers never talk to it. */
export async function aiRequest<T>(path: string, opts: AiRequestOptions = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? env.AI_TIMEOUT_MS);
  const headers: Record<string, string> = { 'X-Internal-Key': env.AI_SERVICE_KEY };
  let body: string | FormData | undefined;
  if (opts.form) {
    body = opts.form;
  } else if (opts.json !== undefined) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(opts.json);
  }

  let res: Response;
  try {
    res = await fetch(`${env.AI_SERVICE_URL.replace(/\/$/, '')}${path}`, {
      method: opts.method ?? (body ? 'POST' : 'GET'),
      headers,
      body,
      signal: controller.signal,
    });
  } catch {
    throw new AiUnavailableError();
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    let detail = '';
    try {
      const data = (await res.json()) as { detail?: unknown };
      detail = typeof data.detail === 'string' ? data.detail : '';
    } catch {
      /* ignore */
    }
    if (res.status === 422 || res.status === 400) throw new HttpError(400, detail || 'The AI service rejected the input.');
    throw new AiUnavailableError(detail || undefined);
  }
  return (await res.json()) as T;
}
