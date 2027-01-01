import React, { useMemo, useState } from 'react';
import { Check, Circle, Plus, Trash2 } from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';
import { TIME_SLOTS } from '../../data/handwrittenSchedule';
import { PILLAR_META, UI_COPY } from '../../data/i18n';
import {
  getDailyStats,
  getGoalStats,
  getHabitStreaks,
  getOverallHabitConsistency,
  getWeeklyStats,
} from '../../lib/selectors';
import { PillarId, Priority, TimeSlotId } from '../../types/journey';
import { ProgressBar } from '../ui/ProgressBar';

interface PillarViewProps {
  pillarId: PillarId;
}

export const PillarView: React.FC<PillarViewProps> = ({ pillarId }) => {
  const {
    state,
    lang,
    selectedDate,
    toggleTaskCompletion,
    addCustomTask,
    toggleHabitForDate,
    updatePillarNotes,
    addPillarGoal,
    togglePillarGoal,
    deletePillarGoal,
  } = useJourney();
  const t = UI_COPY[lang];
  const meta = PILLAR_META[pillarId];

  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskSlot, setNewTaskSlot] = useState<TimeSlotId>('07_10');
  const [newTaskPriority, setNewTaskPriority] = useState<Priority>('medium');
  const [newGoalTitle, setNewGoalTitle] = useState('');

  const daily = useMemo(() => getDailyStats(state, selectedDate, lang), [state, selectedDate, lang]);
  const weekly = useMemo(() => getWeeklyStats(state, selectedDate, lang), [state, selectedDate, lang]);
  const habitConsistency = useMemo(
    () => getOverallHabitConsistency(state, weekly.dates, pillarId),
    [state, weekly.dates, pillarId]
  );
  const goalStats = useMemo(() => getGoalStats(state, pillarId), [state, pillarId]);

  const pillarTasks = useMemo(
    () => daily.tasks.filter((tk) => tk.pillar === pillarId),
    [daily.tasks, pillarId]
  );
  const pillarHabits = useMemo(
    () => Object.values(state.habits).filter((h) => !h.archived && h.pillar === pillarId),
    [state.habits, pillarId]
  );
  const pillarNote = state.pillarNotes[pillarId];
  const completedHabitSet = new Set(state.days[selectedDate]?.completedHabitIds ?? []);

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    addCustomTask(selectedDate, {
      title: newTaskTitle.trim(),
      description: '',
      timeSlot: newTaskSlot,
      pillar: pillarId,
      priority: newTaskPriority,
    });
    setNewTaskTitle('');
  };

  const handleAddGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGoalTitle.trim()) return;
    addPillarGoal(pillarId, newGoalTitle.trim());
    setNewGoalTitle('');
  };

  return (
    <div className="space-y-6 fade-in-view">
      {/* Header Summary with pillar-specific architectural background */}
      <section className="relative overflow-hidden rounded-2xl border border-stone-200/80 dark:border-zinc-800 p-6 sm:p-8 shadow-xs">
        <img
          src={meta.bgImage}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none opacity-40 dark:opacity-30"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-white/92 via-white/82 to-white/70 dark:from-zinc-950/92 dark:via-zinc-900/84 dark:to-zinc-900/72 pointer-events-none"
        />
        <div className="relative z-10 space-y-5">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <h2 className={`text-xl sm:text-2xl font-semibold ${meta.textClass}`}>
                {lang === 'ar' ? meta.nameAr : meta.nameEn}
              </h2>
              <p className="text-sm text-stone-700 dark:text-zinc-300">
                {lang === 'ar' ? meta.descAr : meta.descEn}
              </p>
            </div>
            <div className="grid grid-cols-3 gap-6 shrink-0">
              <div>
                <div className="text-xs text-stone-600 dark:text-zinc-400">{t.dailyProgress}</div>
                <div className="text-2xl font-semibold font-numeric text-stone-950 dark:text-zinc-50">
                  {daily.byPillar[pillarId].percentage}%
                </div>
              </div>
              <div>
                <div className="text-xs text-stone-600 dark:text-zinc-400">{t.weeklyProgress}</div>
                <div className="text-2xl font-semibold font-numeric text-stone-950 dark:text-zinc-50">
                  {weekly.byPillar[pillarId].percentage}%
                </div>
              </div>
              <div>
                <div className="text-xs text-stone-600 dark:text-zinc-400">{t.consistency}</div>
                <div className="text-2xl font-semibold font-numeric text-stone-950 dark:text-zinc-50">
                  {habitConsistency}%
                </div>
              </div>
            </div>
          </div>
          <ProgressBar
            value={daily.byPillar[pillarId].percentage}
            barClass={meta.barClass}
            heightClass="h-2"
          />
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Tasks for this pillar */}
        <section className="xl:col-span-7 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              {t.tasks} · <span className="font-numeric">{selectedDate}</span>
            </h3>
            <span className="text-xs text-stone-500 dark:text-zinc-400 font-numeric">
              {daily.byPillar[pillarId].completed}/{daily.byPillar[pillarId].total}
            </span>
          </div>

          <form onSubmit={handleAddTask} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              placeholder={lang === 'ar' ? 'إضافة مهمة جديدة في هذا الجانب...' : 'Add a task for this pillar...'}
              className="flex-1 px-3.5 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
            />
            <select
              value={newTaskSlot}
              onChange={(e) => setNewTaskSlot(e.target.value as TimeSlotId)}
              className="px-2.5 py-2 text-xs font-numeric rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
            >
              {TIME_SLOTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.shortLabel}
                </option>
              ))}
            </select>
            <select
              value={newTaskPriority}
              onChange={(e) => setNewTaskPriority(e.target.value as Priority)}
              className="px-2.5 py-2 text-xs rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
            >
              <option value="high">{lang === 'ar' ? 'عالية' : 'High'}</option>
              <option value="medium">{lang === 'ar' ? 'متوسطة' : 'Medium'}</option>
              <option value="low">{lang === 'ar' ? 'منخفضة' : 'Low'}</option>
            </select>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white transition-colors cursor-pointer shrink-0"
            >
              {t.add}
            </button>
          </form>

          <div className="divide-y divide-stone-100 dark:divide-zinc-800">
            {pillarTasks.length === 0 ? (
              <p className="py-6 text-xs text-stone-400 dark:text-zinc-500">
                {t.noTasksInSlot}
              </p>
            ) : (
              pillarTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => toggleTaskCompletion(selectedDate, task.id)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-start hover:bg-stone-50/50 dark:hover:bg-zinc-800/30 px-2 rounded-lg transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                        task.completed
                          ? `${meta.dotClass} border-transparent text-white`
                          : 'border-stone-300 dark:border-zinc-600'
                      }`}
                    >
                      {task.completed && <Check className="w-3 h-3" strokeWidth={3} />}
                    </span>
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-medium truncate ${
                          task.completed
                            ? 'line-through text-stone-400 dark:text-zinc-500'
                            : 'text-stone-900 dark:text-zinc-100'
                        }`}
                      >
                        {task.displayTitle}
                      </div>
                      {task.displayDescription && (
                        <div className="text-xs text-stone-500 dark:text-zinc-400 truncate">
                          {task.displayDescription}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="text-xs font-numeric text-stone-500 dark:text-zinc-400 shrink-0">
                    {TIME_SLOTS.find((s) => s.id === task.timeSlot)?.shortLabel}
                  </span>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Right column: Habits, Goals, Notes */}
        <div className="xl:col-span-5 space-y-6">
          <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-3">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              {t.habits}
            </h3>
            {pillarHabits.length === 0 ? (
              <p className="text-xs text-stone-400 dark:text-zinc-500">{t.noHabitsYet}</p>
            ) : (
              <div className="space-y-1.5">
                {pillarHabits.map((h) => {
                  const checked = completedHabitSet.has(h.habitId);
                  const streak = getHabitStreaks(state, h.habitId, selectedDate);
                  return (
                    <button
                      key={h.habitId}
                      type="button"
                      onClick={() => toggleHabitForDate(selectedDate, h.habitId)}
                      className="w-full flex items-center justify-between gap-3 py-2 px-2 rounded-lg hover:bg-stone-50 dark:hover:bg-zinc-800/40 cursor-pointer text-start"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {checked ? (
                          <span className={`w-4 h-4 rounded-full ${meta.dotClass} text-white flex items-center justify-center shrink-0`}>
                            <Check className="w-2.5 h-2.5" strokeWidth={3} />
                          </span>
                        ) : (
                          <Circle className="w-4 h-4 text-stone-300 dark:text-zinc-600 shrink-0" />
                        )}
                        <span className={`text-sm truncate ${checked ? 'line-through text-stone-400' : 'text-stone-800 dark:text-zinc-200'}`}>
                          {lang === 'ar' ? h.titleAr : h.titleEn}
                        </span>
                      </div>
                      <span className="text-[11px] font-numeric text-stone-500 shrink-0">
                        {streak.current}d
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </section>

          <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                {t.goals}
              </h3>
              <span className="text-xs font-numeric text-stone-500 dark:text-zinc-400">
                {goalStats.completed}/{goalStats.total} · {goalStats.percentage}%
              </span>
            </div>
            <form onSubmit={handleAddGoal} className="flex gap-2">
              <input
                type="text"
                value={newGoalTitle}
                onChange={(e) => setNewGoalTitle(e.target.value)}
                placeholder={lang === 'ar' ? 'هدف طويل المدى...' : 'Long-term goal...'}
                className="flex-1 px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-lg bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 text-xs font-medium cursor-pointer shrink-0 inline-flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                {t.add}
              </button>
            </form>
            <div className="space-y-1.5">
              {pillarNote.goals.map((g) => (
                <div
                  key={g.id}
                  className="flex items-center justify-between gap-2 py-2 px-2 rounded-lg hover:bg-stone-50 dark:hover:bg-zinc-800/40"
                >
                  <button
                    type="button"
                    onClick={() => togglePillarGoal(pillarId, g.id)}
                    className="flex items-center gap-2.5 text-start flex-1 min-w-0 cursor-pointer"
                  >
                    <span
                      className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                        g.completed
                          ? `${meta.dotClass} border-transparent text-white`
                          : 'border-stone-300 dark:border-zinc-600'
                      }`}
                    >
                      {g.completed && <Check className="w-3 h-3" strokeWidth={3} />}
                    </span>
                    <span
                      className={`text-sm ${
                        g.completed ? 'line-through text-stone-400' : 'text-stone-800 dark:text-zinc-200'
                      }`}
                    >
                      {g.title}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePillarGoal(pillarId, g.id)}
                    className="p-1 text-stone-400 hover:text-rose-600 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                {t.notes}
              </h3>
              <span className="text-[11px] text-stone-400 dark:text-zinc-500">{t.saved}</span>
            </div>
            <textarea
              rows={6}
              value={pillarNote.notes}
              onChange={(e) => updatePillarNotes(pillarId, e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'اكتب أفكارك وخططك وملاحظاتك الخاصة بهذا الجانب...'
                  : 'Write your reflections, plans, and notes for this pillar...'
              }
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 resize-y leading-relaxed"
            />
          </section>
        </div>
      </div>
    </div>
  );
};
