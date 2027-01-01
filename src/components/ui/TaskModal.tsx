import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { TIME_SLOTS } from '../../data/handwrittenSchedule';
import { PILLAR_META, PRIORITY_LABELS, UI_COPY } from '../../data/i18n';
import {
  EditScope,
  Language,
  PillarId,
  Priority,
  ResolvedTask,
  TimeSlotId,
} from '../../types/journey';

interface TaskModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  lang: Language;
  initialDate: string;
  defaultTimeSlot?: TimeSlotId;
  defaultPillar?: PillarId;
  task?: ResolvedTask | null;
  onClose: () => void;
  onCreate?: (payload: {
    title: string;
    description: string;
    timeSlot: TimeSlotId;
    pillar: PillarId;
    priority: Priority;
  }) => void;
  onEdit?: (
    task: ResolvedTask,
    payload: {
      titleAr: string;
      titleEn: string;
      descriptionAr: string;
      descriptionEn: string;
      timeSlot: TimeSlotId;
      pillar: PillarId;
      priority: Priority;
    },
    scope: EditScope
  ) => void;
}

export const TaskModal: React.FC<TaskModalProps> = ({
  open,
  mode,
  lang,
  initialDate,
  defaultTimeSlot = '07_10',
  defaultPillar = 'mental',
  task,
  onClose,
  onCreate,
  onEdit,
}) => {
  const t = UI_COPY[lang];
  const [titleAr, setTitleAr] = useState('');
  const [titleEn, setTitleEn] = useState('');
  const [descriptionAr, setDescriptionAr] = useState('');
  const [descriptionEn, setDescriptionEn] = useState('');
  const [timeSlot, setTimeSlot] = useState<TimeSlotId>(defaultTimeSlot);
  const [pillar, setPillar] = useState<PillarId>(defaultPillar);
  const [priority, setPriority] = useState<Priority>('medium');
  const [scope, setScope] = useState<EditScope>('occurrence');

  useEffect(() => {
    if (!open) return;
    if (mode === 'edit' && task) {
      setTitleAr(task.titleAr);
      setTitleEn(task.titleEn);
      setDescriptionAr(task.descriptionAr);
      setDescriptionEn(task.descriptionEn);
      setTimeSlot(task.timeSlot);
      setPillar(task.pillar);
      setPriority(task.priority);
      setScope(task.source === 'template' ? 'occurrence' : 'occurrence');
    } else {
      setTitleAr('');
      setTitleEn('');
      setDescriptionAr('');
      setDescriptionEn('');
      setTimeSlot(defaultTimeSlot);
      setPillar(defaultPillar);
      setPriority('medium');
      setScope('occurrence');
    }
  }, [open, mode, task, defaultTimeSlot, defaultPillar]);

  if (!open) return null;

  const isTemplateEdit = mode === 'edit' && task?.source === 'template';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const activeTitle = lang === 'ar' ? titleAr.trim() || titleEn.trim() : titleEn.trim() || titleAr.trim();
    if (!activeTitle) return;

    if (mode === 'create' && onCreate) {
      onCreate({
        title: activeTitle,
        description: (lang === 'ar' ? descriptionAr : descriptionEn).trim(),
        timeSlot,
        pillar,
        priority,
      });
    } else if (mode === 'edit' && task && onEdit) {
      onEdit(
        task,
        {
          titleAr: titleAr.trim() || activeTitle,
          titleEn: titleEn.trim() || activeTitle,
          descriptionAr: descriptionAr.trim(),
          descriptionEn: descriptionEn.trim(),
          timeSlot,
          pillar,
          priority,
        },
        scope
      );
    }
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 shadow-xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-zinc-800">
          <div>
            <h2 className="text-base font-semibold text-stone-900 dark:text-zinc-100">
              {mode === 'create' ? t.newTask : t.edit}
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400 font-numeric mt-0.5">
              {initialDate}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {mode === 'create' ? (
            <>
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1.5">
                  {t.title}
                </label>
                <input
                  type="text"
                  required
                  value={lang === 'ar' ? titleAr : titleEn}
                  onChange={(e) =>
                    lang === 'ar' ? setTitleAr(e.target.value) : setTitleEn(e.target.value)
                  }
                  placeholder={lang === 'ar' ? 'مثال: مراجعة فصل التحليل الرياضي' : 'e.g. Review Linear Algebra Chapter 3'}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1.5">
                  {t.description}
                </label>
                <textarea
                  rows={2}
                  value={lang === 'ar' ? descriptionAr : descriptionEn}
                  onChange={(e) =>
                    lang === 'ar'
                      ? setDescriptionAr(e.target.value)
                      : setDescriptionEn(e.target.value)
                  }
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 resize-none"
                />
              </div>
            </>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1.5">
                    {lang === 'ar' ? 'العنوان بالعربية' : 'Arabic Title'}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={titleAr}
                    onChange={(e) => setTitleAr(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1.5">
                    {lang === 'ar' ? 'العنوان بالإنجليزية' : 'English Title'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={titleEn}
                    onChange={(e) => setTitleEn(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1.5">
                  {t.description}
                </label>
                <textarea
                  rows={2}
                  value={lang === 'ar' ? descriptionAr : descriptionEn}
                  onChange={(e) =>
                    lang === 'ar'
                      ? setDescriptionAr(e.target.value)
                      : setDescriptionEn(e.target.value)
                  }
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/30 resize-none"
                />
              </div>
            </>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1.5">
                {t.timeSlot}
              </label>
              <select
                value={timeSlot}
                onChange={(e) => setTimeSlot(e.target.value as TimeSlotId)}
                className="w-full px-3 py-2 text-sm font-numeric rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              >
                {TIME_SLOTS.map((slot) => (
                  <option key={slot.id} value={slot.id}>
                    {slot.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1.5">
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
            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1.5">
                {t.priority}
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              >
                {(['high', 'medium', 'low'] as Priority[]).map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_LABELS[lang][p]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isTemplateEdit && (
            <div className="pt-3 border-t border-stone-200 dark:border-zinc-800 space-y-2">
              <p className="text-xs font-medium text-stone-700 dark:text-zinc-300">
                {t.editScopeTitle}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {(
                  [
                    { id: 'occurrence', label: t.scopeOccurrence, desc: t.scopeOccurrenceDesc },
                    { id: 'day', label: t.scopeDay, desc: t.scopeDayDesc },
                    { id: 'future', label: t.scopeFuture, desc: t.scopeFutureDesc },
                    { id: 'template', label: t.scopeTemplate, desc: t.scopeTemplateDesc },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setScope(opt.id)}
                    className={`text-start p-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                      scope === opt.id
                        ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/30 text-stone-900 dark:text-zinc-100'
                        : 'border-stone-200 dark:border-zinc-800 text-stone-600 dark:text-zinc-400 hover:bg-stone-50 dark:hover:bg-zinc-800/50'
                    }`}
                  >
                    <div className="font-medium">{opt.label}</div>
                    <div className="text-[11px] opacity-80 mt-0.5 leading-snug">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200 dark:border-zinc-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium rounded-lg border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
            >
              {t.cancel}
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white transition-colors cursor-pointer"
            >
              {t.save}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
