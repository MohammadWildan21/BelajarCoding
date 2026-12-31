import { Moon, PanelLeftClose, PanelLeftOpen, RefreshCw, Sun } from 'lucide-react';
import type { BackendHealth } from '../lib/runnerClient';
import type { ThemeMode } from '../lib/storage';

interface HeaderProps {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
  health: BackendHealth;
  checkingHealth: boolean;
  onRefreshHealth: () => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export function Header({
  sidebarOpen,
  onToggleSidebar,
  health,
  checkingHealth,
  onRefreshHealth,
  theme,
  onToggleTheme,
}: HeaderProps) {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-expanded={sidebarOpen}
          aria-label={sidebarOpen ? 'Tutup daftar pelajaran' : 'Buka daftar pelajaran'}
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-slate-200 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {sidebarOpen ? (
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          ) : (
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
        <div className="flex min-w-0 items-baseline gap-3">
          <h1 className="truncate text-base font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Lab Data IPSD
          </h1>
          <span className="hidden text-sm text-slate-500 sm:inline dark:text-slate-400">
            CNN &amp; PySpark
          </span>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        <div className="hidden items-center gap-2 text-sm text-slate-600 md:flex dark:text-slate-300" title={health.detail}>
          <span className="font-medium text-slate-800 dark:text-slate-100">
            {health.connected ? 'FastAPI lokal' : 'Mode pratinjau'}
          </span>
          <button
            type="button"
            onClick={onRefreshHealth}
            disabled={checkingHealth}
            aria-label="Periksa koneksi backend lokal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 disabled:opacity-50 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <RefreshCw className={`h-4 w-4 ${checkingHealth ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          className="inline-flex h-9 items-center gap-2 rounded-md border border-slate-200 px-3 text-sm font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {theme === 'dark' ? (
            <>
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Terang</span>
            </>
          ) : (
            <>
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Gelap</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
}
