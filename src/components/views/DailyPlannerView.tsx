import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Edit3,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';
import { TIME_SLOTS } from '../../data/handwrittenSchedule';
import { DAY_NAMES, PILLAR_META, PRIORITY_LABELS, SLOT_BG_STYLES, UI_COPY } from '../../data/i18n';
import { getDailyStats, getEffectiveRoutineVersion } from '../../lib/selectors';
import { PillarId, ResolvedTask, TimeSlotId } from '../../types/journey';
import { ProgressBar } from '../ui/ProgressBar';
import { TaskModal } from '../ui/TaskModal';

export const DailyPlannerView: React.FC = () => {
  const {
    state,
    lang,
    selectedDate,
    setSelectedDate,
    toggleTaskCompletion,
    addCustomTask,
    editResolvedTask,
    skipTaskForDay,
    restoreSkippedTask,
    deleteTask,
  } = useJourney();
  const t = UI_COPY[lang];

  const [pillarFilter, setPillarFilter] = useState<'all' | PillarId>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [defaultSlot, setDefaultSlot] = useState<TimeSlotId>('07_10');
  const [editingTask, setEditingTask] = useState<ResolvedTask | null>(null);

  const daily = useMemo(() => getDailyStats(state, selectedDate, lang), [state, selectedDate, lang]);
  const activeVersion = useMemo(
    () => getEffectiveRoutineVersion(state.routineVersions, selectedDate),
    [state.routineVersions, selectedDate]
  );

  const filteredTasks = useMemo(
    () =>
      pillarFilter === 'all'
        ? daily.tasks
        : daily.tasks.filter((tk) => tk.pillar === pillarFilter),
    [daily.tasks, pillarFilter]
  );

  const completedTasks = filteredTasks.filter((tk) => tk.completed);
  const dayRec = state.days[selectedDate];
  const skippedItems = useMemo(() => {
    const ids = dayRec?.skippedIds ?? [];
    return activeVersion.items.filter((i) => ids.includes(i.id));
  }, [activeVersion.items, dayRec?.skippedIds]);

  const deletedHistory = dayRec?.deletedHistory ?? [];

  const openAddForSlot = (slot: TimeSlotId) => {
    setModalMode('create');
    setEditingTask(null);
    setDefaultSlot(slot);
    setModalOpen(true);
  };

  const openEditTask = (task: ResolvedTask) => {
    setModalMode('edit');
    setEditingTask(task);
    setDefaultSlot(task.timeSlot);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6 fade-in-view">
      {/* Date & Progress Header Bar */}
      <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3 flex-wrap">
            <input
              type="date"
              min="2027-01-01"
              max="2027-12-31"
              value={selectedDate}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="px-3 py-2 text-sm font-numeric rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
            />
            <div className="text-sm text-stone-600 dark:text-zinc-400 font-numeric">
              {daily.overall.completed}/{daily.overall.total} · {daily.overall.percentage}%
            </div>
          </div>

          {/* Interactive Pillar Filter Segmented Control */}
          <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-zinc-950 rounded-lg overflow-x-auto max-w-full">
            <button
              type="button"
              onClick={() => setPillarFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                pillarFilter === 'all'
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
                onClick={() => setPillarFilter(pid)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  pillarFilter === pid
                    ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-xs'
                    : 'text-stone-600 dark:text-zinc-400'
                }`}
              >
                {lang === 'ar' ? PILLAR_META[pid].nameAr : PILLAR_META[pid].nameEn}
              </button>
            ))}
          </div>
        </div>

        <ProgressBar value={daily.overall.percentage} heightClass="h-1.5" />
      </section>

      {/* Time Periods List */}
      <div className="space-y-4">
        {TIME_SLOTS.map((slot) => {
          const slotTasks = filteredTasks.filter((tk) => tk.timeSlot === slot.id);
          const stat = daily.bySlot[slot.id];

          return (
            <section
              key={slot.id}
              className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 overflow-hidden"
            >
              <div className={`flex items-center justify-between px-5 py-3 border-b border-stone-200 dark:border-zinc-800 ${SLOT_BG_STYLES[slot.id]}`}>
                <div className="flex items-center gap-3">
                  <span className="font-numeric text-sm font-semibold text-stone-900 dark:text-zinc-100">
                    {slot.label}
                  </span>
                  <span className="text-xs text-stone-500 dark:text-zinc-400 font-numeric">
                    {stat.completed}/{stat.total} · {stat.percentage}%
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => openAddForSlot(slot.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t.addTask}</span>
                </button>
              </div>

              <div className="divide-y divide-stone-100 dark:divide-zinc-800">
                {slotTasks.length === 0 ? (
                  <p className="px-5 py-5 text-xs text-stone-400 dark:text-zinc-500">
                    {t.noTasksInSlot}
                  </p>
                ) : (
                  slotTasks.map((task) => {
                    const meta = PILLAR_META[task.pillar];
                    return (
                      <div
                        key={task.id}
                        className="px-5 py-3.5 flex items-start justify-between gap-4 hover:bg-stone-50/50 dark:hover:bg-zinc-800/30 transition-colors"
                      >
                        <div className="flex items-start gap-3 min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => toggleTaskCompletion(selectedDate, task.id)}
                            aria-label={task.completed ? t.markIncomplete : t.markCompleted}
                            className={`mt-0.5 w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors cursor-pointer ${
                              task.completed
                                ? 'bg-emerald-700 border-emerald-700 text-white'
                                : 'border-stone-300 dark:border-zinc-600 hover:border-emerald-600'
                            }`}
                          >
                            {task.completed && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
                          </button>

                          <div className="min-w-0 flex-1">
                            <div
                              className={`text-sm font-medium ${
                                task.completed
                                  ? 'line-through text-stone-400 dark:text-zinc-500'
                                  : 'text-stone-900 dark:text-zinc-100'
                              }`}
                            >
                              {task.displayTitle}
                            </div>
                            {task.displayDescription && (
                              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5 leading-relaxed">
                                {task.displayDescription}
                              </p>
                            )}
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-stone-500 dark:text-zinc-400 mt-1">
                              <span className={meta.textClass}>
                                {lang === 'ar' ? meta.nameAr : meta.nameEn}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{PRIORITY_LABELS[lang][task.priority]}</span>
                              {task.isRepeatedFromSlash && task.repeatedFromDay !== undefined && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>
                                    {t.repeatedFrom} {DAY_NAMES[lang][task.repeatedFromDay]}
                                  </span>
                                </>
                              )}
                              {task.source === 'tomorrow_plan' && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span>{t.tomorrowPlanTitle}</span>
                                </>
                              )}
                              {task.needsConfirmation && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-400">
                                    <AlertCircle className="w-3 h-3" />
                                    {t.needsVerify}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => openEditTask(task)}
                            title={t.edit}
                            className="p-2 rounded-lg text-stone-400 hover:text-stone-800 dark:hover:text-zinc-100 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              task.source === 'template' && !task.completed
                                ? skipTaskForDay(selectedDate, task.id)
                                : deleteTask(selectedDate, task)
                            }
                            title={task.source === 'template' ? t.skipToday : t.delete}
                            className="p-2 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          );
        })}
      </div>

      {/* Completed Tasks Section */}
      <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-3">
        <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
          {t.completedSection} <span className="font-numeric text-stone-500">({completedTasks.length})</span>
        </h2>
        {completedTasks.length === 0 ? (
          <p className="text-xs text-stone-500 dark:text-zinc-400">{t.noCompletedYet}</p>
        ) : (
          <div className="divide-y divide-stone-100 dark:divide-zinc-800">
            {completedTasks.map((tk) => (
              <div key={tk.id} className="py-2 flex items-center justify-between gap-3 text-sm">
                <span className="text-stone-600 dark:text-zinc-300 line-through">{tk.displayTitle}</span>
                <span className="text-xs text-stone-400 dark:text-zinc-500 font-numeric shrink-0">
                  {TIME_SLOTS.find((s) => s.id === tk.timeSlot)?.shortLabel}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Skipped Exceptions (Restore today) */}
      {skippedItems.length > 0 && (
        <section className="rounded-xl bg-stone-100/70 dark:bg-zinc-900/60 border border-stone-200 dark:border-zinc-800 p-5 space-y-2.5">
          <h3 className="text-xs font-semibold text-stone-700 dark:text-zinc-300">
            {lang === 'ar' ? 'مهام تم تخطيها اليوم فقط' : 'Tasks Skipped for Today'}
          </h3>
          <div className="space-y-1.5">
            {skippedItems.map((it) => (
              <div key={it.id} className="flex items-center justify-between gap-3 text-xs">
                <span className="text-stone-600 dark:text-zinc-400">
                  {lang === 'ar' ? it.titleAr : it.titleEn}
                </span>
                <button
                  type="button"
                  onClick={() => restoreSkippedTask(selectedDate, it.id)}
                  className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t.restore}</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Preserved Historical Records after deletion */}
      {deletedHistory.length > 0 && (
        <section className="rounded-xl bg-stone-50 dark:bg-zinc-950 border border-stone-200 dark:border-zinc-800 p-4 space-y-2">
          <p className="text-xs text-stone-500 dark:text-zinc-400">{t.archiveHistoryNote}</p>
          <div className="space-y-1">
            {deletedHistory.map((h) => (
              <div key={`${h.id}_${h.deletedAt}`} className="text-xs text-stone-600 dark:text-zinc-400">
                {h.title} · <span className="font-numeric">{h.dateKey}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <TaskModal
        open={modalOpen}
        mode={modalMode}
        lang={lang}
        initialDate={selectedDate}
        defaultTimeSlot={defaultSlot}
        task={editingTask}
        onClose={() => setModalOpen(false)}
        onCreate={(payload) => addCustomTask(selectedDate, payload)}
        onEdit={(task, payload, scope) => editResolvedTask(selectedDate, task, payload, scope)}
      />
    </div>
  );
};
