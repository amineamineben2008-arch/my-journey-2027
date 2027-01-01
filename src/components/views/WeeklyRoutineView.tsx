import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Edit3,
  History,
  Image as ImageIcon,
  PauseCircle,
  PlayCircle,
  Plus,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';
import { HANDWRITTEN_IMAGE_PATH, TIME_SLOTS } from '../../data/handwrittenSchedule';
import { DAY_NAMES, PILLAR_META, PRIORITY_LABELS, SLOT_BG_STYLES, UI_COPY } from '../../data/i18n';
import { getEffectiveRoutineVersion } from '../../lib/selectors';
import { PillarId, Priority, RoutineItem, TimeSlotId } from '../../types/journey';

export const WeeklyRoutineView: React.FC = () => {
  const {
    state,
    lang,
    selectedDate,
    addRoutineItem,
    updateRoutineItem,
    toggleSuspendRoutineItem,
    removeRoutineItem,
    restoreRoutineVersion,
  } = useJourney();
  const t = UI_COPY[lang];

  const [showPhoto, setShowPhoto] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [editingItem, setEditingItem] = useState<RoutineItem | null>(null);
  const [addingSlot, setAddingSlot] = useState<{ day: number; slot: TimeSlotId } | null>(null);
  const [editScope, setEditScope] = useState<'template' | 'future'>('template');
  const [imgError, setImgError] = useState(false);

  // Add/Edit form state
  const [fTitleAr, setFTitleAr] = useState('');
  const [fTitleEn, setFTitleEn] = useState('');
  const [fDescAr, setFDescAr] = useState('');
  const [fDescEn, setFDescEn] = useState('');
  const [fPillar, setFPillar] = useState<PillarId>('mental');
  const [fPriority, setFPriority] = useState<Priority>('medium');
  const [fSlot, setFSlot] = useState<TimeSlotId>('07_10');
  const [fDay, setFDay] = useState<number>(0);

  const activeVersion = useMemo(
    () => getEffectiveRoutineVersion(state.routineVersions, selectedDate),
    [state.routineVersions, selectedDate]
  );

  const openEditModal = (item: RoutineItem) => {
    setEditingItem(item);
    setFTitleAr(item.titleAr);
    setFTitleEn(item.titleEn);
    setFDescAr(item.descriptionAr);
    setFDescEn(item.descriptionEn);
    setFPillar(item.pillar);
    setFPriority(item.priority);
    setFSlot(item.timeSlot);
    setFDay(item.dayOfWeek);
    setEditScope('template');
  };

  const openAddModal = (day: number, slot: TimeSlotId) => {
    setAddingSlot({ day, slot });
    setFTitleAr('');
    setFTitleEn('');
    setFDescAr('');
    setFDescEn('');
    setFPillar('mental');
    setFPriority('medium');
    setFSlot(slot);
    setFDay(day);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingItem) return;
    updateRoutineItem(
      {
        ...editingItem,
        titleAr: fTitleAr.trim() || fTitleEn.trim(),
        titleEn: fTitleEn.trim() || fTitleAr.trim(),
        descriptionAr: fDescAr.trim(),
        descriptionEn: fDescEn.trim(),
        pillar: fPillar,
        priority: fPriority,
        timeSlot: fSlot,
        dayOfWeek: fDay,
      },
      editScope,
      editScope === 'future' ? selectedDate : undefined
    );
    setEditingItem(null);
  };

  const handleSaveAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const titleFallback = fTitleAr.trim() || fTitleEn.trim();
    if (!titleFallback) return;
    addRoutineItem({
      dayOfWeek: fDay,
      timeSlot: fSlot,
      titleAr: fTitleAr.trim() || titleFallback,
      titleEn: fTitleEn.trim() || titleFallback,
      descriptionAr: fDescAr.trim(),
      descriptionEn: fDescEn.trim(),
      pillar: fPillar,
      priority: fPriority,
      suspended: false,
    });
    setAddingSlot(null);
  };

  return (
    <div className="space-y-6 fade-in-view">
      {/* Header Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <p className="text-xs text-stone-500 dark:text-zinc-400">
            {t.activeTemplate}: <span className="font-medium text-stone-800 dark:text-zinc-200">{activeVersion.label}</span>
            <span aria-hidden="true"> · </span>
            <span className="font-numeric">{activeVersion.effectiveFrom}</span>
          </p>
          <p className="text-xs text-stone-600 dark:text-zinc-400 leading-relaxed">
            {t.handwrittenHint}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowPhoto((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              showPhoto
                ? 'bg-emerald-700 text-white border-emerald-700'
                : 'border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800'
            }`}
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{showPhoto ? t.hidePhoto : t.viewPhoto}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowHistory((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors cursor-pointer whitespace-nowrap ${
              showHistory
                ? 'bg-stone-900 dark:bg-zinc-100 text-white dark:text-zinc-900 border-transparent'
                : 'border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-100 dark:hover:bg-zinc-800'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>{t.versionHistory}</span>
          </button>
        </div>
      </div>

      {/* Original Handwritten Reference Photo Panel */}
      {showPhoto && (
        <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 overflow-hidden">
          <div className="flex items-center justify-between px-5 py-3 border-b border-stone-200 dark:border-zinc-800">
            <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              {t.handwrittenTitle}
            </h2>
            <button
              type="button"
              onClick={() => setShowPhoto(false)}
              className="p-1.5 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-4 bg-stone-100/70 dark:bg-zinc-950/60 flex justify-center">
            {!imgError ? (
              <img
                src={HANDWRITTEN_IMAGE_PATH}
                alt={t.handwrittenTitle}
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="max-h-[520px] w-auto rounded-lg object-contain border border-stone-200 dark:border-zinc-800"
              />
            ) : (
              <div className="py-12 px-6 text-center text-sm text-stone-500 dark:text-zinc-400">
                {t.handwrittenTitle}
              </div>
            )}
          </div>
        </section>
      )}

      {/* Version History Panel */}
      {showHistory && (
        <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-5 space-y-3">
          <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
            {t.versionHistory}
          </h2>
          <div className="divide-y divide-stone-100 dark:divide-zinc-800">
            {[...state.routineVersions]
              .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom))
              .map((ver) => {
                const isActive = ver.versionId === activeVersion.versionId;
                return (
                  <div
                    key={ver.versionId}
                    className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-sm font-medium text-stone-900 dark:text-zinc-100">
                        {ver.label}
                        {isActive && (
                          <span className="ms-2 text-xs font-normal text-emerald-700 dark:text-emerald-400">
                            · {t.activeTemplate}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-stone-500 dark:text-zinc-400 font-numeric mt-0.5">
                        {ver.effectiveFrom} · {ver.items.length} {t.tasks}
                      </div>
                    </div>
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => restoreRoutineVersion(ver.versionId)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 hover:bg-stone-50 dark:hover:bg-zinc-800 cursor-pointer shrink-0"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{t.restoreVersion}</span>
                      </button>
                    )}
                  </div>
                );
              })}
          </div>
        </section>
      )}

      {/* Left-Margin Handwritten Note Callout (no thick left border!) */}
      <div className="rounded-xl bg-stone-100/80 dark:bg-zinc-900/80 border border-stone-200 dark:border-zinc-800 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div className="text-xs text-stone-600 dark:text-zinc-400">
          <span className="font-medium text-stone-900 dark:text-zinc-100">{t.marginNoteLabel}:</span>{' '}
          <span>{t.marginNoteValue}</span>
        </div>
        <span className="text-xs font-numeric text-stone-500 dark:text-zinc-500 shrink-0">
          18:00–19:00 · {lang === 'ar' ? 'مشي + حديث مع عائلة' : 'Walking + Family'}
        </span>
      </div>

      {/* Master 7 Days × 6 Time Periods Timetable */}
      <div className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1040px] border-collapse">
            <thead>
              <tr className="bg-stone-50 dark:bg-zinc-950/60 border-b border-stone-200 dark:border-zinc-800">
                <th className="py-3 px-4 text-start text-xs font-semibold text-stone-700 dark:text-zinc-300 w-28 sticky start-0 bg-stone-50 dark:bg-zinc-950/90 z-10 border-e border-stone-200 dark:border-zinc-800">
                  {t.daysOfWeekLabel}
                </th>
                {TIME_SLOTS.map((slot) => (
                  <th
                    key={slot.id}
                    className={`py-3 px-3 text-start text-xs font-semibold font-numeric text-stone-800 dark:text-zinc-200 border-e last:border-e-0 border-stone-200 dark:border-zinc-800 min-w-[165px] ${SLOT_BG_STYLES[slot.id]}`}
                  >
                    {slot.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-200 dark:divide-zinc-800">
              {[0, 1, 2, 3, 4, 5, 6].map((dayIdx) => (
                <tr key={dayIdx} className="align-top hover:bg-stone-50/40 dark:hover:bg-zinc-800/20">
                  <td className="py-3.5 px-4 text-sm font-semibold text-stone-900 dark:text-zinc-100 sticky start-0 bg-white dark:bg-zinc-900 z-10 border-e border-stone-200 dark:border-zinc-800">
                    {DAY_NAMES[lang][dayIdx]}
                  </td>
                  {TIME_SLOTS.map((slot) => {
                    const cellItems = activeVersion.items
                      .filter((i) => i.dayOfWeek === dayIdx && i.timeSlot === slot.id)
                      .sort((a, b) => a.order - b.order);

                    return (
                      <td
                        key={slot.id}
                        className="p-2.5 border-e last:border-e-0 border-stone-200 dark:border-zinc-800 align-top group/cell"
                      >
                        <div className="space-y-1.5">
                          {cellItems.map((item) => {
                            const meta = PILLAR_META[item.pillar];
                            return (
                              <div
                                key={item.id}
                                className={`rounded-lg p-2.5 border transition-colors ${
                                  item.suspended
                                    ? 'bg-stone-100/70 dark:bg-zinc-800/30 border-dashed border-stone-300 dark:border-zinc-700 opacity-60'
                                    : `${meta.softBg} ${meta.borderClass} hover:brightness-97 dark:hover:brightness-110`
                                }`}
                              >
                                <div className="flex items-start justify-between gap-1">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(item)}
                                    className="text-start text-xs font-medium text-stone-900 dark:text-zinc-100 leading-snug hover:text-emerald-700 dark:hover:text-emerald-400 cursor-pointer"
                                  >
                                    {lang === 'ar' ? item.titleAr : item.titleEn}
                                  </button>
                                  <div className="flex items-center gap-0.5 shrink-0 opacity-70 hover:opacity-100">
                                    <button
                                      type="button"
                                      onClick={() => toggleSuspendRoutineItem(item.id)}
                                      title={item.suspended ? t.resumeItem : t.suspendItem}
                                      className="p-1 text-stone-500 hover:text-stone-900 dark:hover:text-zinc-100 cursor-pointer"
                                    >
                                      {item.suspended ? (
                                        <PlayCircle className="w-3 h-3" />
                                      ) : (
                                        <PauseCircle className="w-3 h-3" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => openEditModal(item)}
                                      title={t.edit}
                                      className="p-1 text-stone-500 hover:text-emerald-700 dark:hover:text-emerald-400 cursor-pointer"
                                    >
                                      <Edit3 className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>

                                <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-stone-500 dark:text-zinc-400">
                                  <span className={meta.textClass}>
                                    {lang === 'ar' ? meta.nameAr : meta.nameEn}
                                  </span>
                                  {item.repeatedFromDay !== undefined && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>
                                        {t.repeatedFrom} {DAY_NAMES[lang][item.repeatedFromDay]}
                                      </span>
                                    </>
                                  )}
                                  {item.needsConfirmation && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span className="inline-flex items-center gap-0.5 text-amber-700 dark:text-amber-400">
                                        <AlertCircle className="w-2.5 h-2.5" />
                                        {t.needsVerify}
                                      </span>
                                    </>
                                  )}
                                  {item.suspended && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>{t.suspended}</span>
                                    </>
                                  )}
                                </div>
                              </div>
                            );
                          })}

                          <button
                            type="button"
                            onClick={() => openAddModal(dayIdx, slot.id)}
                            className="w-full py-1 px-2 rounded-md text-[11px] text-stone-400 dark:text-zinc-500 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-stone-100/80 dark:hover:bg-zinc-800/60 transition-colors flex items-center justify-center gap-1 opacity-60 group-hover/cell:opacity-100 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{t.add}</span>
                          </button>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Routine Item Modal */}
      {(editingItem || addingSlot) && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-zinc-800">
              <h3 className="text-base font-semibold text-stone-900 dark:text-zinc-100">
                {editingItem ? t.edit : t.addTask}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setEditingItem(null);
                  setAddingSlot(null);
                }}
                className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form
              onSubmit={editingItem ? handleSaveEdit : handleSaveAdd}
              className="p-6 space-y-4"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                    {lang === 'ar' ? 'الاسم بالعربية' : 'Arabic Title'}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={fTitleAr}
                    onChange={(e) => setFTitleAr(e.target.value)}
                    required={!fTitleEn.trim()}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                    {lang === 'ar' ? 'الاسم بالإنجليزية' : 'English Title'}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={fTitleEn}
                    onChange={(e) => setFTitleEn(e.target.value)}
                    required={!fTitleAr.trim()}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                  {t.description}
                </label>
                <textarea
                  rows={2}
                  value={lang === 'ar' ? fDescAr : fDescEn}
                  onChange={(e) =>
                    lang === 'ar' ? setFDescAr(e.target.value) : setFDescEn(e.target.value)
                  }
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                    {t.dayLabel}
                  </label>
                  <select
                    value={fDay}
                    onChange={(e) => setFDay(Number(e.target.value))}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
                  >
                    {DAY_NAMES[lang].map((name, i) => (
                      <option key={i} value={i}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                    {t.timeSlot}
                  </label>
                  <select
                    value={fSlot}
                    onChange={(e) => setFSlot(e.target.value as TimeSlotId)}
                    className="w-full px-2.5 py-2 text-xs font-numeric rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
                  >
                    {TIME_SLOTS.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                    {t.pillar}
                  </label>
                  <select
                    value={fPillar}
                    onChange={(e) => setFPillar(e.target.value as PillarId)}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
                  >
                    {(Object.keys(PILLAR_META) as PillarId[]).map((pid) => (
                      <option key={pid} value={pid}>
                        {lang === 'ar' ? PILLAR_META[pid].nameAr : PILLAR_META[pid].nameEn}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                    {t.priority}
                  </label>
                  <select
                    value={fPriority}
                    onChange={(e) => setFPriority(e.target.value as Priority)}
                    className="w-full px-2.5 py-2 text-xs rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
                  >
                    {(['high', 'medium', 'low'] as Priority[]).map((p) => (
                      <option key={p} value={p}>
                        {PRIORITY_LABELS[lang][p]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {editingItem && (
                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditScope('template')}
                    className={`flex-1 py-2 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                      editScope === 'template'
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 text-stone-900 dark:text-zinc-100'
                        : 'border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-400'
                    }`}
                  >
                    {t.scopeTemplate}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditScope('future')}
                    className={`flex-1 py-2 px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                      editScope === 'future'
                        ? 'border-emerald-600 bg-emerald-50 dark:bg-emerald-950/30 text-stone-900 dark:text-zinc-100'
                        : 'border-stone-200 dark:border-zinc-700 text-stone-600 dark:text-zinc-400'
                    }`}
                  >
                    {t.saveNewVersion} ({selectedDate})
                  </button>
                </div>
              )}

              <div className="flex items-center justify-between pt-3 border-t border-stone-200 dark:border-zinc-800">
                {editingItem ? (
                  <button
                    type="button"
                    onClick={() => {
                      removeRoutineItem(editingItem.id);
                      setEditingItem(null);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>{t.delete}</span>
                  </button>
                ) : (
                  <span />
                )}
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingItem(null);
                      setAddingSlot(null);
                    }}
                    className="px-4 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 cursor-pointer"
                  >
                    {t.cancel}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 text-sm font-medium rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer"
                  >
                    {t.save}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
