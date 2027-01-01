import React, { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ArrowUpRight, Check, Circle, Pencil, Trash2, X } from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';
import { TIME_SLOTS } from '../../data/handwrittenSchedule';
import { DAY_SHORT, HERO_BG_IMAGE, PILLAR_META, UI_COPY } from '../../data/i18n';
import { getQuoteForDate } from '../../data/quotes';
import { getDayOfWeek } from '../../lib/dateUtils';
import {
  getDailyStats,
  getGoalStats,
  getOverallHabitConsistency,
  getWeeklyStats,
} from '../../lib/selectors';
import { Habit, NavSection, PillarId, ResolvedTask } from '../../types/journey';
import { ProgressBar } from '../ui/ProgressBar';
import { TaskModal } from '../ui/TaskModal';

const PILLAR_NAV_MAP: Record<PillarId, NavSection> = {
  spiritual: 'pillar-spiritual',
  mental: 'pillar-mental',
  physical: 'pillar-physical',
  relationships: 'pillar-relationships',
};

const HERO_MOTTO_KEY = 'my_journey_2027_hero_motto_v1';

interface HeroMottoPrefs {
  ar?: string;
  en?: string;
}

function loadHeroMotto(): HeroMottoPrefs {
  try {
    const raw = localStorage.getItem(HERO_MOTTO_KEY);
    return raw ? (JSON.parse(raw) as HeroMottoPrefs) : {};
  } catch {
    return {};
  }
}

export const DashboardView: React.FC = () => {
  const {
    state,
    lang,
    selectedDate,
    setSelectedDate,
    setActiveNav,
    toggleTaskCompletion,
    editResolvedTask,
    toggleHabitForDate,
    upsertHabit,
    deleteHabit,
  } = useJourney();
  const t = UI_COPY[lang];

  // Editable Hero Motto state
  const [heroMotto, setHeroMotto] = useState<HeroMottoPrefs>(() => loadHeroMotto());
  const [editingHero, setEditingHero] = useState(false);
  const [heroDraft, setHeroDraft] = useState('');

  // Editable Task state
  const [editingTask, setEditingTask] = useState<ResolvedTask | null>(null);

  // Editable Habit state
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [habitTitleAr, setHabitTitleAr] = useState('');
  const [habitTitleEn, setHabitTitleEn] = useState('');
  const [habitDesc, setHabitDesc] = useState('');
  const [habitPillar, setHabitPillar] = useState<PillarId>('spiritual');
  const [habitTarget, setHabitTarget] = useState(7);

  const daily = useMemo(() => getDailyStats(state, selectedDate, lang), [state, selectedDate, lang]);
  const weekly = useMemo(() => getWeeklyStats(state, selectedDate, lang), [state, selectedDate, lang]);
  const habitConsistency = useMemo(
    () => getOverallHabitConsistency(state, weekly.dates),
    [state, weekly.dates]
  );
  const goalStats = useMemo(() => getGoalStats(state), [state]);

  const activeHabits = useMemo(
    () => Object.values(state.habits).filter((h) => !h.archived),
    [state.habits]
  );
  const completedHabitSet = new Set(state.days[selectedDate]?.completedHabitIds ?? []);

  const feedbackText = useMemo(() => {
    const pct = daily.overall.percentage;
    if (daily.overall.completed === 0) return t.constructiveFeedback.empty;
    if (pct === 100) return t.constructiveFeedback.complete;
    if (pct >= 75) return t.constructiveFeedback.high;
    if (pct >= 40) return t.constructiveFeedback.mid;
    return t.constructiveFeedback.low;
  }, [daily.overall.completed, daily.overall.percentage, t.constructiveFeedback]);

  const dailyQuote = useMemo(() => getQuoteForDate(selectedDate, lang), [selectedDate, lang]);
  const activeMotto = (lang === 'ar' ? heroMotto.ar : heroMotto.en) || t.philosophy;

  const openHeroEdit = () => {
    setHeroDraft(activeMotto);
    setEditingHero(true);
  };

  const saveHeroMotto = (e: React.FormEvent) => {
    e.preventDefault();
    const next: HeroMottoPrefs = {
      ...heroMotto,
      [lang]: heroDraft.trim() || undefined,
    };
    setHeroMotto(next);
    try {
      localStorage.setItem(HERO_MOTTO_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    setEditingHero(false);
  };

  const openHabitEdit = (habit: Habit) => {
    setEditingHabit(habit);
    setHabitTitleAr(habit.titleAr);
    setHabitTitleEn(habit.titleEn);
    setHabitDesc(habit.description);
    setHabitPillar(habit.pillar);
    setHabitTarget(habit.targetPerWeek);
  };

  const handleSaveHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingHabit) return;
    const fallback = habitTitleAr.trim() || habitTitleEn.trim();
    if (!fallback) return;
    upsertHabit({
      ...editingHabit,
      titleAr: habitTitleAr.trim() || fallback,
      titleEn: habitTitleEn.trim() || fallback,
      description: habitDesc.trim(),
      pillar: habitPillar,
      targetPerWeek: Math.min(7, Math.max(1, Number(habitTarget) || 7)),
    });
    setEditingHabit(null);
  };

  const chartData = weekly.dailyBreakdown.map((d) => ({
    name: DAY_SHORT[lang][getDayOfWeek(d.dateKey)],
    dateKey: d.dateKey,
    pct: d.percentage,
    completed: d.completed,
    total: d.total,
  }));

  return (
    <div className="space-y-8 fade-in-view">
      {/* Hero Daily Summary with bespoke architectural backdrop & edit pencil on far left */}
      <section className="relative overflow-hidden rounded-2xl border border-stone-200/80 dark:border-zinc-800 p-6 sm:p-8 shadow-xs">
        <img
          src={HERO_BG_IMAGE}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none opacity-45 dark:opacity-35"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-white/90 via-white/82 to-emerald-50/70 dark:from-zinc-950/90 dark:via-zinc-900/84 dark:to-emerald-950/65 pointer-events-none"
        />

        <div className="relative z-10">
          <div className="grid grid-cols-1 md:grid-cols-12 items-center gap-4 lg:gap-6">
            {/* Right zone (RTL): Daily Progress % */}
            <div className="md:col-span-3 space-y-1.5 min-w-0">
              <p className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                {t.dailyProgress}
              </p>
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="text-4xl sm:text-5xl xl:text-6xl font-semibold tracking-tight font-numeric text-stone-950 dark:text-zinc-50">
                  {daily.overall.percentage}%
                </span>
                <span className="text-xs sm:text-sm text-stone-600 dark:text-zinc-300 inline-flex items-baseline gap-1">
                  <span
                    dir="ltr"
                    className="font-numeric font-medium inline-block [unicode-bidi:isolate]"
                  >
                    {daily.overall.completed} / {daily.overall.total}
                  </span>
                  <span>{t.tasks}</span>
                </span>
              </div>
              <p className="text-xs sm:text-sm text-stone-700 dark:text-zinc-300 leading-relaxed">
                {feedbackText}
              </p>
            </div>

            {/* Center zone (exact blue-marked slot): Daily Rotating Motivational Quote */}
            <div className="md:col-span-5 rounded-xl bg-white/65 dark:bg-zinc-900/60 backdrop-blur-xs border border-stone-200/75 dark:border-zinc-700/60 px-5 py-4 flex items-center justify-center text-center min-h-[96px]">
              <p className="text-sm sm:text-base lg:text-lg font-medium text-stone-900 dark:text-zinc-100 leading-relaxed text-balance">
                “{dailyQuote}”
              </p>
            </div>

            {/* Left zone (RTL): Completed / Remaining / Weekly */}
            <div className="md:col-span-4 flex items-center justify-between md:justify-end pt-4 md:pt-0 border-t md:border-t-0 border-stone-200/70 dark:border-zinc-700/70 shrink-0">
              <div className="grid grid-cols-3 gap-4 sm:gap-6 w-full md:w-auto text-center md:text-start">
                <div>
                  <div className="text-xs text-stone-600 dark:text-zinc-400 whitespace-nowrap">{t.completed}</div>
                  <div className="text-xl sm:text-2xl font-semibold font-numeric text-stone-950 dark:text-zinc-50 mt-1">
                    {daily.overall.completed}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-stone-600 dark:text-zinc-400 whitespace-nowrap">{t.remaining}</div>
                  <div className="text-xl sm:text-2xl font-semibold font-numeric text-stone-950 dark:text-zinc-50 mt-1">
                    {daily.overall.remaining}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-stone-600 dark:text-zinc-400 whitespace-nowrap">{t.weeklyProgress}</div>
                  <div className="text-xl sm:text-2xl font-semibold font-numeric text-stone-950 dark:text-zinc-50 mt-1">
                    {weekly.overall.percentage}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6">
            <ProgressBar value={daily.overall.percentage} heightClass="h-2" label={t.dailyProgress} />
          </div>

          {!editingHero ? (
            <div className="mt-4 flex items-center justify-between gap-3">
              <p className="text-xs text-stone-600 dark:text-zinc-400 italic">
                “{activeMotto}”
              </p>
              <button
                type="button"
                onClick={openHeroEdit}
                title={t.edit}
                aria-label={t.edit}
                className="p-1.5 rounded-lg text-stone-500 dark:text-zinc-400 hover:text-emerald-800 dark:hover:text-emerald-300 hover:bg-white/70 dark:hover:bg-zinc-800/70 transition-colors cursor-pointer shrink-0"
              >
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <form onSubmit={saveHeroMotto} className="mt-4 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                autoFocus
                value={heroDraft}
                onChange={(e) => setHeroDraft(e.target.value)}
                placeholder={t.philosophy}
                className="flex-1 px-3.5 py-2 text-xs rounded-lg border border-stone-300 dark:border-zinc-700 bg-white/90 dark:bg-zinc-900/90 text-stone-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-emerald-600/30"
              />
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="submit"
                  className="px-3.5 py-2 text-xs font-medium rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white cursor-pointer"
                >
                  {t.save}
                </button>
                <button
                  type="button"
                  onClick={() => setEditingHero(false)}
                  className="px-3 py-2 text-xs font-medium rounded-lg border border-stone-300 dark:border-zinc-700 bg-white/80 dark:bg-zinc-900 text-stone-700 dark:text-zinc-300 cursor-pointer"
                >
                  {t.cancel}
                </button>
              </div>
            </form>
          )}
        </div>
      </section>

      {/* Four Pillars Grid with individual thematic architectural backgrounds */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
            {t.pillarBreakdown}
          </h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {(['spiritual', 'mental', 'physical', 'relationships'] as PillarId[]).map((pid) => {
            const meta = PILLAR_META[pid];
            const stat = daily.byPillar[pid];
            return (
              <button
                key={pid}
                type="button"
                onClick={() => setActiveNav(PILLAR_NAV_MAP[pid])}
                className="relative overflow-hidden text-start group rounded-xl border border-stone-200/90 dark:border-zinc-800 p-5 hover:border-stone-300 dark:hover:border-zinc-600 transition-all cursor-pointer shadow-xs"
              >
                <img
                  src={meta.bgImage}
                  alt=""
                  aria-hidden="true"
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none transition-transform duration-500 ease-out group-hover:scale-105 opacity-35 dark:opacity-30"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-white/95 via-white/85 to-white/70 dark:from-zinc-950/92 dark:via-zinc-900/84 dark:to-zinc-900/72 pointer-events-none"
                />
                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                      {lang === 'ar' ? meta.nameAr : meta.nameEn}
                    </span>
                    <ArrowUpRight className="w-4 h-4 text-stone-500 group-hover:text-stone-900 dark:group-hover:text-zinc-100 transition-colors shrink-0" />
                  </div>
                  <div className="flex items-baseline justify-between mt-3 mb-2">
                    <span className="text-2xl font-semibold font-numeric text-stone-950 dark:text-zinc-50">
                      {stat.percentage}%
                    </span>
                    <span className="text-xs text-stone-600 dark:text-zinc-300 font-numeric">
                      {stat.completed}/{stat.total}
                    </span>
                  </div>
                  <ProgressBar value={stat.percentage} barClass={meta.barClass} heightClass="h-1.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Split: Time Slots & Today's Tasks vs Weekly Chart & Discipline Metrics */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-7 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              {t.periodBreakdown}
            </h2>
            <button
              type="button"
              onClick={() => setActiveNav('daily-planner')}
              className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
            >
              {lang === 'ar' ? 'فتح المخطط الكامل' : 'Open Daily Planner'}
            </button>
          </div>

          <div className="divide-y divide-stone-100 dark:divide-zinc-800">
            {TIME_SLOTS.map((slot) => {
              const slotTasks = daily.tasks.filter((tk) => tk.timeSlot === slot.id);
              const stat = daily.bySlot[slot.id];
              return (
                <div key={slot.id} className="py-4 first:pt-0 last:pb-0 space-y-2.5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-numeric text-xs font-medium text-stone-700 dark:text-zinc-300 shrink-0">
                        {slot.label}
                      </span>
                      <span className="text-xs text-stone-400 dark:text-zinc-500 font-numeric">
                        {stat.completed}/{stat.total} · {stat.percentage}%
                      </span>
                    </div>
                    <div className="w-24 shrink-0">
                      <ProgressBar value={stat.percentage} heightClass="h-1" />
                    </div>
                  </div>
                  {slotTasks.length > 0 && (
                    <div className="space-y-1">
                      {slotTasks.map((task) => {
                        const meta = PILLAR_META[task.pillar];
                        return (
                          <div
                            key={task.id}
                            className="group/row w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg hover:bg-stone-50 dark:hover:bg-zinc-800/50 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => toggleTaskCompletion(selectedDate, task.id)}
                              className="flex items-center gap-2.5 min-w-0 flex-1 text-start cursor-pointer"
                            >
                              <span
                                className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                                  task.completed
                                    ? 'bg-emerald-700 border-emerald-700 text-white'
                                    : 'border-stone-300 dark:border-zinc-600'
                                }`}
                              >
                                {task.completed && <Check className="w-3 h-3" strokeWidth={3} />}
                              </span>
                              <span
                                className={`text-sm truncate ${
                                  task.completed
                                    ? 'line-through text-stone-400 dark:text-zinc-500'
                                    : 'text-stone-800 dark:text-zinc-200'
                                }`}
                              >
                                {task.displayTitle}
                              </span>
                            </button>

                            <div className="flex items-center gap-2 shrink-0">
                              <span className={`hidden sm:inline text-[11px] ${meta.textClass}`}>
                                {lang === 'ar' ? meta.nameAr : meta.nameEn}
                              </span>
                              <button
                                type="button"
                                onClick={() => setEditingTask(task)}
                                title={t.edit}
                                aria-label={`${t.edit} ${task.displayTitle}`}
                                className="p-1.5 rounded-md text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-stone-200/60 dark:hover:bg-zinc-700/60 transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <div className="xl:col-span-5 space-y-6">
          {/* Weekly Chart */}
          <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                  {t.weeklyView}
                </h2>
                <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5 font-numeric">
                  {weekly.overall.completed}/{weekly.overall.total} · {weekly.overall.percentage}%
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveNav('weekly-review')}
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {lang === 'ar' ? 'المراجعة' : 'Review'}
              </button>
            </div>

            <div className="h-48 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 6, right: 4, left: -24, bottom: 0 }}>
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#78716c' }}
                  />
                  <YAxis
                    domain={[0, 100]}
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 11, fill: '#78716c' }}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(16,185,129,0.08)' }}
                    contentStyle={{
                      borderRadius: 8,
                      border: '1px solid #e7e5e4',
                      fontSize: 12,
                    }}
                    formatter={(val) => [`${val ?? 0}%`, t.completionRate]}
                  />
                  <Bar
                    dataKey="pct"
                    fill="#047857"
                    radius={[5, 5, 0, 0]}
                    onClick={(_, idx) => {
                      const entry = chartData[idx];
                      if (entry?.dateKey) setSelectedDate(entry.dateKey);
                    }}
                    className="cursor-pointer"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Discipline Distinction: Tasks vs Habits vs Long-Term Goals */}
          <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-4">
            <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              {lang === 'ar' ? 'مؤشرات الانضباط الحقيقية' : 'Real Discipline Indicators'}
            </h2>
            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-stone-600 dark:text-zinc-400">{t.taskCompletionLabel} ({lang === 'ar' ? 'الأسبوع' : 'Week'})</span>
                  <span className="font-numeric font-medium text-stone-900 dark:text-zinc-100">{weekly.overall.percentage}%</span>
                </div>
                <ProgressBar value={weekly.overall.percentage} barClass="bg-emerald-600" />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-stone-600 dark:text-zinc-400">{t.habitConsistencyLabel} ({lang === 'ar' ? 'الأسبوع' : 'Week'})</span>
                  <span className="font-numeric font-medium text-stone-900 dark:text-zinc-100">{habitConsistency}%</span>
                </div>
                <ProgressBar value={habitConsistency} barClass="bg-blue-600" />
              </div>
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-stone-600 dark:text-zinc-400">{t.goalProgressLabel} (2027)</span>
                  <span className="font-numeric font-medium text-stone-900 dark:text-zinc-100">
                    {goalStats.completed}/{goalStats.total} · {goalStats.percentage}%
                  </span>
                </div>
                <ProgressBar value={goalStats.percentage} barClass="bg-amber-600" />
              </div>
            </div>
          </section>

          {/* Daily Habits Quick Check — every item editable via Pencil icon on far left */}
          <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
                {t.habits} · {t.today}
              </h2>
              <button
                type="button"
                onClick={() => setActiveNav('habits')}
                className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hover:underline cursor-pointer"
              >
                {t.all}
              </button>
            </div>
            <div className="space-y-1">
              {activeHabits.slice(0, 6).map((habit) => {
                const checked = completedHabitSet.has(habit.habitId);
                return (
                  <div
                    key={habit.habitId}
                    className="group/habit w-full flex items-center justify-between gap-2 py-1.5 px-2 rounded-lg hover:bg-stone-50 dark:hover:bg-zinc-800/50 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => toggleHabitForDate(selectedDate, habit.habitId)}
                      className="flex items-center gap-2.5 min-w-0 flex-1 text-start cursor-pointer"
                    >
                      {checked ? (
                        <span className="w-4 h-4 rounded-full bg-emerald-700 text-white flex items-center justify-center shrink-0">
                          <Check className="w-2.5 h-2.5" strokeWidth={3} />
                        </span>
                      ) : (
                        <Circle className="w-4 h-4 text-stone-300 dark:text-zinc-600 shrink-0" />
                      )}
                      <span
                        className={`text-sm truncate ${
                          checked ? 'text-stone-400 line-through' : 'text-stone-800 dark:text-zinc-200'
                        }`}
                      >
                        {lang === 'ar' ? habit.titleAr : habit.titleEn}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openHabitEdit(habit)}
                      title={t.edit}
                      aria-label={`${t.edit} ${lang === 'ar' ? habit.titleAr : habit.titleEn}`}
                      className="p-1.5 rounded-md text-stone-400 hover:text-emerald-700 dark:hover:text-emerald-400 hover:bg-stone-200/60 dark:hover:bg-zinc-700/60 transition-colors cursor-pointer shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>

      {/* Edit Task Modal (4 edit scopes) */}
      <TaskModal
        open={Boolean(editingTask)}
        mode="edit"
        lang={lang}
        initialDate={selectedDate}
        task={editingTask}
        onClose={() => setEditingTask(null)}
        onEdit={(task, payload, scope) => {
          editResolvedTask(selectedDate, task, payload, scope);
          setEditingTask(null);
        }}
      />

      {/* Edit Habit Modal */}
      {editingHabit && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-[2px] p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 shadow-xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-zinc-800">
              <h3 className="text-base font-semibold text-stone-900 dark:text-zinc-100">
                {t.edit}
              </h3>
              <button
                type="button"
                onClick={() => setEditingHabit(null)}
                aria-label={t.close}
                className="p-2 rounded-lg text-stone-500 hover:bg-stone-100 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveHabit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                    {lang === 'ar' ? 'الاسم بالعربية' : 'Arabic Title'}
                  </label>
                  <input
                    type="text"
                    dir="rtl"
                    value={habitTitleAr}
                    onChange={(e) => setHabitTitleAr(e.target.value)}
                    required={!habitTitleEn.trim()}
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
                    value={habitTitleEn}
                    onChange={(e) => setHabitTitleEn(e.target.value)}
                    required={!habitTitleAr.trim()}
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
                  value={habitDesc}
                  onChange={(e) => setHabitDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                    {t.pillar}
                  </label>
                  <select
                    value={habitPillar}
                    onChange={(e) => setHabitPillar(e.target.value as PillarId)}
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
                  <label className="block text-xs font-medium text-stone-600 dark:text-zinc-400 mb-1">
                    {lang === 'ar' ? 'الهدف الأسبوعي' : 'Target / Week'}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={7}
                    value={habitTarget}
                    onChange={(e) => setHabitTarget(Number(e.target.value))}
                    className="w-full px-3 py-2 text-sm font-numeric rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-stone-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => {
                    deleteHabit(editingHabit.habitId);
                    setEditingHabit(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{t.delete}</span>
                </button>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingHabit(null)}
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
