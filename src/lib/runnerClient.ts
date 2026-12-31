import type { ExecutionResponse } from '../content/schema';
import { translatePythonError } from './errorTranslator';
import { runPreviewEvaluation } from './previewEvaluator';

export interface BackendHealth {
  connected: boolean;
  mode: 'fastapi' | 'preview';
  detail: string;
}

const HEALTH_TIMEOUT_MS = 1500;
const EXEC_TIMEOUT_MS = 25000;

export async function checkBackendHealth(): Promise<BackendHealth> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), HEALTH_TIMEOUT_MS);
  try {
    const res = await fetch('/api/health', { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) {
      return {
        connected: false,
        mode: 'preview',
        detail: 'Mode pratinjau aktif (backend FastAPI lokal belum berjalan di 127.0.0.1:8000).',
      };
    }
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        connected: false,
        mode: 'preview',
        detail: 'Mode pratinjau aktif (backend FastAPI lokal belum terhubung).',
      };
    }
    const data = (await res.json()) as { status?: string; engine?: string };
    if (data.status === 'ok') {
      return {
        connected: true,
        mode: 'fastapi',
        detail: `Terhubung ke FastAPI lokal (${data.engine || 'Python/PySpark/PyTorch CPU'}).`,
      };
    }
    return {
      connected: false,
      mode: 'preview',
      detail: 'Mode pratinjau aktif.',
    };
  } catch {
    window.clearTimeout(timer);
    return {
      connected: false,
      mode: 'preview',
      detail: 'Mode pratinjau aktif (backend FastAPI lokal belum berjalan di 127.0.0.1:8000).',
    };
  }
}

export async function executeCode(params: {
  lessonId: string;
  previewKey: string;
  code: string;
  runTests: boolean;
  preferFastApi: boolean;
}): Promise<ExecutionResponse> {
  const { lessonId, previewKey, code, runTests, preferFastApi } = params;

  if (preferFastApi) {
    const endpoint = runTests ? '/api/test' : '/api/execute';
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), EXEC_TIMEOUT_MS);
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lesson_id: lessonId,
          exercise_id: previewKey,
          code,
        }),
        signal: controller.signal,
      });
      window.clearTimeout(timer);
      if (res.ok) {
        const data = (await res.json()) as ExecutionResponse;
        return {
          ...data,
          mode: 'fastapi',
          error: data.stderr && !data.error ? translatePythonError(data.stderr) : data.error,
        };
      }
    } catch {
      window.clearTimeout(timer);
      // Jatuh kembali ke evaluator pratinjau secara eksplisit
    }
  }

  return runPreviewEvaluation(lessonId, previewKey, code, runTests);
}
