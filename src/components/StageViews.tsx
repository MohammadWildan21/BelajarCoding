import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Eye,
  Info,
  Lightbulb,
  XCircle,
} from 'lucide-react';
import type {
  CodeBlockExplanation,
  ExerciseSpec,
  LessonData,
  LessonProgress,
  ParsonsItem,
  StageNumber,
} from '../content/schema';
import { countWords } from '../lib/lessonUtils';
import { DataStateView } from './DataTableView';
import { FlowDiagram } from './FlowDiagram';

interface NextButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

function PrimaryButton({ label, onClick, disabled = false }: NextButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex items-center gap-2 rounded-md bg-[#1e3a8a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#172e6e] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8]"
    >
      <span>{label}</span>
      <ArrowRight className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

/* ==================== TAHAP 1: TEORI ==================== */
interface TheoryStageProps {
  lesson: LessonData;
  progress: LessonProgress;
  selectedOptionId: string;
  onChangeOption: (id: string) => void;
  onSubmitCheck: () => void;
  onNextStage: () => void;
}

export function TheoryStageView({
  lesson,
  progress,
  selectedOptionId,
  onChangeOption,
  onSubmitCheck,
  onNextStage,
}: TheoryStageProps) {
  const { theory } = lesson.stages;
  const actualWords = countWords(theory.summary);
  const completed = progress.completedStages.includes(1);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Tahap 1: Teori Inti
          </h2>
          <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
            {actualWords} kata (maks. 200) · {lesson.durationMinutes.theory} menit
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Sumber: {lesson.sourceReference}
        </p>
      </div>

      <p className="text-base leading-relaxed text-slate-800 dark:text-slate-200">
        {theory.summary}
      </p>

      <FlowDiagram
        title={theory.diagramTitle}
        type={theory.diagramType}
        nodes={theory.diagramNodes}
      />

      {theory.calloutNote && (
        <aside className="rounded-md border border-blue-200 bg-blue-50/70 p-3.5 text-sm leading-relaxed text-slate-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-slate-200">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1e3a8a] dark:text-[#60a5fa]" aria-hidden="true" />
            <div>
              <strong className="font-semibold text-slate-900 dark:text-slate-100">
                Koreksi materi sumber:
              </strong>{' '}
              {theory.calloutNote}
            </div>
          </div>
        </aside>
      )}

      <section className="space-y-3 rounded-md border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/60">
        <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
          Pertanyaan Cek Pemahaman
        </h3>
        <p className="text-base text-slate-800 dark:text-slate-200">{theory.check.question}</p>

        <fieldset className="space-y-2">
          <legend className="sr-only">{theory.check.question}</legend>
          {theory.check.options.map((opt) => {
            const active = selectedOptionId === opt.id;
            return (
              <label
                key={opt.id}
                className={[
                  'flex cursor-pointer items-start gap-3 rounded-md border px-3 py-2.5 text-sm transition-colors',
                  active
                    ? 'border-[#1e3a8a] bg-blue-50 text-slate-900 dark:border-[#3b82f6] dark:bg-blue-950/50 dark:text-slate-100'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800',
                ].join(' ')}
              >
                <input
                  type="radio"
                  name={`theory-check-${lesson.id}`}
                  value={opt.id}
                  checked={active}
                  onChange={() => onChangeOption(opt.id)}
                  className="mt-1 h-4 w-4 accent-[#1e3a8a] dark:accent-[#3b82f6]"
                />
                <span className="leading-relaxed">{opt.label}</span>
              </label>
            );
          })}
        </fieldset>

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="button"
            disabled={!selectedOptionId}
            onClick={onSubmitCheck}
            className="rounded-md bg-[#1e3a8a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#172e6e] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8]"
          >
            Periksa jawaban
          </button>
          {completed && (
            <PrimaryButton label="Lanjut ke Tahap 2: Prediksi" onClick={onNextStage} />
          )}
        </div>

        {progress.theoryAnswerId && (
          <div
            role="status"
            className={[
              'rounded-md border p-3 text-sm',
              progress.theoryCorrect
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100'
                : 'border-red-200 bg-red-50 text-red-950 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100',
            ].join(' ')}
          >
            <div className="flex items-start gap-2">
              {progress.theoryCorrect ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />
              )}
              <div>
                <p className="font-semibold">
                  {progress.theoryCorrect ? 'Benar.' : 'Belum tepat.'}
                </p>
                <p className="mt-0.5 leading-relaxed">{theory.check.explanation}</p>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

/* ==================== TAHAP 2: PREDIKSI ==================== */
interface PredictStageProps {
  lesson: LessonData;
  progress: LessonProgress;
  selectedOptionId: string;
  onChangeOption: (id: string) => void;
  onSubmitPredict: () => void;
  onNextStage: () => void;
}

export function PredictStageView({
  lesson,
  progress,
  selectedOptionId,
  onChangeOption,
  onSubmitPredict,
  onNextStage,
}: PredictStageProps) {
  const { predict } = lesson.stages;
  const isCorrect = progress.predictAnswerId === predict.correctOptionId;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Tahap 2: Prediksi Output
        </h2>
        <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
          {lesson.durationMinutes.predict} menit
        </span>
      </div>

      <p className="text-base leading-relaxed text-slate-800 dark:text-slate-200">
        {predict.prompt}
      </p>

      <p className="text-sm text-slate-600 dark:text-slate-400">
        Baca kode lengkap di panel editor kanan, lalu pilih dugaan output sebelum melanjutkan ke
        tahap eksekusi dan bedah kode.
      </p>

      <fieldset className="space-y-2.5">
        <legend className="text-sm font-semibold text-slate-900 dark:text-slate-100">
          Pilih tebakan output Anda:
        </legend>
        {predict.options.map((opt) => {
          const active = selectedOptionId === opt.id;
          return (
            <label
              key={opt.id}
              className={[
                'flex cursor-pointer items-start gap-3 rounded-md border p-3 transition-colors',
                active
                  ? 'border-[#1e3a8a] bg-blue-50 dark:border-[#3b82f6] dark:bg-blue-950/50'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:hover:bg-slate-800',
              ].join(' ')}
            >
              <input
                type="radio"
                name={`predict-${lesson.id}`}
                value={opt.id}
                checked={active}
                onChange={() => onChangeOption(opt.id)}
                className="mt-1 h-4 w-4 accent-[#1e3a8a] dark:accent-[#3b82f6]"
              />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {opt.label}
                </div>
                <div className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-300">
                  {opt.preview}
                </div>
              </div>
            </label>
          );
        })}
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={!selectedOptionId}
          onClick={onSubmitPredict}
          className="rounded-md bg-[#1e3a8a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#172e6e] disabled:cursor-not-allowed disabled:opacity-50 dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8]"
        >
          Kirim tebakan
        </button>
        {progress.predictSubmitted && (
          <PrimaryButton label="Lanjut ke Tahap 3: Jalankan & bedah" onClick={onNextStage} />
        )}
      </div>

      {progress.predictSubmitted && (
        <section
          role="status"
          className={[
            'space-y-3 rounded-md border p-4',
            isCorrect
              ? 'border-emerald-200 bg-emerald-50 dark:border-emerald-900 dark:bg-emerald-950/40'
              : 'border-red-200 bg-red-50 dark:border-red-900 dark:bg-red-950/40',
          ].join(' ')}
        >
          <div className="flex items-start gap-2">
            {isCorrect ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
            ) : (
              <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-700 dark:text-red-400" aria-hidden="true" />
            )}
            <div className="min-w-0 flex-1 space-y-2">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                {isCorrect
                  ? 'Tebakan benar.'
                  : 'Tebakan belum tepat — ini penting untuk dibedah di tahap berikutnya.'}
              </p>
              <p className="text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {predict.explanation}
              </p>
              <div>
                <div className="mb-1 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Output sebenarnya:
                </div>
                <pre className="overflow-x-auto rounded border border-slate-300 bg-slate-950 p-3 font-mono text-xs text-slate-100 dark:border-slate-700">
                  {predict.actualOutput}
                </pre>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

/* ==================== TAHAP 3: JALANKAN & BEDAH ==================== */
interface InvestigateStageProps {
  lesson: LessonData;
  progress: LessonProgress;
  activeBlockId: string | null;
  onSelectBlock: (block: CodeBlockExplanation) => void;
  onNextStage: () => void;
}

export function InvestigateStageView({
  lesson,
  progress,
  activeBlockId,
  onSelectBlock,
  onNextStage,
}: InvestigateStageProps) {
  const { investigate } = lesson.stages;
  const openedSet = new Set(progress.inspectedBlockIds);
  const allOpened = investigate.blocks.every((b) => openedSet.has(b.id));
  const activeBlock =
    investigate.blocks.find((b) => b.id === activeBlockId) ?? investigate.blocks[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Tahap 3: Jalankan &amp; Bedah Kode
        </h2>
        <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
          {openedSet.size}/{investigate.blocks.length} blok dibuka · {lesson.durationMinutes.investigate} menit
        </span>
      </div>

      <p className="text-base leading-relaxed text-slate-800 dark:text-slate-200">
        {investigate.prompt} Klik baris kode di editor kanan atau pilih salah satu blok di bawah.
      </p>

      <div className="flex flex-wrap gap-1.5" role="list" aria-label="Daftar blok kode">
        {investigate.blocks.map((block) => {
          const isSelected = activeBlock?.id === block.id;
          const isOpened = openedSet.has(block.id);
          return (
            <button
              key={block.id}
              type="button"
              onClick={() => onSelectBlock(block)}
              aria-pressed={isSelected}
              className={[
                'inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1.5 text-sm transition-colors',
                isSelected
                  ? 'border-[#1e3a8a] bg-[#1e3a8a] font-semibold text-white dark:border-[#2563eb] dark:bg-[#2563eb]'
                  : isOpened
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-950 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800',
              ].join(' ')}
            >
              <span className="font-mono text-xs tabular-nums">
                B{block.startLine}
                {block.endLine > block.startLine ? `–${block.endLine}` : ''}
              </span>
              <span>{block.label}</span>
            </button>
          );
        })}
      </div>

      {activeBlock && (
        <article className="space-y-4 rounded-md border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2 dark:border-slate-800">
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              {activeBlock.label}
            </h3>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              Baris {activeBlock.startLine}
              {activeBlock.endLine > activeBlock.startLine ? `–${activeBlock.endLine}` : ''}
            </span>
          </div>

          <dl className="space-y-3 text-base">
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                1. Apa yang dilakukan
              </dt>
              <dd className="mt-1 text-slate-800 dark:text-slate-200">{activeBlock.whatItDoes}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                2. Mengapa dibutuhkan algoritma
              </dt>
              <dd className="mt-1 text-slate-800 dark:text-slate-200">{activeBlock.whyNeeded}</dd>
            </div>
            <div>
              <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                3. Fungsi library atau sintaks
              </dt>
              <dd className="mt-1 font-mono text-sm leading-relaxed text-slate-900 dark:text-slate-100">
                {activeBlock.librarySyntax}
              </dd>
            </div>
          </dl>

          <div className="space-y-2 pt-1">
            <div className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              4. Keadaan data sebelum &amp; sesudah
            </div>
            <div className="grid gap-3">
              {activeBlock.dataBefore && (
                <div>
                  <div className="mb-1 text-xs font-medium text-slate-600 dark:text-slate-400">
                    Sebelum blok ini:
                  </div>
                  <DataStateView state={activeBlock.dataBefore} />
                </div>
              )}
              <div>
                <div className="mb-1 text-xs font-medium text-[#1e3a8a] dark:text-[#60a5fa]">
                  Sesudah blok ini:
                </div>
                <DataStateView state={activeBlock.dataAfter} />
              </div>
            </div>
          </div>
        </article>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {allOpened
            ? 'Semua blok sudah dibuka. Anda siap menyusun alur algoritma.'
            : `Buka ${investigate.blocks.length - openedSet.size} blok tersisa untuk menyelesaikan Tahap 3.`}
        </p>
        <PrimaryButton
          label="Lanjut ke Tahap 4: Alur algoritma"
          onClick={onNextStage}
          disabled={!allOpened}
        />
      </div>
    </div>
  );
}

/* ==================== TAHAP 4: ALUR ALGORITMA (PARSONS) ==================== */
interface OrderListProps {
  title: string;
  prompt: string;
  items: ParsonsItem[];
  showCode: boolean;
  attempts: number;
  solved: boolean;
  revealed: boolean;
  explanation: string;
  correctOrder: string[];
  onMove: (index: number, direction: -1 | 1) => void;
  onCheck: () => void;
}

function OrderListSection({
  title,
  prompt,
  items,
  showCode,
  attempts,
  solved,
  revealed,
  explanation,
  correctOrder,
  onMove,
  onCheck,
}: OrderListProps) {
  const locked = solved || revealed;
  const displayItems = revealed
    ? correctOrder.map((id) => items.find((i) => i.id === id)).filter((x): x is ParsonsItem => Boolean(x))
    : items;

  return (
    <section className="space-y-3 rounded-md border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/60">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">{title}</h3>
        <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
          Percobaan: {attempts}
        </span>
      </div>
      <p className="text-sm text-slate-700 dark:text-slate-300">{prompt}</p>

      <ol className="space-y-2">
        {displayItems.map((item, idx) => (
          <li
            key={item.id}
            className={[
              'flex items-center justify-between gap-3 rounded-md border px-3 py-2.5',
              solved
                ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30'
                : revealed
                  ? 'border-blue-300 bg-blue-50/70 dark:border-blue-800 dark:bg-blue-950/30'
                  : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900',
            ].join(' ')}
          >
            <div className="flex min-w-0 flex-1 items-start gap-2.5">
              <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold tabular-nums text-slate-500 dark:text-slate-400">
                {idx + 1}.
              </span>
              <div className="min-w-0 flex-1">
                {showCode && item.code ? (
                  <pre className="overflow-x-auto font-mono text-sm text-slate-900 dark:text-slate-100">
                    {item.code}
                  </pre>
                ) : (
                  <span className="text-sm text-slate-900 dark:text-slate-100">{item.text}</span>
                )}
              </div>
            </div>

            {!locked && (
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => onMove(idx, -1)}
                  aria-label={`Naikkan urutan baris ${idx + 1}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  disabled={idx === displayItems.length - 1}
                  onClick={() => onMove(idx, 1)}
                  aria-label={`Turunkan urutan baris ${idx + 1}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-slate-200 text-slate-700 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </li>
        ))}
      </ol>

      {!locked && (
        <button
          type="button"
          onClick={onCheck}
          className="rounded-md bg-[#1e3a8a] px-4 py-2 text-sm font-semibold text-white hover:bg-[#172e6e] dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8]"
        >
          Periksa urutan
        </button>
      )}

      {attempts > 0 && !solved && !revealed && (
        <div role="status" className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-900 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100">
          <strong>Belum tepat.</strong> Coba periksa ketergantungan antar langkah (percobaan {attempts}/2 sebelum urutan benar ditampilkan).
        </div>
      )}

      {(solved || revealed) && (
        <div
          role="status"
          className={[
            'rounded-md border p-3 text-sm',
            solved
              ? 'border-emerald-200 bg-emerald-50 text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100'
              : 'border-blue-200 bg-blue-50 text-slate-900 dark:border-blue-900 dark:bg-blue-950/40 dark:text-slate-100',
          ].join(' ')}
        >
          <p className="font-semibold">
            {solved
              ? 'Benar. Urutan sesuai alur algoritma.'
              : 'Urutan benar ditampilkan setelah 2 percobaan.'}
          </p>
          <p className="mt-1 leading-relaxed">{explanation}</p>
        </div>
      )}
    </section>
  );
}

interface AlgorithmStageProps {
  lesson: LessonData;
  progress: LessonProgress;
  stepItems: ParsonsItem[];
  codeItems: ParsonsItem[];
  onMoveStep: (index: number, direction: -1 | 1) => void;
  onCheckStep: () => void;
  onMoveCode: (index: number, direction: -1 | 1) => void;
  onCheckCode: () => void;
  onNextStage: () => void;
}

export function AlgorithmStageView({
  lesson,
  progress,
  stepItems,
  codeItems,
  onMoveStep,
  onCheckStep,
  onMoveCode,
  onCheckCode,
  onNextStage,
}: AlgorithmStageProps) {
  const { algorithm } = lesson.stages;
  const partADone = progress.stepOrderSolved || progress.stepOrderRevealed;
  const partBDone = progress.codeOrderSolved || progress.codeOrderRevealed;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Tahap 4: Alur Algoritma &amp; Parsons Problem
        </h2>
        <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
          {lesson.durationMinutes.algorithm} menit
        </span>
      </div>

      <p className="text-base leading-relaxed text-slate-800 dark:text-slate-200">
        {algorithm.problemSummary}
      </p>

      <OrderListSection
        title="Bagian A: Urutan Langkah Konsep"
        prompt={algorithm.stepOrderPrompt}
        items={stepItems}
        showCode={false}
        attempts={progress.stepOrderAttempts}
        solved={progress.stepOrderSolved}
        revealed={progress.stepOrderRevealed}
        explanation={algorithm.stepOrderExplanation}
        correctOrder={algorithm.correctStepOrder}
        onMove={onMoveStep}
        onCheck={onCheckStep}
      />

      <OrderListSection
        title="Bagian B: Susun Potongan Kode (Parsons)"
        prompt={algorithm.codeOrderPrompt}
        items={codeItems}
        showCode={true}
        attempts={progress.codeOrderAttempts}
        solved={progress.codeOrderSolved}
        revealed={progress.codeOrderRevealed}
        explanation={algorithm.codeOrderExplanation}
        correctOrder={algorithm.correctCodeOrder}
        onMove={onMoveCode}
        onCheck={onCheckCode}
      />

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {partADone && partBDone
            ? 'Alur dan potongan kode selesai. Lanjutkan menulis kode.'
            : 'Selesaikan Bagian A dan Bagian B untuk membuka kelulusan Tahap 4.'}
        </p>
        <PrimaryButton
          label="Lanjut ke Tahap 5: Lengkapi kode"
          onClick={onNextStage}
          disabled={!(partADone && partBDone)}
        />
      </div>
    </div>
  );
}

/* ==================== TAHAP 5 & 6: LATIHAN KODE ==================== */
interface ExerciseStageProps {
  stage: StageNumber;
  durationMinutes: number;
  exercise: ExerciseSpec;
  attempts: number;
  passed: boolean;
  hintLevel: number;
  usedSolution: boolean;
  onUnlockNextHint: () => void;
  onApplySolution: () => void;
  onNextStage?: () => void;
}

const HINT_LABELS = ['Arah berpikir', 'Fungsi / API', 'Potongan sintaks'];

export function ExerciseStageView({
  stage,
  durationMinutes,
  exercise,
  attempts,
  passed,
  hintLevel,
  usedSolution,
  onUnlockNextHint,
  onApplySolution,
  onNextStage,
}: ExerciseStageProps) {
  const canShowSolution = attempts >= 3;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
          Tahap {stage}: {exercise.title}
        </h2>
        <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
          {durationMinutes} menit · Percobaan: {attempts}
        </span>
      </div>

      <p className="text-base leading-relaxed text-slate-800 dark:text-slate-200">
        {exercise.prompt}
      </p>

      {exercise.correctionNote && (
        <aside className="rounded-md border border-blue-200 bg-blue-50/70 p-3.5 text-sm leading-relaxed text-slate-800 dark:border-blue-900 dark:bg-blue-950/40 dark:text-slate-200">
          <div className="flex items-start gap-2">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#1e3a8a] dark:text-[#60a5fa]" aria-hidden="true" />
            <div>{exercise.correctionNote}</div>
          </div>
        </aside>
      )}

      <section className="space-y-3 rounded-md border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/60">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Input
          </h3>
          <p className="mt-1 text-sm text-slate-800 dark:text-slate-200">{exercise.inputSpec}</p>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Langkah Proses
          </h3>
          <ol className="mt-1.5 list-decimal space-y-1 pl-5 text-sm text-slate-800 dark:text-slate-200">
            {exercise.processSteps.map((step, i) => (
              <li key={i}>{step}</li>
            ))}
          </ol>
        </div>

        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Output yang Diharapkan
          </h3>
          <p className="mt-1 font-mono text-sm text-slate-900 dark:text-slate-100">
            {exercise.expectedOutputSpec}
          </p>
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Daftar Tes ({exercise.tests.length} pemeriksaan hasil)
          </h3>
          {passed && (
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Semua tes lolos
            </span>
          )}
        </div>
        <ul className="space-y-1.5 text-sm text-slate-700 dark:text-slate-300">
          {exercise.tests.map((test, idx) => (
            <li
              key={test.id}
              className="rounded-md border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900"
            >
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Tes {idx + 1}: {test.title}
              </span>
              <span className="block text-xs text-slate-600 dark:text-slate-400">
                {test.description}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3 rounded-md border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
            <Lightbulb className="h-4 w-4 text-[#1e3a8a] dark:text-[#60a5fa]" aria-hidden="true" />
            Petunjuk Bertingkat
          </h3>
          <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
            {hintLevel}/3 dibuka
          </span>
        </div>

        {hintLevel > 0 && (
          <ol className="space-y-2">
            {exercise.hints.slice(0, hintLevel).map((hint, idx) => (
              <li
                key={idx}
                className="rounded border border-slate-200 bg-slate-50 p-2.5 text-sm text-slate-800 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200"
              >
                <span className="font-semibold text-[#1e3a8a] dark:text-[#60a5fa]">
                  Petunjuk {idx + 1} ({HINT_LABELS[idx]}):
                </span>{' '}
                {idx === 2 ? (
                  <code className="mt-1 block font-mono text-xs text-slate-900 dark:text-slate-100">
                    {hint}
                  </code>
                ) : (
                  hint
                )}
              </li>
            ))}
          </ol>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          {hintLevel < 3 && (
            <button
              type="button"
              onClick={onUnlockNextHint}
              className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              Buka petunjuk {hintLevel + 1} ({HINT_LABELS[hintLevel]})
            </button>
          )}

          <button
            type="button"
            disabled={!canShowSolution}
            onClick={onApplySolution}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>
              {canShowSolution
                ? 'Isi dengan jawaban penuh'
                : `Jawaban penuh terbuka setelah 3 percobaan (${attempts}/3)`}
            </span>
          </button>
        </div>

        {usedSolution && (
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Catatan progres: soal ini pernah menggunakan jawaban penuh dan ditandai untuk latihan ulang.
          </p>
        )}
      </section>

      {onNextStage && passed && (
        <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
          <PrimaryButton label="Lanjut ke Tahap 6: Ubah & buat" onClick={onNextStage} />
        </div>
      )}

      {!onNextStage && passed && (
        <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-950 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100">
          <strong>Pelajaran selesai.</strong> Seluruh tahap dan tes pada pelajaran ini sudah lolos.
          Gunakan daftar pelajaran di kiri untuk beralih ke pelajaran berikutnya yang tersedia.
        </div>
      )}
    </div>
  );
}
