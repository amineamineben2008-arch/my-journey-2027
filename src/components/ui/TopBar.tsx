import React from 'react';
import { ChevronLeft, ChevronRight, Menu, Plus } from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';
import { NAV_LABELS, UI_COPY } from '../../data/i18n';
import { formatDisplayDate, shiftDateKey } from '../../lib/dateUtils';

interface TopBarProps {
  onOpenMobileMenu: () => void;
  onQuickAddTask: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ onOpenMobileMenu, onQuickAddTask }) => {
  const { lang, activeNav, selectedDate, setSelectedDate, todayKey } = useJourney();
  const t = UI_COPY[lang];
  const isRtl = lang === 'ar';

  const handleStep = (delta: number) => {
    const next = shiftDateKey(selectedDate, delta);
    if (next >= '2027-01-01' && next <= '2027-12-31') {
      setSelectedDate(next);
    }
  };

  return (
    <header className="sticky top-0 z-30 h-16 bg-stone-50/90 dark:bg-zinc-950/90 backdrop-blur-md border-b border-stone-200 dark:border-zinc-800 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Menu"
          className="lg:hidden p-2 -ms-2 rounded-lg text-stone-600 dark:text-zinc-400 hover:bg-stone-200/60 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-semibold text-stone-900 dark:text-zinc-100 truncate">
            {NAV_LABELS[lang][activeNav]}
          </h1>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-2 text-xs text-stone-600 dark:text-zinc-400 shrink-0">
        <button
          type="button"
          onClick={() => handleStep(-1)}
          aria-label="Previous day"
          className="p-1.5 rounded-md hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
        <button
          type="button"
          onClick={() => setSelectedDate(todayKey)}
          className="px-2.5 py-1 rounded-md hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors whitespace-nowrap font-medium text-stone-800 dark:text-zinc-200 cursor-pointer"
        >
          {formatDisplayDate(selectedDate, lang)}
        </button>
        <button
          type="button"
          onClick={() => handleStep(1)}
          aria-label="Next day"
          className="p-1.5 rounded-md hover:bg-stone-200/70 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
        >
          {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
        </button>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onQuickAddTask}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">{t.addTask}</span>
        </button>
      </div>
    </header>
  );
};
