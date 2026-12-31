import { AlertCircle, CheckCircle2, XCircle } from 'lucide-react';
import type { ExecutionResponse } from '../content/schema';
import { TableView, TensorView } from './DataTableView';

interface OutputPanelProps {
  response: ExecutionResponse | null;
  running: boolean;
  emptyHint: string;
}

export function OutputPanel({ response, running, emptyHint }: OutputPanelProps) {
  if (running) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="rounded-md border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
      >
        Menjalankan kode dan memeriksa hasil...
      </div>
    );
  }

  if (!response) {
    return (
      <div className="rounded-md border border-dashed border-slate-300 bg-slate-50/70 p-4 text-sm text-slate-600 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-400">
        {emptyHint}
      </div>
    );
  }

  const passedCount = response.tests ? response.tests.filter((t) => t.passed).length : 0;
  const totalTests = response.tests ? response.tests.length : 0;

  return (
    <div className="space-y-4" aria-live="polite">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
        <span>
          Sumber eksekusi:{' '}
          <strong className="font-semibold text-slate-800 dark:text-slate-200">
            {response.mode === 'fastapi'
              ? 'FastAPI lokal (Python/PySpark/PyTorch)'
              : 'Mode pratinjau deterministik'}
          </strong>
        </span>
        <span className="tabular-nums">{response.durationMs} ms</span>
      </div>

      {response.mode === 'preview' && (
        <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          Catatan jujur: backend FastAPI lokal belum terhubung, sehingga pemeriksaan memakai evaluator
          pratinjau berbasis aturan. Untuk eksekusi PySpark dan PyTorch CPU sesungguhnya, jalankan
          server di folder <code className="font-mono text-xs">backend/</code> pada{' '}
          <code className="font-mono text-xs">127.0.0.1:8000</code>.
        </p>
      )}

      {response.error && (
        <section
          aria-label="Penjelasan kesalahan"
          className="rounded-md border border-red-300 bg-red-50 p-3.5 dark:border-red-900 dark:bg-red-950/40"
        >
          <div className="flex items-start gap-2">
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400"
              aria-hidden="true"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-2">
                <span className="text-sm font-semibold text-red-900 dark:text-red-200">
                  Gagal dijalankan
                  {response.error.lineNumber !== null ? ` (baris ${response.error.lineNumber})` : ''}
                </span>
              </div>
              <p className="text-sm text-red-900 dark:text-red-100">
                {response.error.simpleMessage}
              </p>
              <p className="text-sm text-red-800 dark:text-red-200/90">
                Saran: {response.error.suggestion}
              </p>
              <details className="pt-1">
                <summary className="cursor-pointer text-xs font-medium text-red-800 underline underline-offset-2 dark:text-red-300">
                  Lihat pesan error asli
                </summary>
                <pre className="mt-2 overflow-x-auto rounded border border-red-200 bg-white p-2 font-mono text-xs text-slate-800 dark:border-red-900/70 dark:bg-slate-950 dark:text-slate-200">
                  {response.error.rawError}
                </pre>
              </details>
            </div>
          </div>
        </section>
      )}

      {response.tests && response.tests.length > 0 && (
        <section aria-label="Hasil pemeriksaan otomatis" className="space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Hasil Tes Otomatis
            </h3>
            <span
              className={[
                'text-sm font-semibold tabular-nums',
                passedCount === totalTests
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-700 dark:text-red-400',
              ].join(' ')}
            >
              {passedCount}/{totalTests} Lolos
            </span>
          </div>
          <ul className="space-y-2">
            {response.tests.map((test) => (
              <li
                key={test.id}
                className={[
                  'rounded-md border p-3',
                  test.passed
                    ? 'border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/30'
                    : 'border-red-200 bg-red-50/70 dark:border-red-900 dark:bg-red-950/30',
                ].join(' ')}
              >
                <div className="flex items-start gap-2">
                  {test.passed ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {test.title}
                      </span>
                      <span
                        className={[
                          'text-xs font-semibold',
                          test.passed
                            ? 'text-emerald-800 dark:text-emerald-300'
                            : 'text-red-800 dark:text-red-300',
                        ].join(' ')}
                      >
                        {test.passed ? 'Lolos' : 'Gagal'}
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{test.message}</p>
                    {(test.expected || test.actual) && (
                      <div className="grid gap-1 pt-1 font-mono text-xs text-slate-600 sm:grid-cols-2 dark:text-slate-400">
                        {test.expected && (
                          <div>
                            <span className="font-semibold">Diharapkan:</span> {test.expected}
                          </div>
                        )}
                        {test.actual && (
                          <div>
                            <span className="font-semibold">Didapat:</span> {test.actual}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {response.stdout && (
        <section aria-label="Output konsol">
          <h3 className="mb-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            Output Konsol
          </h3>
          <pre className="overflow-x-auto rounded-md border border-slate-200 bg-slate-950 p-3 font-mono text-sm leading-relaxed text-slate-100 dark:border-slate-700">
            {response.stdout}
          </pre>
        </section>
      )}

      {response.table && <TableView data={response.table} />}

      {response.tensors && response.tensors.length > 0 && (
        <section aria-label="Perubahan bentuk tensor" className="space-y-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Urutan Shape Tensor
          </h3>
          <div className="grid gap-2 sm:grid-cols-2">
            {response.tensors.map((tensor, idx) => (
              <TensorView key={idx} data={tensor} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
