import type { LessonProgress, StageNumber } from '../content/schema';

export const STAGE_META: {
  stage: StageNumber;
  shortLabel: string;
  title: string;
  minutes: number;
  bucket: 'teori' | 'contoh' | 'latihan';
}[] = [
  { stage: 1, shortLabel: 'Teori', title: '1. Teori', minutes: 6, bucket: 'teori' },
  { stage: 2, shortLabel: 'Prediksi', title: '2. Prediksi', minutes: 2, bucket: 'contoh' },
  { stage: 3, shortLabel: 'Bedah', title: '3. Jalankan & bedah', minutes: 7, bucket: 'contoh' },
  { stage: 4, shortLabel: 'Alur', title: '4. Alur algoritma', minutes: 4, bucket: 'latihan' },
  { stage: 5, shortLabel: 'Lengkapi', title: '5. Lengkapi kode', minutes: 5, bucket: 'latihan' },
  { stage: 6, shortLabel: 'Buat', title: '6. Ubah & buat', minutes: 6, bucket: 'latihan' },
];

export function createInitialProgress(): LessonProgress {
  return {
    completedStages: [],
    currentStage: 1,
    inspectedBlockIds: [],
    stepOrderAttempts: 0,
    stepOrderSolved: false,
    stepOrderRevealed: false,
    codeOrderAttempts: 0,
    codeOrderSolved: false,
    codeOrderRevealed: false,
    fillAttempts: 0,
    fillPassed: false,
    fillUsedSolution: false,
    fillHintLevel: 0,
    makeAttempts: 0,
    makePassed: false,
    makeUsedSolution: false,
    makeHintLevel: 0,
    updatedAt: new Date().toISOString(),
  };
}

export function checkOrderMatch(userOrder: string[], correctOrder: string[]): boolean {
  if (userOrder.length !== correctOrder.length) return false;
  return userOrder.every((id, idx) => id === correctOrder[idx]);
}

export function moveItemInOrder<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const target = index + direction;
  if (target < 0 || target >= items.length) return items;
  const next = [...items];
  const temp = next[index];
  next[index] = next[target];
  next[target] = temp;
  return next;
}

export function markStageCompleted(progress: LessonProgress, stage: StageNumber): LessonProgress {
  if (progress.completedStages.includes(stage)) return progress;
  const nextCompleted = [...progress.completedStages, stage].sort((a, b) => a - b) as StageNumber[];
  return {
    ...progress,
    completedStages: nextCompleted,
    updatedAt: new Date().toISOString(),
  };
}

export function getLessonStatus(progress: LessonProgress | undefined): 'belum' | 'proses' | 'selesai' {
  if (!progress) return 'belum';
  if (progress.completedStages.length === 6) return 'selesai';
  if (
    progress.completedStages.length > 0 ||
    progress.inspectedBlockIds.length > 0 ||
    progress.predictSubmitted ||
    progress.fillAttempts > 0 ||
    progress.makeAttempts > 0
  ) {
    return 'proses';
  }
  return 'belum';
}

export function calculateTimeBreakdown(): {
  theoryMinutes: number;
  exampleMinutes: number;
  practiceMinutes: number;
  theoryPercent: number;
  examplePercent: number;
  practicePercent: number;
} {
  let theory = 0;
  let example = 0;
  let practice = 0;
  for (const s of STAGE_META) {
    if (s.bucket === 'teori') theory += s.minutes;
    else if (s.bucket === 'contoh') example += s.minutes;
    else practice += s.minutes;
  }
  const total = theory + example + practice;
  return {
    theoryMinutes: theory,
    exampleMinutes: example,
    practiceMinutes: practice,
    theoryPercent: Math.round((theory / total) * 100),
    examplePercent: Math.round((example / total) * 100),
    practicePercent: Math.round((practice / total) * 100),
  };
}

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}
