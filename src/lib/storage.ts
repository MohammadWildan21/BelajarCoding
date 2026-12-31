import type { LessonProgress } from '../content/schema';
import { createInitialProgress } from './lessonUtils';

const PROGRESS_KEY = 'lab_data_ipsd_progress_v1';
const THEME_KEY = 'lab_data_ipsd_theme_v1';
const ACTIVE_LESSON_KEY = 'lab_data_ipsd_active_lesson_v1';

export type ThemeMode = 'light' | 'dark';

function canUseStorage(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  } catch {
    return false;
  }
}

export function loadAllProgress(): Record<string, LessonProgress> {
  if (!canUseStorage()) return {};
  try {
    const raw = window.localStorage.getItem(PROGRESS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, LessonProgress>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLessonProgress(lessonId: string, progress: LessonProgress): void {
  if (!canUseStorage()) return;
  try {
    const all = loadAllProgress();
    all[lessonId] = { ...progress, updatedAt: new Date().toISOString() };
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // Abaikan jika kuota penyimpanan penuh
  }
}

export function getOrCreateProgress(all: Record<string, LessonProgress>, lessonId: string): LessonProgress {
  const existing = all[lessonId];
  if (!existing) return createInitialProgress();
  return { ...createInitialProgress(), ...existing };
}

export function loadTheme(): ThemeMode {
  if (!canUseStorage()) return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Abaikan
  }
}

export function loadActiveLessonId(defaultId: string): string {
  if (!canUseStorage()) return defaultId;
  try {
    return window.localStorage.getItem(ACTIVE_LESSON_KEY) || defaultId;
  } catch {
    return defaultId;
  }
}

export function saveActiveLessonId(lessonId: string): void {
  if (!canUseStorage()) return;
  try {
    window.localStorage.setItem(ACTIVE_LESSON_KEY, lessonId);
  } catch {
    // Abaikan
  }
}
