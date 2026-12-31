import { Check } from 'lucide-react';
import type { StageNumber } from '../content/schema';
import { calculateTimeBreakdown, STAGE_META } from '../lib/lessonUtils';

interface StageBarProps {
  currentStage: StageNumber;
  completedStages: StageNumber[];
  onSelectStage: (stage: StageNumber) => void;
}

export function StageBar({ currentStage, completedStages, onSelectStage }: StageBarProps) {
  const split = calculateTimeBreakdown();

  return (
    <div className="shrink-0 border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
          Porsi belajar: Teori {split.theoryPercent}% ({split.theoryMinutes} mnt) · Contoh {split.examplePercent}% ({split.exampleMinutes} mnt) · Latihan {split.practicePercent}% ({split.practiceMinutes} mnt)
        </span>
        <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
          Selesai {completedStages.length}/6 tahap
        </span>
      </div>

      <nav aria-label="Tahap pelajaran" className="flex gap-1.5 overflow-x-auto pb-0.5">
        {STAGE_META.map((item) => {
          const isActive = item.stage === currentStage;
          const isDone = completedStages.includes(item.stage);

          return (
            <button
              key={item.stage}
              type="button"
              onClick={() => onSelectStage(item.stage)}
              aria-current={isActive ? 'step' : undefined}
              title={`${item.title} (${item.minutes} menit)`}
              className={[
                'inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm font-medium transition-colors',
                isActive
                  ? 'border-[#1e3a8a] bg-[#1e3a8a] text-white dark:border-[#2563eb] dark:bg-[#2563eb] dark:text-white'
                  : isDone
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-900 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-950/70'
                    : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800',
              ].join(' ')}
            >
              {isDone && (
                <Check
                  className={`h-3.5 w-3.5 ${isActive ? 'text-white' : 'text-emerald-700 dark:text-emerald-400'}`}
                  aria-hidden="true"
                />
              )}
              <span>
                {item.stage}. {item.shortLabel}
              </span>
              <span
                className={[
                  'tabular-nums text-xs',
                  isActive
                    ? 'text-blue-100'
                    : isDone
                      ? 'text-emerald-800 dark:text-emerald-300'
                      : 'text-slate-500 dark:text-slate-400',
                ].join(' ')}
              >
                {item.minutes}m
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
