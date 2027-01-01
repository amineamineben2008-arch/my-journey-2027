import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';
import { PILLAR_META, UI_COPY } from '../../data/i18n';
import { sanitizeId } from '../../lib/dateUtils';
import { NotePillarId, PersonalNote, PillarId } from '../../types/journey';

export const NotesView: React.FC = () => {
  const { state, lang, selectedDate, upsertNote, deleteNote } = useJourney();
  const t = UI_COPY[lang];

  const [query, setQuery] = useState('');
  const [filterPillar, setFilterPillar] = useState<'all' | NotePillarId>('all');
  const [activeNoteId, setActiveNoteId] = useState<string | null>(() => {
    const first = Object.values(state.notes).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    )[0];
    return first?.noteId ?? null;
  });

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    return Object.values(state.notes)
      .filter((n) => (filterPillar === 'all' ? true : n.pillar === filterPillar))
      .filter((n) =>
        q
          ? n.title.toLowerCase().includes(q) ||
            n.content.toLowerCase().includes(q) ||
            n.category.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [state.notes, query, filterPillar]);

  const activeNote = activeNoteId ? state.notes[activeNoteId] ?? null : null;

  const handleCreate = () => {
    const now = new Date().toISOString();
    const note: PersonalNote = {
      noteId: sanitizeId('note'),
      title: lang === 'ar' ? 'ملاحظة جديدة' : 'Untitled Note',
      content: '',
      category: lang === 'ar' ? 'عام' : 'General',
      pillar: 'general',
      dateKey: selectedDate,
      createdAt: now,
      updatedAt: now,
    };
    upsertNote(note);
    setActiveNoteId(note.noteId);
  };

  const handleDelete = (noteId: string) => {
    deleteNote(noteId);
    if (activeNoteId === noteId) {
      const remaining = filteredNotes.filter((n) => n.noteId !== noteId);
      setActiveNoteId(remaining[0]?.noteId ?? null);
    }
  };

  const pillarLabel = (p: NotePillarId) => {
    if (p === 'general') return lang === 'ar' ? 'عام' : 'General';
    return lang === 'ar' ? PILLAR_META[p as PillarId].nameAr : PILLAR_META[p as PillarId].nameEn;
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start fade-in-view">
      {/* Notes List */}
      <aside className="lg:col-span-4 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 overflow-hidden flex flex-col max-h-[76vh]">
        <div className="p-4 border-b border-stone-200 dark:border-zinc-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              {t.notes} <span className="font-numeric text-stone-500">({filteredNotes.length})</span>
            </h2>
            <button
              type="button"
              onClick={handleCreate}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{t.addNote}</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-stone-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.search}
              className="w-full ps-9 pe-3 py-2 text-xs rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
            />
          </div>

          <select
            value={filterPillar}
            onChange={(e) => setFilterPillar(e.target.value as 'all' | NotePillarId)}
            className="w-full px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
          >
            <option value="all">{t.all}</option>
            <option value="general">{lang === 'ar' ? 'عام' : 'General'}</option>
            {(['spiritual', 'mental', 'physical', 'relationships'] as PillarId[]).map((pid) => (
              <option key={pid} value={pid}>
                {lang === 'ar' ? PILLAR_META[pid].nameAr : PILLAR_META[pid].nameEn}
              </option>
            ))}
          </select>
        </div>

        <div className="divide-y divide-stone-100 dark:divide-zinc-800 overflow-y-auto flex-1">
          {filteredNotes.length === 0 ? (
            <p className="p-6 text-xs text-stone-400 dark:text-zinc-500 text-center">
              {t.noNotesYet}
            </p>
          ) : (
            filteredNotes.map((n) => (
              <button
                key={n.noteId}
                type="button"
                onClick={() => setActiveNoteId(n.noteId)}
                className={`w-full p-4 text-start transition-colors cursor-pointer ${
                  activeNoteId === n.noteId
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/30'
                    : 'hover:bg-stone-50 dark:hover:bg-zinc-800/40'
                }`}
              >
                <div className="text-sm font-medium text-stone-900 dark:text-zinc-100 truncate">
                  {n.title || (lang === 'ar' ? 'بدون عنوان' : 'Untitled')}
                </div>
                <p className="text-xs text-stone-500 dark:text-zinc-400 line-clamp-1 mt-0.5">
                  {n.content || (lang === 'ar' ? 'فارغة...' : 'Empty note...')}
                </p>
                <div className="text-[11px] text-stone-400 dark:text-zinc-500 mt-1">
                  <span>{pillarLabel(n.pillar)}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="font-numeric">{n.dateKey}</span>
                </div>
              </button>
            ))
          )}
        </div>
      </aside>

      {/* Active Note Editor */}
      <section className="lg:col-span-8 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 min-h-[60vh] flex flex-col">
        {!activeNote ? (
          <div className="flex-1 flex flex-col items-center justify-center p-10 text-center space-y-3">
            <p className="text-sm text-stone-500 dark:text-zinc-400">{t.noNotesYet}</p>
            <button
              type="button"
              onClick={handleCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-sm font-medium cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>{t.addNote}</span>
            </button>
          </div>
        ) : (
          <div className="p-6 flex flex-col flex-1 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <input
                type="text"
                value={activeNote.title}
                onChange={(e) => upsertNote({ ...activeNote, title: e.target.value })}
                placeholder={t.title}
                className="flex-1 text-xl font-semibold bg-transparent border-none focus:outline-none text-stone-900 dark:text-zinc-100"
              />
              <button
                type="button"
                onClick={() => handleDelete(activeNote.noteId)}
                title={t.delete}
                className="p-2 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer shrink-0"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pb-4 border-b border-stone-200 dark:border-zinc-800">
              <input
                type="text"
                value={activeNote.category}
                onChange={(e) => upsertNote({ ...activeNote, category: e.target.value })}
                placeholder={t.category}
                className="px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              />
              <select
                value={activeNote.pillar}
                onChange={(e) =>
                  upsertNote({ ...activeNote, pillar: e.target.value as NotePillarId })
                }
                className="px-3 py-1.5 text-xs rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              >
                <option value="general">{lang === 'ar' ? 'عام' : 'General'}</option>
                {(['spiritual', 'mental', 'physical', 'relationships'] as PillarId[]).map((pid) => (
                  <option key={pid} value={pid}>
                    {lang === 'ar' ? PILLAR_META[pid].nameAr : PILLAR_META[pid].nameEn}
                  </option>
                ))}
              </select>
              <input
                type="date"
                min="2027-01-01"
                max="2027-12-31"
                value={activeNote.dateKey}
                onChange={(e) =>
                  e.target.value && upsertNote({ ...activeNote, dateKey: e.target.value })
                }
                className="px-3 py-1.5 text-xs font-numeric rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
              />
            </div>

            <textarea
              value={activeNote.content}
              onChange={(e) => upsertNote({ ...activeNote, content: e.target.value })}
              placeholder={lang === 'ar' ? 'ابدأ الكتابة هنا...' : 'Start writing...'}
              className="flex-1 min-h-[340px] w-full bg-transparent border-none focus:outline-none text-sm text-stone-800 dark:text-zinc-200 leading-relaxed resize-y"
            />

            <div className="pt-3 border-t border-stone-100 dark:border-zinc-800 flex items-center justify-between text-[11px] text-stone-400">
              <span>{t.saved}</span>
              <span className="font-numeric">{activeNote.content.length} chars</span>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
