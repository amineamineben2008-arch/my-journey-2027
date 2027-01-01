import React, { useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';
import { UI_COPY } from '../../data/i18n';
import { formatDisplayDate, shiftDateKey } from '../../lib/dateUtils';
import { DailyReflection } from '../../types/journey';

const REFLECTION_KEYS: Array<keyof Omit<DailyReflection, 'dateKey' | 'updatedAt'>> = [
  'difficulties',
  'reasons',
  'response',
  'doBetter',
  'learned',
  'achievements',
  'gratitude',
];

export const DailyReflectionView: React.FC = () => {
  const { state, lang, selectedDate, setSelectedDate, updateDailyReflection } = useJourney();
  const t = UI_COPY[lang];
  const isRtl = lang === 'ar';

  const entry: Omit<DailyReflection, 'dateKey' | 'updatedAt'> = state.reflections[selectedDate] ?? {
    difficulties: '',
    reasons: '',
    response: '',
    doBetter: '',
    learned: '',
    achievements: '',
    gratitude: '',
  };

  const recentEntries = useMemo(
    () =>
      Object.values(state.reflections)
        .filter((r) => REFLECTION_KEYS.some((k) => Boolean(r[k]?.trim())))
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
    [state.reflections]
  );

  const stepDay = (delta: number) => {
    const next = shiftDateKey(selectedDate, delta);
    if (next >= '2027-01-01' && next <= '2027-12-31') setSelectedDate(next);
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start fade-in-view">
      <div className="xl:col-span-8 space-y-5">
        <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => stepDay(-1)}
              className="p-2 rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
            <input
              type="date"
              min="2027-01-01"
              max="2027-12-31"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="px-3 py-2 text-sm font-numeric rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
            />
            <button
              type="button"
              onClick={() => stepDay(1)}
              className="p-2 rounded-lg border border-stone-200 dark:border-zinc-700 hover:bg-stone-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>
          <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
            {t.saved}
          </span>
        </section>

        <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 divide-y divide-stone-100 dark:divide-zinc-800">
          {REFLECTION_KEYS.map((key) => (
            <div key={key} className="p-5 space-y-2">
              <label className="block text-sm font-medium text-stone-900 dark:text-zinc-100">
                {t.reflectionQuestions[key]}
              </label>
              <textarea
                rows={3}
                value={entry[key]}
                onChange={(e) =>
                  updateDailyReflection(selectedDate, { [key]: e.target.value })
                }
                placeholder={lang === 'ar' ? 'اكتب بحرية هنا...' : 'Write honestly here...'}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50/70 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 leading-relaxed resize-y focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
              />
            </div>
          ))}
        </section>
      </div>

      <aside className="xl:col-span-4 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
          {t.reflectionEntries} <span className="font-numeric text-stone-500">({recentEntries.length})</span>
        </h2>
        {recentEntries.length === 0 ? (
          <p className="text-xs text-stone-500 dark:text-zinc-400 leading-relaxed">
            {lang === 'ar'
              ? 'ستظهر تدوينات الأيام السابقة هنا بمجرد البدء بالكتابة.'
              : 'Your past reflection entries will appear here once you start writing.'}
          </p>
        ) : (
          <div className="divide-y divide-stone-100 dark:divide-zinc-800 max-h-[520px] overflow-y-auto">
            {recentEntries.map((r) => (
              <button
                key={r.dateKey}
                type="button"
                onClick={() => setSelectedDate(r.dateKey)}
                className={`w-full py-3 px-2 rounded-lg text-start transition-colors cursor-pointer ${
                  r.dateKey === selectedDate
                    ? 'bg-emerald-50/80 dark:bg-emerald-950/30'
                    : 'hover:bg-stone-50 dark:hover:bg-zinc-800/40'
                }`}
              >
                <div className="text-xs font-semibold text-stone-900 dark:text-zinc-100">
                  {formatDisplayDate(r.dateKey, lang)}
                </div>
                <p className="text-xs text-stone-500 dark:text-zinc-400 line-clamp-2 mt-1">
                  {r.achievements || r.difficulties || r.learned || r.gratitude}
                </p>
              </button>
            ))}
          </div>
        )}
      </aside>
    </div>
  );
};
