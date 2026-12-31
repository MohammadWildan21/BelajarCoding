import type { DataState, DataTableState, TensorState } from '../content/schema';

export function TableView({ data }: { data: DataTableState }) {
  return (
    <div className="overflow-hidden rounded-md border border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900">
      <div className="border-b border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
        {data.title}
      </div>
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left font-mono text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 dark:border-slate-700 dark:bg-slate-800/40">
              {data.columns.map((col) => (
                <th
                  key={col}
                  scope="col"
                  className="whitespace-nowrap px-3 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200"
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.rows.map((row, rIdx) => (
              <tr
                key={rIdx}
                className="border-b border-slate-100 last:border-b-0 dark:border-slate-800"
              >
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className={[
                      'whitespace-nowrap px-3 py-1.5 text-sm text-slate-800 dark:text-slate-200',
                      typeof cell === 'number' ? 'tabular-nums' : '',
                    ].join(' ')}
                  >
                    {cell === null ? 'null' : String(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {data.note && (
        <p className="border-t border-slate-200 px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-400">
          {data.note}
        </p>
      )}
    </div>
  );
}

export function TensorView({ data }: { data: TensorState }) {
  return (
    <div className="rounded-md border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-900">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">{data.title}</span>
        <span className="font-mono text-sm font-semibold tabular-nums text-[#1e3a8a] dark:text-[#60a5fa]">
          {data.shape}
        </span>
      </div>
      <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{data.dimsLabel}</p>
      {data.formula && (
        <p className="mt-1.5 font-mono text-xs text-slate-800 dark:text-slate-200">
          {data.formula}
        </p>
      )}
      {typeof data.paramsCount === 'number' && (
        <p className="mt-1 font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">
          Parameter layer: {data.paramsCount.toLocaleString('id-ID')}
        </p>
      )}
      {data.note && (
        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">{data.note}</p>
      )}
    </div>
  );
}

export function DataStateView({ state }: { state: DataState }) {
  if (state.kind === 'table') return <TableView data={state} />;
  return <TensorView data={state} />;
}
