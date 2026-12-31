import { useCallback, useEffect, useMemo, useState } from 'react';
import { CheckSquare, Play, RotateCcw } from 'lucide-react';
import curriculumJson from './content/curriculum.json';
import pyspark02Json from './content/lessons/pyspark-02.json';
import cnn03Json from './content/lessons/cnn-03.json';
import type {
  CodeBlockExplanation,
  CurriculumIndex,
  ExecutionResponse,
  LessonData,
  LessonProgress,
  ParsonsItem,
  StageNumber,
} from './content/schema';
import {
  checkOrderMatch,
  markStageCompleted,
  moveItemInOrder,
} from './lib/lessonUtils';
import { checkBackendHealth, executeCode, type BackendHealth } from './lib/runnerClient';
import {
  getOrCreateProgress,
  loadActiveLessonId,
  loadAllProgress,
  loadTheme,
  saveActiveLessonId,
  saveLessonProgress,
  saveTheme,
  type ThemeMode,
} from './lib/storage';
import { CodeEditor } from './components/CodeEditor';
import { Header } from './components/Header';
import { MobileTabs, type MobileTab } from './components/MobileTabs';
import { OutputPanel } from './components/OutputPanel';
import { Sidebar } from './components/Sidebar';
import { StageBar } from './components/StageBar';
import {
  AlgorithmStageView,
  ExerciseStageView,
  InvestigateStageView,
  PredictStageView,
  TheoryStageView,
} from './components/StageViews';

const CURRICULUM = curriculumJson as CurriculumIndex;

const LESSONS: Record<string, LessonData> = {
  'pyspark-02': pyspark02Json as LessonData,
  'cnn-03': cnn03Json as LessonData,
};

function getInitialLessonId(): string {
  const saved = loadActiveLessonId('pyspark-02');
  return LESSONS[saved] ? saved : 'pyspark-02';
}

export default function App() {
  const [theme, setTheme] = useState<ThemeMode>(() => loadTheme());
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );
  const [activeLessonId, setActiveLessonId] = useState<string>(getInitialLessonId);
  const [progressMap, setProgressMap] = useState<Record<string, LessonProgress>>(() =>
    loadAllProgress()
  );
  const [mobileTab, setMobileTab] = useState<MobileTab>('materi');
  const [unreadOutput, setUnreadOutput] = useState(false);

  const [health, setHealth] = useState<BackendHealth>({
    connected: false,
    mode: 'preview',
    detail: 'Memeriksa backend FastAPI lokal...',
  });
  const [checkingHealth, setCheckingHealth] = useState(false);

  const lesson = LESSONS[activeLessonId] ?? LESSONS['pyspark-02'];
  const progress = useMemo(
    () => getOrCreateProgress(progressMap, lesson.id),
    [progressMap, lesson.id]
  );

  const [theorySelection, setTheorySelection] = useState<string>(
    progress.theoryAnswerId ?? ''
  );
  const [predictSelection, setPredictSelection] = useState<string>(
    progress.predictAnswerId ?? ''
  );
  const [activeBlockId, setActiveBlockId] = useState<string | null>(
    lesson.stages.investigate.blocks[0]?.id ?? null
  );
  const [stepItems, setStepItems] = useState<ParsonsItem[]>(lesson.stages.algorithm.steps);
  const [codeItems, setCodeItems] = useState<ParsonsItem[]>(
    lesson.stages.algorithm.codeSnippets
  );

  const [execution, setExecution] = useState<ExecutionResponse | null>(null);
  const [running, setRunning] = useState(false);
  const [announcement, setAnnouncement] = useState('');

  // Tutup drawer otomatis saat layar dipersempit ke mode ponsel
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(min-width: 1024px)');
    const onChange = (e: MediaQueryListEvent) => {
      setSidebarOpen(e.matches);
    };
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Terapkan kelas .dark ke <html> untuk Tailwind v4 @custom-variant dark
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    saveTheme(theme);
  }, [theme]);

  const refreshHealth = useCallback(async () => {
    setCheckingHealth(true);
    const result = await checkBackendHealth();
    setHealth(result);
    setCheckingHealth(false);
  }, []);

  useEffect(() => {
    refreshHealth();
  }, [refreshHealth]);

  // Sinkronisasi state lokal saat pelajaran berganti
  useEffect(() => {
    const p = getOrCreateProgress(progressMap, lesson.id);
    setTheorySelection(p.theoryAnswerId ?? '');
    setPredictSelection(p.predictAnswerId ?? '');
    setActiveBlockId(lesson.stages.investigate.blocks[0]?.id ?? null);
    setStepItems(lesson.stages.algorithm.steps);
    setCodeItems(lesson.stages.algorithm.codeSnippets);
    setExecution(null);
    setUnreadOutput(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lesson.id]);

  const updateProgress = useCallback(
    (updater: (prev: LessonProgress) => LessonProgress) => {
      setProgressMap((prevMap) => {
        const current = getOrCreateProgress(prevMap, lesson.id);
        const next = updater(current);
        saveLessonProgress(lesson.id, next);
        return { ...prevMap, [lesson.id]: next };
      });
    },
    [lesson.id]
  );

  const handleSelectLesson = useCallback((lessonId: string) => {
    if (!LESSONS[lessonId]) return;
    setActiveLessonId(lessonId);
    saveActiveLessonId(lessonId);
    setMobileTab('materi');
  }, []);

  const handleSelectStage = useCallback(
    (stage: StageNumber) => {
      updateProgress((prev) => ({ ...prev, currentStage: stage }));
      setExecution(null);
      setUnreadOutput(false);
      if (stage === 3 && !activeBlockId) {
        setActiveBlockId(lesson.stages.investigate.blocks[0]?.id ?? null);
      }
    },
    [updateProgress, activeBlockId, lesson.stages.investigate.blocks]
  );

  // Pintasan keyboard Alt+1..6 untuk pindah tahap
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && !e.ctrlKey && !e.metaKey) {
        const digit = Number(e.key);
        if (digit >= 1 && digit <= 6) {
          e.preventDefault();
          handleSelectStage(digit as StageNumber);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSelectStage]);

  // Tentukan isi editor aktif & mode readonly berdasarkan tahap
  const currentStage = progress.currentStage;
  const isExerciseStage = currentStage === 5 || currentStage === 6;

  const editorCode = useMemo(() => {
    if (currentStage === 1 || currentStage === 2) return lesson.stages.predict.code;
    if (currentStage === 3 || currentStage === 4) return lesson.stages.investigate.code;
    if (currentStage === 5) return progress.fillDraftCode ?? lesson.stages.fillCode.starterCode;
    return progress.makeDraftCode ?? lesson.stages.modifyMake.starterCode;
  }, [currentStage, lesson, progress.fillDraftCode, progress.makeDraftCode]);

  const editorReadOnly = !isExerciseStage;

  const editorTitle = useMemo(() => {
    if (currentStage === 1 || currentStage === 2) return 'Contoh kode lengkap (baca saja)';
    if (currentStage === 3) return 'Klik baris kode untuk membedah';
    if (currentStage === 4) return 'Referensi kode contoh (baca saja)';
    if (currentStage === 5) return `Editor: ${lesson.stages.fillCode.title}`;
    return `Editor: ${lesson.stages.modifyMake.title}`;
  }, [currentStage, lesson.stages.fillCode.title, lesson.stages.modifyMake.title]);

  const highlightedLines = useMemo(() => {
    if (currentStage !== 3 || !activeBlockId) return [];
    const block = lesson.stages.investigate.blocks.find((b) => b.id === activeBlockId);
    if (!block) return [];
    const lines: number[] = [];
    for (let i = block.startLine; i <= block.endLine; i += 1) lines.push(i);
    return lines;
  }, [currentStage, activeBlockId, lesson.stages.investigate.blocks]);

  const handleEditorChange = useCallback(
    (next: string) => {
      if (currentStage === 5) {
        updateProgress((prev) => ({ ...prev, fillDraftCode: next }));
      } else if (currentStage === 6) {
        updateProgress((prev) => ({ ...prev, makeDraftCode: next }));
      }
    },
    [currentStage, updateProgress]
  );

  const handleResetDraft = useCallback(() => {
    if (currentStage === 5) {
      updateProgress((prev) => ({ ...prev, fillDraftCode: lesson.stages.fillCode.starterCode }));
      setAnnouncement('Kode Tahap 5 dikembalikan ke templat awal.');
    } else if (currentStage === 6) {
      updateProgress((prev) => ({
        ...prev,
        makeDraftCode: lesson.stages.modifyMake.starterCode,
      }));
      setAnnouncement('Kode Tahap 6 dikembalikan ke templat awal.');
    }
    setExecution(null);
  }, [currentStage, lesson.stages.fillCode.starterCode, lesson.stages.modifyMake.starterCode, updateProgress]);

  const handleSelectBlock = useCallback(
    (block: CodeBlockExplanation) => {
      setActiveBlockId(block.id);
      updateProgress((prev) => {
        const opened = prev.inspectedBlockIds.includes(block.id)
          ? prev.inspectedBlockIds
          : [...prev.inspectedBlockIds, block.id];
        let next: LessonProgress = { ...prev, inspectedBlockIds: opened };
        if (opened.length === lesson.stages.investigate.blocks.length) {
          next = markStageCompleted(next, 3);
        }
        return next;
      });
    },
    [lesson.stages.investigate.blocks.length, updateProgress]
  );

  const handleEditorLineClick = useCallback(
    (lineNumber: number) => {
      if (currentStage !== 3) return;
      const matches = lesson.stages.investigate.blocks
        .filter((b) => lineNumber >= b.startLine && lineNumber <= b.endLine)
        .sort((a, b) => (a.endLine - a.startLine) - (b.endLine - b.startLine));
      if (matches.length > 0) handleSelectBlock(matches[0]);
    },
    [currentStage, lesson.stages.investigate.blocks, handleSelectBlock]
  );

  const handleRun = useCallback(
    async (runTests: boolean) => {
      if (currentStage === 1 || currentStage === 2) return;

      const previewKey =
        currentStage === 5
          ? lesson.stages.fillCode.previewKey
          : currentStage === 6
            ? lesson.stages.modifyMake.previewKey
            : 'investigate';

      setRunning(true);
      const res = await executeCode({
        lessonId: lesson.id,
        previewKey,
        code: editorCode,
        runTests,
        preferFastApi: health.connected,
      });
      setExecution(res);
      setRunning(false);

      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setMobileTab('output');
      } else {
        setUnreadOutput(true);
      }

      if (runTests && (currentStage === 5 || currentStage === 6)) {
        const passed = Boolean(res.allPassed);
        updateProgress((prev) => {
          let next = { ...prev };
          if (currentStage === 5) {
            next.fillAttempts += 1;
            if (passed) {
              next.fillPassed = true;
              next = markStageCompleted(next, 5);
            }
          } else {
            next.makeAttempts += 1;
            if (passed) {
              next.makePassed = true;
              next = markStageCompleted(next, 6);
            }
          }
          return next;
        });
        setAnnouncement(
          passed
            ? `Semua tes pada Tahap ${currentStage} lolos.`
            : `Sebagian tes pada Tahap ${currentStage} belum lolos.`
        );
      } else {
        setAnnouncement(res.ok ? 'Kode selesai dijalankan.' : 'Terjadi error saat menjalankan kode.');
      }
    },
    [
      currentStage,
      editorCode,
      health.connected,
      lesson.id,
      lesson.stages.fillCode.previewKey,
      lesson.stages.modifyMake.previewKey,
      updateProgress,
    ]
  );

  // Handler Tahap 1
  const handleSubmitTheory = () => {
    const correct = theorySelection === lesson.stages.theory.check.correctOptionId;
    updateProgress((prev) => {
      let next: LessonProgress = {
        ...prev,
        theoryAnswerId: theorySelection,
        theoryCorrect: correct,
      };
      if (correct) next = markStageCompleted(next, 1);
      return next;
    });
    setAnnouncement(correct ? 'Jawaban cek teori benar.' : 'Jawaban cek teori belum tepat.');
  };

  // Handler Tahap 2
  const handleSubmitPredict = () => {
    updateProgress((prev) =>
      markStageCompleted(
        {
          ...prev,
          predictAnswerId: predictSelection,
          predictSubmitted: true,
        },
        2
      )
    );
    setAnnouncement('Tebakan dikirim. Bandingkan dengan output sebenarnya.');
  };

  // Handler Tahap 4 (Parsons)
  const handleCheckStepOrder = () => {
    const ok = checkOrderMatch(
      stepItems.map((i) => i.id),
      lesson.stages.algorithm.correctStepOrder
    );
    updateProgress((prev) => {
      const attempts = prev.stepOrderAttempts + 1;
      const revealed = !ok && attempts >= 2;
      let next: LessonProgress = {
        ...prev,
        stepOrderAttempts: attempts,
        stepOrderSolved: ok || prev.stepOrderSolved,
        stepOrderRevealed: revealed || prev.stepOrderRevealed,
      };
      if ((next.stepOrderSolved || next.stepOrderRevealed) && (next.codeOrderSolved || next.codeOrderRevealed)) {
        next = markStageCompleted(next, 4);
      }
      return next;
    });
  };

  const handleCheckCodeOrder = () => {
    const ok = checkOrderMatch(
      codeItems.map((i) => i.id),
      lesson.stages.algorithm.correctCodeOrder
    );
    updateProgress((prev) => {
      const attempts = prev.codeOrderAttempts + 1;
      const revealed = !ok && attempts >= 2;
      let next: LessonProgress = {
        ...prev,
        codeOrderAttempts: attempts,
        codeOrderSolved: ok || prev.codeOrderSolved,
        codeOrderRevealed: revealed || prev.codeOrderRevealed,
      };
      if ((next.stepOrderSolved || next.stepOrderRevealed) && (next.codeOrderSolved || next.codeOrderRevealed)) {
        next = markStageCompleted(next, 4);
      }
      return next;
    });
  };

  const handleApplySolution = (stage: 5 | 6) => {
    if (stage === 5) {
      updateProgress((prev) => ({
        ...prev,
        fillDraftCode: lesson.stages.fillCode.solutionCode,
        fillUsedSolution: true,
      }));
      setAnnouncement('Jawaban penuh dimuat ke editor Tahap 5.');
    } else {
      updateProgress((prev) => ({
        ...prev,
        makeDraftCode: lesson.stages.modifyMake.solutionCode,
        makeUsedSolution: true,
      }));
      setAnnouncement('Jawaban penuh dimuat ke editor Tahap 6.');
    }
  };

  const handleChangeMobileTab = (tab: MobileTab) => {
    setMobileTab(tab);
    if (tab === 'output') setUnreadOutput(false);
  };

  const showRunControls = currentStage >= 3;

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <div className="sr-only" aria-live="polite">
        {announcement}
      </div>

      <Header
        sidebarOpen={sidebarOpen}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        health={health}
        checkingHealth={checkingHealth}
        onRefreshHealth={refreshHealth}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          curriculum={CURRICULUM}
          activeLessonId={lesson.id}
          progressMap={progressMap}
          open={sidebarOpen}
          onSelectLesson={handleSelectLesson}
          onCloseMobile={() => setSidebarOpen(false)}
        />

        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <StageBar
            currentStage={currentStage}
            completedStages={progress.completedStages}
            onSelectStage={handleSelectStage}
          />

          <MobileTabs
            activeTab={mobileTab}
            hasUnreadOutput={unreadOutput}
            onChangeTab={handleChangeMobileTab}
          />

          <main className="flex min-h-0 flex-1 overflow-hidden">
            {/* Panel Tengah: Materi */}
            <section
              aria-label="Materi pelajaran"
              className={[
                'min-w-0 flex-1 overflow-y-auto bg-white p-5 sm:p-6 dark:bg-slate-900',
                mobileTab === 'materi' ? 'block' : 'hidden lg:block',
                'lg:border-r lg:border-slate-200 lg:dark:border-slate-800',
              ].join(' ')}
            >
              <div className="mx-auto max-w-2xl space-y-6">
                <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
                  <div className="text-xs font-semibold uppercase tracking-wide text-[#1e3a8a] dark:text-[#60a5fa]">
                    {lesson.track === 'pyspark' ? 'PySpark' : 'CNN (PyTorch)'} · Pelajaran{' '}
                    {lesson.order}
                  </div>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                    {lesson.title}
                  </h2>
                </div>

                {currentStage === 1 && (
                  <TheoryStageView
                    lesson={lesson}
                    progress={progress}
                    selectedOptionId={theorySelection}
                    onChangeOption={setTheorySelection}
                    onSubmitCheck={handleSubmitTheory}
                    onNextStage={() => handleSelectStage(2)}
                  />
                )}

                {currentStage === 2 && (
                  <PredictStageView
                    lesson={lesson}
                    progress={progress}
                    selectedOptionId={predictSelection}
                    onChangeOption={setPredictSelection}
                    onSubmitPredict={handleSubmitPredict}
                    onNextStage={() => handleSelectStage(3)}
                  />
                )}

                {currentStage === 3 && (
                  <InvestigateStageView
                    lesson={lesson}
                    progress={progress}
                    activeBlockId={activeBlockId}
                    onSelectBlock={handleSelectBlock}
                    onNextStage={() => handleSelectStage(4)}
                  />
                )}

                {currentStage === 4 && (
                  <AlgorithmStageView
                    lesson={lesson}
                    progress={progress}
                    stepItems={stepItems}
                    codeItems={codeItems}
                    onMoveStep={(idx, dir) => setStepItems((items) => moveItemInOrder(items, idx, dir))}
                    onCheckStep={handleCheckStepOrder}
                    onMoveCode={(idx, dir) => setCodeItems((items) => moveItemInOrder(items, idx, dir))}
                    onCheckCode={handleCheckCodeOrder}
                    onNextStage={() => handleSelectStage(5)}
                  />
                )}

                {currentStage === 5 && (
                  <ExerciseStageView
                    stage={5}
                    durationMinutes={lesson.durationMinutes.fillCode}
                    exercise={lesson.stages.fillCode}
                    attempts={progress.fillAttempts}
                    passed={progress.fillPassed}
                    hintLevel={progress.fillHintLevel}
                    usedSolution={progress.fillUsedSolution}
                    onUnlockNextHint={() =>
                      updateProgress((prev) => ({
                        ...prev,
                        fillHintLevel: Math.min(3, prev.fillHintLevel + 1),
                      }))
                    }
                    onApplySolution={() => handleApplySolution(5)}
                    onNextStage={() => handleSelectStage(6)}
                  />
                )}

                {currentStage === 6 && (
                  <ExerciseStageView
                    stage={6}
                    durationMinutes={lesson.durationMinutes.modifyMake}
                    exercise={lesson.stages.modifyMake}
                    attempts={progress.makeAttempts}
                    passed={progress.makePassed}
                    hintLevel={progress.makeHintLevel}
                    usedSolution={progress.makeUsedSolution}
                    onUnlockNextHint={() =>
                      updateProgress((prev) => ({
                        ...prev,
                        makeHintLevel: Math.min(3, prev.makeHintLevel + 1),
                      }))
                    }
                    onApplySolution={() => handleApplySolution(6)}
                  />
                )}
              </div>
            </section>

            {/* Panel Kanan: Editor + Output (pada desktop tampil bersamaan; pada ponsel via tab) */}
            <div
              className={[
                'min-w-0 flex-1 flex-col bg-slate-50 lg:flex lg:w-[44%] lg:flex-none xl:w-[45%] dark:bg-slate-950',
                mobileTab === 'materi' ? 'hidden lg:flex' : 'flex',
              ].join(' ')}
            >
              {/* Sub-panel Editor */}
              <div
                className={[
                  'min-h-0 flex-col p-4',
                  mobileTab === 'output'
                    ? currentStage <= 2
                      ? 'hidden lg:flex lg:flex-[76%]'
                      : 'hidden lg:flex lg:flex-[58%]'
                    : currentStage <= 2
                      ? 'flex flex-1 lg:flex-[76%]'
                      : 'flex flex-1 lg:flex-[58%]',
                  'lg:border-b lg:border-slate-200 lg:dark:border-slate-800',
                ].join(' ')}
              >
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {editorTitle}
                  </span>

                  <div className="flex flex-wrap items-center gap-2">
                    {isExerciseStage && (
                      <button
                        type="button"
                        onClick={handleResetDraft}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Reset
                      </button>
                    )}

                    {showRunControls && (
                      <button
                        type="button"
                        disabled={running}
                        onClick={() => handleRun(false)}
                        className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
                      >
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        Jalankan
                      </button>
                    )}

                    {isExerciseStage && (
                      <button
                        type="button"
                        disabled={running}
                        onClick={() => handleRun(true)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#1e3a8a] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#172e6e] disabled:opacity-50 dark:bg-[#2563eb] dark:hover:bg-[#1d4ed8]"
                      >
                        <CheckSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        Jalankan &amp; Uji
                      </button>
                    )}
                  </div>
                </div>

                <div className="min-h-0 flex-1">
                  <CodeEditor
                    value={editorCode}
                    onChange={handleEditorChange}
                    readOnly={editorReadOnly}
                    theme={theme}
                    highlightedLines={highlightedLines}
                    errorLine={execution?.error?.lineNumber ?? null}
                    interactiveLines={currentStage === 3}
                    onLineClick={handleEditorLineClick}
                    onRunShortcut={() => {
                      if (isExerciseStage) handleRun(true);
                      else if (currentStage >= 3) handleRun(false);
                    }}
                    ariaLabel={editorTitle}
                  />
                </div>

                <div className="mt-1.5 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>
                    {isExerciseStage
                      ? 'Draf tersimpan otomatis di peramban · Ctrl+Enter untuk uji'
                      : currentStage === 3
                        ? 'Klik baris untuk membuka penjelasan blok'
                        : currentStage === 4
                          ? 'Referensi kode contoh — klik Jalankan untuk mencoba'
                          : 'Tahap baca saja — prediksi dulu sebelum menjalankan'}
                  </span>
                </div>
              </div>

              {/* Sub-panel Output */}
              <div
                className={[
                  'min-h-0 flex-col overflow-y-auto bg-white p-4 dark:bg-slate-900',
                  mobileTab === 'kode'
                    ? currentStage <= 2
                      ? 'hidden lg:flex lg:flex-[24%]'
                      : 'hidden lg:flex lg:flex-[42%]'
                    : currentStage <= 2
                      ? 'flex flex-1 lg:flex-[24%]'
                      : 'flex flex-1 lg:flex-[42%]',
                ].join(' ')}
              >
                <OutputPanel
                  response={execution}
                  running={running}
                  emptyHint={
                    currentStage <= 2
                      ? 'Pada Tahap 1 dan 2, baca kode dan kirim jawaban/tebakan Anda di panel materi terlebih dahulu.'
                      : currentStage === 3
                        ? 'Klik tombol "Jalankan" di atas untuk melihat output konsol dan tabel/shape hasil.'
                        : 'Klik "Jalankan" untuk mencoba kode, atau "Jalankan & Uji" untuk memeriksa seluruh tes otomatis.'
                  }
                />
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
