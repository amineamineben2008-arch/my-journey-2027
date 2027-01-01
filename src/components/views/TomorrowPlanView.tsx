import React, { useMemo, useState } from 'react';
import { AlertTriangle, Plus, Trash2 } from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';
import { TIME_SLOTS } from '../../data/handwrittenSchedule';
import { PILLAR_META, PRIORITY_LABELS, UI_COPY } from '../../data/i18n';
import { formatDisplayDate, getTomorrowKey } from '../../lib/dateUtils';
import { checkIsDuplicateInRoutine, getEffectiveRoutineVersion } from '../../lib/selectors';
import { getDayOfWeek } from '../../lib/dateUtils';
import { PillarId, Priority, TimeSlotId } from '../../types/journey';

export const TomorrowPlanView: React.FC = () => {
  const {
    state,
    lang,
    selectedDate,
    addTomorrowTask,
    deleteTomorrowTask,
    updateTomorrowNotes,
  } = useJourney();
  const t = UI_COPY[lang];

  const [targetDate, setTargetDate] = useState<string>(() => getTomorrowKey(selectedDate));
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [timeSlot, setTimeSlot] = useState<TimeSlotId>('07_10');
  const [pillar, setPillar] = useState<PillarId>('mental');
  const [priority, setPriority] = useState<Priority>('high');

  const plan = state.tomorrowPlans[targetDate] ?? {
    dateKey: targetDate,
    tasks: [],
    notes: '',
    updatedAt: '',
  };

  const isDuplicate = useMemo(
    () => checkIsDuplicateInRoutine(state, targetDate, title, timeSlot),
    [state, targetDate, title, timeSlot]
  );

  const recurringForTarget = useMemo(() => {
    const version = getEffectiveRoutineVersion(state.routineVersions, targetDate);
    const dow = getDayOfWeek(targetDate);
    return version.items
      .filter((i) => i.dayOfWeek === dow && !i.suspended)
      .sort((a, b) => a.timeSlot.localeCompare(b.timeSlot) || a.order - b.order);
  }, [state.routineVersions, targetDate]);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isDuplicate) return;
    addTomorrowTask(targetDate, {
      title: title.trim(),
      description: description.trim(),
      timeSlot,
      pillar,
      priority,
    });
    setTitle('');
    setDescription('');
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start fade-in-view">
      <div className="xl:col-span-7 space-y-6">
        <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-stone-900 dark:text-zinc-100">
                {t.tomorrowPlanTitle}
              </h2>
              <p className="text-xs text-stone-500 dark:text-zinc-400 mt-1">
                {t.tomorrowPlanDesc}
              </p>
            </div>
            <input
              type="date"
              min="2027-01-01"
              max="2027-12-31"
              value={targetDate}
              onChange={(e) => e.target.value && setTargetDate(e.target.value)}
              className="px-3 py-2 text-sm font-numeric rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 shrink-0"
            />
          </div>

          <form onSubmit={handleAdd} className="space-y-3 pt-2 border-t border-stone-100 dark:border-zinc-800">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={lang === 'ar' ? 'ما المهمة الإضافية التي تريد تجهيزها للغد؟' : 'Extra task to prepare for tomorrow...'}
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
            />
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={t.description}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 resize-none"
            />

            {isDuplicate && (
              <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{t.alreadyInRoutine}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value as TimeSlotId)}
                className="px-3 py-2 text-xs font-numeric rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              >
                {TIME_SLOTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
              <select
                value={pillar}
                onChange={(e) => setPillar(e.target.value as PillarId)}
                className="px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              >
                {(Object.keys(PILLAR_META) as PillarId[]).map((pid) => (
                  <option key={pid} value={pid}>
                    {lang === 'ar' ? PILLAR_META[pid].nameAr : PILLAR_META[pid].nameEn}
                  </option>
                ))}
              </select>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="px-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              >
                {(['high', 'medium', 'low'] as Priority[]).map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABELS[lang][p]}
                  </option>
                ))}
              </select>
              <button
                type="submit"
                disabled={isDuplicate || !title.trim()}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 disabled:opacity-40 text-white text-xs font-medium cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{t.add}</span>
              </button>
            </div>
          </form>
        </section>

        <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              {t.willAppearInPlanner} <span className="font-numeric">{targetDate}</span>
            </h3>
            <span className="text-xs font-numeric text-stone-500">{plan.tasks.length}</span>
          </div>
          {plan.tasks.length === 0 ? (
            <p className="text-xs text-stone-400 dark:text-zinc-500">
              {lang === 'ar'
                ? 'لم تضف مهاماً إضافية لهذا اليوم بعد.'
                : 'No extra planned tasks added for this date yet.'}
            </p>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-zinc-800">
              {plan.tasks.map((tk) => (
                <div key={tk.id} className="py-3 flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-stone-900 dark:text-zinc-100">
                      {tk.title}
                    </div>
                    {tk.description && (
                      <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">{tk.description}</p>
                    )}
                    <div className="text-[11px] text-stone-500 dark:text-zinc-400 mt-1">
                      <span className="font-numeric">{TIME_SLOTS.find((s) => s.id === tk.timeSlot)?.label}</span>
                      <span aria-hidden="true"> · </span>
                      <span className={PILLAR_META[tk.pillar].textClass}>
                        {lang === 'ar' ? PILLAR_META[tk.pillar].nameAr : PILLAR_META[tk.pillar].nameEn}
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span>{PRIORITY_LABELS[lang][tk.priority]}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteTomorrowTask(targetDate, tk.id)}
                    className="p-1.5 text-stone-400 hover:text-rose-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-2.5">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              {t.tomorrowNotes}
            </h3>
            <span className="text-[11px] text-stone-400">{t.saved}</span>
          </div>
          <textarea
            rows={4}
            value={plan.notes}
            onChange={(e) => updateTomorrowNotes(targetDate, e.target.value)}
            placeholder={lang === 'ar' ? 'تذكير أو نية ليوم الغد...' : 'Intention or reminder for tomorrow...'}
            className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 resize-y"
          />
        </section>
      </div>

      {/* Preview of recurring template tasks already scheduled for targetDate */}
      <aside className="xl:col-span-5 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-3">
        <div>
          <h3 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
            {lang === 'ar' ? 'مجدولة تلقائياً من روتينك الأسبوعي' : 'Already Scheduled from Weekly Routine'}
          </h3>
          <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
            {formatDisplayDate(targetDate, lang)}
          </p>
        </div>

        <div className="divide-y divide-stone-100 dark:divide-zinc-800 max-h-[560px] overflow-y-auto">
          {recurringForTarget.map((it) => (
            <div key={it.id} className="py-2.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs font-medium text-stone-800 dark:text-zinc-200 truncate">
                  {lang === 'ar' ? it.titleAr : it.titleEn}
                </div>
                <div className={`text-[10px] ${PILLAR_META[it.pillar].textClass}`}>
                  {lang === 'ar' ? PILLAR_META[it.pillar].nameAr : PILLAR_META[it.pillar].nameEn}
                </div>
              </div>
              <span className="text-[11px] font-numeric text-stone-500 dark:text-zinc-400 shrink-0">
                {TIME_SLOTS.find((s) => s.id === it.timeSlot)?.shortLabel}
              </span>
            </div>
          ))}
        </div>
      </aside>
    </div>
  );
};
