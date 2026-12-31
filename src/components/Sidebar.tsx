import { Check, Lock, X } from 'lucide-react';
import type { CurriculumIndex, LessonProgress } from '../content/schema';
import { getLessonStatus } from '../lib/lessonUtils';

interface SidebarProps {
  curriculum: CurriculumIndex;
  activeLessonId: string;
  progressMap: Record<string, LessonProgress>;
  open: boolean;
  onSelectLesson: (lessonId: string) => void;
  onCloseMobile: () => void;
}

function StatusLabel({ status, available }: { status: 'belum' | 'proses' | 'selesai'; available: boolean }) {
  if (!available) {
    return (
      <span className="inline-flex items-center gap-1 text-xs text-slate-500 dark:text-slate-400">
        <Lock className="h-3 w-3" aria-hidden="true" />
        Tahap berikutnya
      </span>
    );
  }
  if (status === 'selesai') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
        Selesai
      </span>
    );
  }
  if (status === 'proses') {
    return <span className="text-xs font-medium text-[#1e3a8a] dark:text-[#60a5fa]">Dikerjakan</span>;
  }
  return <span className="text-xs text-slate-500 dark:text-slate-400">Belum mulai</span>;
}

export function Sidebar({
  curriculum,
  activeLessonId,
  progressMap,
  open,
  onSelectLesson,
  onCloseMobile,
}: SidebarProps) {
  if (!open) return null;

  const content = (
    <nav aria-label="Daftar pelajaran" className="flex h-full flex-col bg-white dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 lg:hidden dark:border-slate-800">
        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">Daftar Pelajaran</span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup daftar pelajaran"
          className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        <p className="mb-4 px-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          Fokus awal: PySpark 2 dan CNN 3 selesai penuh sebelum pelajaran lain dibuka.
        </p>

        {curriculum.tracks.map((track) => {
          const items = curriculum.lessons
            .filter((l) => l.track === track.id)
            .sort((a, b) => a.order - b.order);

          return (
            <section key={track.id} className="mb-6 last:mb-0">
              <div className="mb-2 px-2">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  {track.title}
                </h2>
              </div>
              <ul className="space-y-1">
                {items.map((item) => {
                  const status = getLessonStatus(progressMap[item.id]);
                  const isActive = item.id === activeLessonId;
                  const completedCount = progressMap[item.id]?.completedStages.length ?? 0;

                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        disabled={!item.available}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => {
                          if (item.available) {
                            onSelectLesson(item.id);
                            onCloseMobile();
                          }
                        }}
                        className={[
                          'w-full rounded-md border px-2.5 py-2 text-left transition-colors',
                          isActive
                            ? 'border-[#1e3a8a] bg-blue-50 text-slate-900 dark:border-[#3b82f6] dark:bg-blue-950/50 dark:text-slate-100'
                            : item.available
                              ? 'border-transparent text-slate-800 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                              : 'cursor-not-allowed border-transparent text-slate-400 dark:text-slate-500',
                        ].join(' ')}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="text-sm font-medium leading-snug">
                            {item.order}. {item.title}
                          </span>
                          {item.available && (
                            <span className="shrink-0 tabular-nums text-xs text-slate-500 dark:text-slate-400">
                              {completedCount}/6
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex items-center justify-between gap-2">
                          <StatusLabel status={status} available={item.available} />
                          <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                            {item.durationMinutes} mnt
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </nav>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 lg:block dark:border-slate-800">
        {content}
      </aside>

      {/* Mobile drawer */}
      <div className="fixed inset-0 z-40 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Daftar pelajaran">
        <button
          type="button"
          aria-label="Tutup latar daftar pelajaran"
          onClick={onCloseMobile}
          className="fixed inset-0 bg-slate-950/50"
        />
        <aside className="relative z-10 w-72 max-w-[85vw] border-r border-slate-200 dark:border-slate-800">
          {content}
        </aside>
      </div>
    </>
  );
}
