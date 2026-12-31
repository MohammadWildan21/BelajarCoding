import type { DiagramNode } from '../content/schema';

interface FlowDiagramProps {
  title: string;
  type: 'pyspark-pipeline' | 'cnn-dimensions';
  nodes: DiagramNode[];
}

export function FlowDiagram({ title, type, nodes }: FlowDiagramProps) {
  const isCnn = type === 'cnn-dimensions';

  return (
    <figure className="rounded-md border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950/60">
      <figcaption className="mb-3 text-sm font-semibold text-slate-800 dark:text-slate-100">
        {title}
      </figcaption>

      <div
        className="flex flex-wrap items-center gap-x-1.5 gap-y-2.5"
        role="img"
        aria-label={`${title}: ${nodes.map((n) => `${n.label} (${n.detail})`).join(' ke ')}`}
      >
        {nodes.map((node, idx) => (
          <div key={node.id} className="flex items-center gap-1.5">
            <div
              className={[
                'flex min-w-[96px] flex-col rounded-md border px-2.5 py-2 text-center',
                idx === 0 || idx === nodes.length - 1
                  ? 'border-[#1e3a8a] bg-blue-50 dark:border-[#3b82f6] dark:bg-blue-950/50'
                  : 'border-slate-300 bg-white dark:border-slate-700 dark:bg-slate-900',
              ].join(' ')}
            >
              <span className="text-xs font-semibold text-slate-900 sm:text-sm dark:text-slate-100">
                {node.label}
              </span>
              <span
                className={[
                  'mt-0.5 text-[11px] text-slate-600 sm:text-xs dark:text-slate-300',
                  isCnn ? 'font-mono tabular-nums' : '',
                ].join(' ')}
              >
                {node.detail}
              </span>
            </div>

            {idx < nodes.length - 1 && (
              <svg
                width="18"
                height="14"
                viewBox="0 0 24 16"
                fill="none"
                aria-hidden="true"
                className="shrink-0 text-slate-500 dark:text-slate-400"
              >
                <line x1="2" y1="8" x2="18" y2="8" stroke="currentColor" strokeWidth="1.75" />
                <polyline
                  points="13,3 19,8 13,13"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            )}
          </div>
        ))}
      </div>

      {isCnn && (
        <p className="mt-3 font-mono text-xs text-slate-600 dark:text-slate-400">
          Rumus ukuran keluar: floor((N + 2P - K) / S) + 1
        </p>
      )}
    </figure>
  );
}
