export type MobileTab = 'materi' | 'kode' | 'output';

interface MobileTabsProps {
  activeTab: MobileTab;
  hasUnreadOutput: boolean;
  onChangeTab: (tab: MobileTab) => void;
}

export function MobileTabs({ activeTab, hasUnreadOutput, onChangeTab }: MobileTabsProps) {
  const tabs: { id: MobileTab; label: string }[] = [
    { id: 'materi', label: 'Materi' },
    { id: 'kode', label: 'Kode' },
    { id: 'output', label: 'Output' },
  ];

  return (
    <div
      role="tablist"
      aria-label="Navigasi tampilan ponsel"
      className="grid shrink-0 grid-cols-3 border-b border-slate-200 bg-white lg:hidden dark:border-slate-800 dark:bg-slate-900"
    >
      {tabs.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChangeTab(tab.id)}
            className={[
              'relative border-b-2 px-3 py-2.5 text-sm font-semibold transition-colors',
              isActive
                ? 'border-[#1e3a8a] text-[#1e3a8a] dark:border-[#3b82f6] dark:text-[#60a5fa]'
                : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100',
            ].join(' ')}
          >
            <span>{tab.label}</span>
            {tab.id === 'output' && hasUnreadOutput && !isActive && (
              <span className="ml-1.5 text-xs font-normal text-[#1e3a8a] dark:text-[#60a5fa]">
                (baru)
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
