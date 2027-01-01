import React, { useMemo, useState } from 'react';
import { Check, Flame, Plus, Trash2 } from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';
import { DAY_SHORT, MONTH_NAMES, PILLAR_META, UI_COPY } from '../../data/i18n';
import { getDayOfWeek, getMonthDates, getWeekDates, sanitizeId } from '../../lib/dateUtils';
import { calcPct, getHabitStreaks, getOverallHabitConsistency } from '../../lib/selectors';
import { Habit, PillarId } from '../../types/journey';
import { ProgressBar } from '../ui/ProgressBar';

export const HabitsView: React.FC = () => {
  const { state, lang, selectedDate, toggleHabitForDate, upsertHabit, deleteHabit } = useJourney();
  const t = UI_COPY[lang];

  const [viewMode, setViewMode] = useState<'week' | 'month'>('week');
  const [selectedMonth, setSelectedMonth] = useState<number>(
    Number(selectedDate.slice(5, 7)) - 1
  );
  const [filterPillar, setFilterPillar] = useState<'all' | PillarId>('all');
  const [showAdd, setShowAdd] = useState(false);

  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [description, setDescription] = useState('');
  const [pillar, setPillar] = useState<PillarId>('spiritual');
  const [targetPerWeek, setTargetPerWeek] = useState(7);

  const weekDates = useMemo(() => getWeekDates(selectedDate, 0), [selectedDate]);
  const monthDates = useMemo(() => getMonthDates(2027, selectedMonth), [selectedMonth]);
  const displayDates = viewMode === 'week' ? weekDates : monthDates;

  const habits = useMemo(
    () =>
      Object.values(state.habits).filter(
        (h) => !h.archived && (filterPillar === 'all' || h.pillar === filterPillar)
      ),
    [state.habits, filterPillar]
  );

  const consistency = useMemo(
    () =>
      getOverallHabitConsistency(
        state,
        displayDates,
        filterPillar === 'all' ? undefined : filterPillar
      ),
    [state, displayDates, filterPillar]
  );

  const handleCreateHabit = (e: React.FormEvent) => {
    e.preventDefault();
    const fallback = titleAr.trim() || titleEn.trim();
    if (!fallback) return;
    const now = new Date().toISOString();
    const habit: Habit = {
      habitId: sanitizeId('habit'),
      titleAr: titleAr.trim() || fallback,
      titleEn: titleEn.trim() || fallback,
      description: description.trim(),
      pillar,
      targetPerWeek,
      archived: false,
      createdAt: now,
      updatedAt: now,
    };
    upsertHabit(habit);
    setTitleAr('');
    setTitleEn('');
    setDescription('');
    setShowAdd(false);
  };

  return (
    <div className="space-y-6 fade-in-view">
      {/* Header & Controls */}
      <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-baseline gap-3">
              <span className="text-3xl font-semibold font-numeric text-stone-900 dark:text-zinc-100">
                {consistency}%
              </span>
              <span className="text-xs text-stone-500 dark:text-zinc-400">
                {t.habitConsistencyLabel} · {viewMode === 'week' ? t.weeklyView : MONTH_NAMES[lang][selectedMonth]}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-zinc-950 rounded-lg">
              <button
                type="button"
                onClick={() => setViewMode('week')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  viewMode === 'week'
                    ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-xs'
                    : 'text-stone-600 dark:text-zinc-400'
                }`}
              >
                {t.weeklyView}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('month')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                  viewMode === 'month'
                    ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-xs'
                    : 'text-stone-600 dark:text-zinc-400'
                }`}
              >
                {MONTH_NAMES[lang][selectedMonth]}
              </button>
            </div>

            {viewMode === 'month' && (
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              >
                {MONTH_NAMES[lang].map((m, idx) => (
                  <option key={idx} value={idx}>
                    {m} 2027
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              onClick={() => setShowAdd((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.addHabit}</span>
            </button>
          </div>
        </div>

        <ProgressBar value={consistency} heightClass="h-1.5" />

        <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-zinc-950 rounded-lg overflow-x-auto max-w-full w-fit">
          <button
            type="button"
            onClick={() => setFilterPillar('all')}
            className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
              filterPillar === 'all'
                ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-xs'
                : 'text-stone-600 dark:text-zinc-400'
            }`}
          >
            {t.all}
          </button>
          {(['spiritual', 'mental', 'physical', 'relationships'] as PillarId[]).map((pid) => (
            <button
              key={pid}
              type="button"
              onClick={() => setFilterPillar(pid)}
              className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer whitespace-nowrap ${
                filterPillar === pid
                  ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-xs'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              {lang === 'ar' ? PILLAR_META[pid].nameAr : PILLAR_META[pid].nameEn}
            </button>
          ))}
        </div>
      </section>

      {/* Add Habit Form */}
      {showAdd && (
        <form
          onSubmit={handleCreateHabit}
          className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                {lang === 'ar' ? 'اسم العادة بالعربية' : 'Habit Title (Arabic)'}
              </label>
              <input
                type="text"
                dir="rtl"
                value={titleAr}
                onChange={(e) => setTitleAr(e.target.value)}
                required={!titleEn.trim()}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                {lang === 'ar' ? 'اسم العادة بالإنجليزية' : 'Habit Title (English)'}
              </label>
              <input
                type="text"
                dir="ltr"
                value={titleEn}
                onChange={(e) => setTitleEn(e.target.value)}
                required={!titleAr.trim()}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                {t.pillar}
              </label>
              <select
                value={pillar}
                onChange={(e) => setPillar(e.target.value as PillarId)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              >
                {(Object.keys(PILLAR_META) as PillarId[]).map((pid) => (
                  <option key={pid} value={pid}>
                    {lang === 'ar' ? PILLAR_META[pid].nameAr : PILLAR_META[pid].nameEn}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-1">
              <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                {lang === 'ar' ? 'الهدف الأسبوعي (أيام)' : 'Target Days / Week'}
              </label>
              <input
                type="number"
                min={1}
                max={7}
                value={targetPerWeek}
                onChange={(e) => setTargetPerWeek(Number(e.target.value))}
                className="w-full px-3 py-2 text-sm font-numeric rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              />
            </div>
            <div className="sm:col-span-1">
              <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                {t.description}
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="px-4 py-2 text-xs rounded-lg border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer"
            >
              {t.save}
            </button>
          </div>
        </form>
      )}

      {/* Habit Matrix Table */}
      <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="bg-stone-50 dark:bg-zinc-950/60 border-b border-stone-200 dark:border-zinc-800">
                <th className="py-3 px-4 text-start text-xs font-semibold text-stone-700 dark:text-zinc-300 min-w-[230px] sticky start-0 bg-stone-50 dark:bg-zinc-950/90 z-10 border-e border-stone-200 dark:border-zinc-800">
                  {t.habits}
                </th>
                {displayDates.map((d) => (
                  <th
                    key={d}
                    className={`py-2.5 px-1.5 text-center text-[11px] font-numeric ${
                      d === selectedDate
                        ? 'text-emerald-700 dark:text-emerald-400 font-semibold'
                        : 'text-stone-500 dark:text-zinc-400 font-medium'
                    } ${viewMode === 'week' ? 'min-w-[54px]' : 'min-w-[28px]'}`}
                  >
                    {viewMode === 'week' && (
                      <div className="text-[10px] font-sans mb-0.5">
                        {DAY_SHORT[lang][getDayOfWeek(d)]}
                      </div>
                    )}
                    <div>{Number(d.slice(8, 10))}</div>
                  </th>
                ))}
                <th className="py-3 px-3 text-center text-xs font-semibold text-stone-700 dark:text-zinc-300 min-w-[80px] border-s border-stone-200 dark:border-zinc-800">
                  {t.currentStreak}
                </th>
                <th className="py-3 px-3 text-center text-xs font-semibold text-stone-700 dark:text-zinc-300 min-w-[70px]">
                  {t.bestStreak}
                </th>
                <th className="py-3 px-3 text-center text-xs font-semibold text-stone-700 dark:text-zinc-300 min-w-[65px]">
                  %
                </th>
                <th className="w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-zinc-800">
              {habits.map((habit) => {
                const meta = PILLAR_META[habit.pillar];
                const streak = getHabitStreaks(state, habit.habitId, selectedDate);
                const doneInRange = displayDates.filter((d) =>
                  state.days[d]?.completedHabitIds?.includes(habit.habitId)
                ).length;
                const pct = calcPct(doneInRange, displayDates.length);

                return (
                  <tr key={habit.habitId} className="hover:bg-stone-50/40 dark:hover:bg-zinc-800/20">
                    <td className="py-3 px-4 sticky start-0 bg-white dark:bg-zinc-900 z-10 border-e border-stone-200 dark:border-zinc-800">
                      <div className="text-sm font-medium text-stone-900 dark:text-zinc-100">
                        {lang === 'ar' ? habit.titleAr : habit.titleEn}
                      </div>
                      <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-0.5">
                        <span className={meta.textClass}>
                          {lang === 'ar' ? meta.nameAr : meta.nameEn}
                        </span>
                        {habit.fromMarginNote && (
                          <>
                            <span aria-hidden="true"> · </span>
                            <span>{lang === 'ar' ? 'هامش الجدول' : 'Margin note'}</span>
                          </>
                        )}
                      </div>
                    </td>

                    {displayDates.map((d) => {
                      const checked = Boolean(state.days[d]?.completedHabitIds?.includes(habit.habitId));
                      return (
                        <td key={d} className="py-2 px-1 text-center">
                          <button
                            type="button"
                            onClick={() => toggleHabitForDate(d, habit.habitId)}
                            aria-label={`${habit.titleEn} ${d}`}
                            className={`mx-auto rounded-md flex items-center justify-center transition-colors cursor-pointer ${
                              viewMode === 'week' ? 'w-7 h-7' : 'w-5 h-5'
                            } ${
                              checked
                                ? `${meta.dotClass} text-white`
                                : 'bg-stone-100 dark:bg-zinc-800 hover:bg-stone-200 dark:hover:bg-zinc-700'
                            }`}
                          >
                            {checked && <Check className={viewMode === 'week' ? 'w-3.5 h-3.5' : 'w-3 h-3'} strokeWidth={3} />}
                          </button>
                        </td>
                      );
                    })}

                    <td className="py-3 px-3 text-center font-numeric text-xs font-medium text-stone-900 dark:text-zinc-100 border-s border-stone-200 dark:border-zinc-800">
                      <span className="inline-flex items-center gap-1">
                        {streak.current > 0 && <Flame className="w-3 h-3 text-amber-500" />}
                        {streak.current}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-center font-numeric text-xs text-stone-600 dark:text-zinc-400">
                      {streak.best}
                    </td>
                    <td className="py-3 px-3 text-center font-numeric text-xs font-medium text-stone-800 dark:text-zinc-200">
                      {pct}%
                    </td>
                    <td className="pe-2 text-center">
                      <button
                        type="button"
                        onClick={() => deleteHabit(habit.habitId)}
                        title={t.delete}
                        className="p-1.5 rounded-md text-stone-400 hover:text-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
