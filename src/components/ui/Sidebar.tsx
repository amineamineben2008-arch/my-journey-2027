import React from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Brain,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  Compass,
  FileText,
  Flame,
  LayoutDashboard,
  Moon,
  NotebookPen,
  Settings,
  Sparkles,
  Sun,
  Sunrise,
  Users,
  X,
} from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';
import { NAV_LABELS, UI_COPY } from '../../data/i18n';
import { NavSection } from '../../types/journey';

interface NavGroup {
  labelKey: 'groupMain' | 'groupPillars' | 'groupGrowth' | 'groupAnalytics';
  items: { id: NavSection; icon: React.ComponentType<{ className?: string }> }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    labelKey: 'groupMain',
    items: [
      { id: 'dashboard', icon: LayoutDashboard },
      { id: 'weekly-routine', icon: CalendarRange },
      { id: 'daily-planner', icon: CheckSquare },
    ],
  },
  {
    labelKey: 'groupPillars',
    items: [
      { id: 'pillar-spiritual', icon: Sparkles },
      { id: 'pillar-mental', icon: Brain },
      { id: 'pillar-physical', icon: Activity },
      { id: 'pillar-relationships', icon: Users },
    ],
  },
  {
    labelKey: 'groupGrowth',
    items: [
      { id: 'habits', icon: Flame },
      { id: 'daily-reflection', icon: BookOpen },
      { id: 'tomorrow-plan', icon: Sunrise },
      { id: 'notes', icon: NotebookPen },
    ],
  },
  {
    labelKey: 'groupAnalytics',
    items: [
      { id: 'weekly-review', icon: FileText },
      { id: 'yearly-progress', icon: BarChart3 },
      { id: 'settings', icon: Settings },
    ],
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen, onCloseMobile }) => {
  const { lang, theme, activeNav, setActiveNav, setLanguage, setTheme } = useJourney();
  const t = UI_COPY[lang];

  const handleSelect = (id: NavSection) => {
    setActiveNav(id);
    onCloseMobile();
  };

  const content = (
    <div className="flex flex-col h-full bg-white dark:bg-zinc-900 border-e border-stone-200 dark:border-zinc-800">
      <div className="flex items-center justify-between h-16 px-5 border-b border-stone-200 dark:border-zinc-800 shrink-0">
        <button
          type="button"
          onClick={() => handleSelect('dashboard')}
          className="flex items-center gap-2.5 text-start cursor-pointer"
        >
          <span className="w-8 h-8 rounded-lg bg-emerald-700 text-white flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-stone-900 dark:text-zinc-100 whitespace-nowrap">
            {t.brand}
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={t.close}
          className="lg:hidden p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Main navigation">
        {NAV_GROUPS.map((group) => (
          <div key={group.labelKey}>
            <p className="px-3 mb-1.5 text-[11px] font-medium text-stone-500 dark:text-zinc-500">
              {t[group.labelKey]}
            </p>
            <div className="space-y-0.5">
              {group.items.map(({ id, icon: Icon }) => {
                const isActive = activeNav === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelect(id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-stone-100 dark:bg-zinc-800 text-stone-950 dark:text-zinc-50 font-medium'
                        : 'text-stone-600 dark:text-zinc-400 hover:bg-stone-50 dark:hover:bg-zinc-800/50 hover:text-stone-900 dark:hover:text-zinc-200'
                    }`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        isActive ? 'text-emerald-700 dark:text-emerald-400' : 'opacity-75'
                      }`}
                    />
                    <span className="truncate">{NAV_LABELS[lang][id]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Bottom minimalist controls: language + theme */}
      <div className="p-3 border-t border-stone-200 dark:border-zinc-800 space-y-2 shrink-0">
        <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-zinc-950 rounded-lg">
          <button
            type="button"
            onClick={() => setLanguage('ar')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              lang === 'ar'
                ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-xs'
                : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
            }`}
          >
            العربية
          </button>
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`flex-1 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              lang === 'en'
                ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-xs'
                : 'text-stone-600 dark:text-zinc-400 hover:text-stone-900 dark:hover:text-zinc-200'
            }`}
          >
            English
          </button>
        </div>

        <button
          type="button"
          onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}
          className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-lg text-xs font-medium text-stone-700 dark:text-zinc-300 border border-stone-200 dark:border-zinc-800 hover:bg-stone-50 dark:hover:bg-zinc-800/60 transition-colors cursor-pointer whitespace-nowrap"
        >
          {theme === 'light' ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
          <span>{theme === 'light' ? t.darkMode : t.lightMode}</span>
        </button>

        <div className="hidden lg:flex items-center justify-center gap-1.5 pt-1 text-[11px] text-stone-400 dark:text-zinc-500">
          <CalendarDays className="w-3 h-3" />
          <span className="font-numeric">2027</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-[252px] shrink-0 h-screen sticky top-0">
        {content}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-[268px] max-w-[82vw] h-full shadow-2xl">{content}</div>
          <div
            className="flex-1 bg-black/40 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
        </div>
      )}
    </>
  );
};
