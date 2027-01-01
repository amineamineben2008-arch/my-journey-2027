import React, { useMemo, useState } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useJourney } from '../../context/JourneyContext';
import { HERO_BG_IMAGE, MONTH_NAMES, PILLAR_META, UI_COPY } from '../../data/i18n';
import { getDayOfWeek } from '../../lib/dateUtils';
import { getGoalStats, getYearlyStats } from '../../lib/selectors';
import { PillarId } from '../../types/journey';
import { ProgressBar } from '../ui/ProgressBar';

function getHeatClass(percentage: number, count: number): string {
  if (count === 0) return 'bg-stone-100 dark:bg-zinc-800/80';
  if (percentage < 25) return 'bg-emerald-200 dark:bg-emerald-950';
  if (percentage < 50) return 'bg-emerald-300 dark:bg-emerald-800';
  if (percentage < 80) return 'bg-emerald-500 dark:bg-emerald-600';
  return 'bg-emerald-700 dark:bg-emerald-400';
}

export const YearlyProgressView: React.FC = () => {
  const { state, lang, todayKey, setSelectedDate, setActiveNav } = useJourney();
  const t = UI_COPY[lang];
  const [periodView, setPeriodView] = useState<'yearly' | 'monthly'>('yearly');

  const yearly = useMemo(() => getYearlyStats(state, lang, todayKey), [state, lang, todayKey]);
  const goalStats = useMemo(() => getGoalStats(state), [state]);

  const monthChartData = yearly.monthly.map((m) => ({
    name: MONTH_NAMES[lang][m.monthIndex].slice(0, lang === 'ar' ? 6 : 3),
    fullMonth: MONTH_NAMES[lang][m.monthIndex],
    pct: m.percentage,
    completed: m.completed,
    total: m.total,
  }));

  // Group 365 days into GitHub-style vertical week columns (7 rows: Sun -> Sat)
  const heatmapWeeks = useMemo(() => {
    const startOffset = getDayOfWeek('2027-01-01'); // Friday = 5
    const padded: Array<{ dateKey: string; count: number; total: number; percentage: number } | null> =
      Array(startOffset).fill(null);
    const full = [...padded, ...yearly.heatmap];
    const weeks: typeof full[] = [];
    for (let i = 0; i < full.length; i += 7) {
      weeks.push(full.slice(i, i + 7));
    }
    return weeks;
  }, [yearly.heatmap]);

  return (
    <div className="space-y-6 fade-in-view">
      {/* Top KPI Row with subtle architectural backdrop */}
      <section className="relative overflow-hidden rounded-2xl border border-stone-200/80 dark:border-zinc-800 p-4 sm:p-5 shadow-xs">
        <img
          src={HERO_BG_IMAGE}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none opacity-35 dark:opacity-25"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-white/90 via-white/80 to-emerald-50/70 dark:from-zinc-950/90 dark:via-zinc-900/82 dark:to-emerald-950/60 pointer-events-none"
        />
        <div className="relative z-10 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl bg-white/85 dark:bg-zinc-900/85 backdrop-blur-xs border border-stone-200/80 dark:border-zinc-800 p-5">
            <div className="text-xs text-stone-500 dark:text-zinc-400">{t.yearlyProgress}</div>
            <div className="text-3xl font-semibold font-numeric text-stone-900 dark:text-zinc-100 mt-1">
              {yearly.annualPercentage}%
            </div>
            <div className="mt-2">
              <ProgressBar value={yearly.annualPercentage} heightClass="h-1.5" />
            </div>
          </div>
          <div className="rounded-xl bg-white/85 dark:bg-zinc-900/85 backdrop-blur-xs border border-stone-200/80 dark:border-zinc-800 p-5">
            <div className="text-xs text-stone-500 dark:text-zinc-400">{t.totalCompleted2027}</div>
            <div className="text-3xl font-semibold font-numeric text-stone-900 dark:text-zinc-100 mt-1">
              {yearly.totalCompletedTasks}
            </div>
            <div className="text-xs text-stone-500 dark:text-zinc-400 mt-1 font-numeric">
              / {yearly.totalScheduledUpToToday}
            </div>
          </div>
          <div className="rounded-xl bg-white/85 dark:bg-zinc-900/85 backdrop-blur-xs border border-stone-200/80 dark:border-zinc-800 p-5">
            <div className="text-xs text-stone-500 dark:text-zinc-400">{t.activeDays2027}</div>
            <div className="text-3xl font-semibold font-numeric text-stone-900 dark:text-zinc-100 mt-1">
              {yearly.activeDays}
            </div>
            <div className="text-xs text-stone-500 dark:text-zinc-400 mt-1 font-numeric">/ 365</div>
          </div>
          <div className="rounded-xl bg-white/85 dark:bg-zinc-900/85 backdrop-blur-xs border border-stone-200/80 dark:border-zinc-800 p-5">
            <div className="text-xs text-stone-500 dark:text-zinc-400">{t.goalProgressLabel}</div>
            <div className="text-3xl font-semibold font-numeric text-stone-900 dark:text-zinc-100 mt-1">
              {goalStats.percentage}%
            </div>
            <div className="text-xs text-stone-500 dark:text-zinc-400 mt-1 font-numeric">
              {goalStats.completed}/{goalStats.total} · {yearly.reflectionCount} {lang === 'ar' ? 'تدوينات' : 'journals'}
            </div>
          </div>
        </div>
      </section>

      {/* GitHub-Style 365-Day 2027 Activity Heatmap */}
      <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
            {t.heatmapTitle}
          </h2>
          <div className="flex items-center gap-1.5 text-[11px] text-stone-500 dark:text-zinc-400">
            <span>{t.less}</span>
            <span className="w-3 h-3 rounded-xs bg-stone-100 dark:bg-zinc-800" />
            <span className="w-3 h-3 rounded-xs bg-emerald-200 dark:bg-emerald-950" />
            <span className="w-3 h-3 rounded-xs bg-emerald-300 dark:bg-emerald-800" />
            <span className="w-3 h-3 rounded-xs bg-emerald-500 dark:bg-emerald-600" />
            <span className="w-3 h-3 rounded-xs bg-emerald-700 dark:bg-emerald-400" />
            <span>{t.more}</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-2" dir="ltr">
          <div className="flex gap-1 min-w-max">
            {heatmapWeeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-1">
                {week.map((cell, dIdx) =>
                  cell ? (
                    <button
                      key={cell.dateKey}
                      type="button"
                      title={`${cell.dateKey}: ${cell.count}/${cell.total} (${cell.percentage}%)`}
                      onClick={() => {
                        setSelectedDate(cell.dateKey);
                        setActiveNav('daily-planner');
                      }}
                      className={`w-3 h-3 rounded-xs transition-transform hover:scale-125 cursor-pointer ${getHeatClass(
                        cell.percentage,
                        cell.count
                      )}`}
                    />
                  ) : (
                    <span key={`pad_${wIdx}_${dIdx}`} className="w-3 h-3" />
                  )
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Monthly Chart + Pillar Progress */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <section className="xl:col-span-8 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              {t.monthlyView}
            </h2>
            <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-zinc-950 rounded-lg">
              <button
                type="button"
                onClick={() => setPeriodView('yearly')}
                className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                  periodView === 'yearly'
                    ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-xs'
                    : 'text-stone-600 dark:text-zinc-400'
                }`}
              >
                {t.completionRate}
              </button>
              <button
                type="button"
                onClick={() => setPeriodView('monthly')}
                className={`px-2.5 py-1 text-xs rounded-md cursor-pointer ${
                  periodView === 'monthly'
                    ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-xs'
                    : 'text-stone-600 dark:text-zinc-400'
                }`}
              >
                {t.tasks}
              </button>
            </div>
          </div>

          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthChartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#78716c' }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#78716c' }} />
                <Tooltip
                  formatter={(val) =>
                    periodView === 'yearly'
                      ? [`${val ?? 0}%`, t.completionRate]
                      : [val ?? 0, t.completed]
                  }
                />
                <Bar
                  dataKey={periodView === 'yearly' ? 'pct' : 'completed'}
                  fill="#047857"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="xl:col-span-4 rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-5">
          <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
            {t.pillarBreakdown}
          </h2>
          <div className="space-y-4">
            {(['spiritual', 'mental', 'physical', 'relationships'] as PillarId[]).map((pid) => {
              const meta = PILLAR_META[pid];
              const stat = yearly.byPillar[pid];
              return (
                <div key={pid} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-stone-800 dark:text-zinc-200">
                      {lang === 'ar' ? meta.nameAr : meta.nameEn}
                    </span>
                    <span className="font-numeric text-stone-500 dark:text-zinc-400">
                      {stat.completed}/{stat.total} · {stat.percentage}%
                    </span>
                  </div>
                  <ProgressBar value={stat.percentage} barClass={meta.barClass} heightClass="h-2" />
                </div>
              );
            })}
          </div>
          <div className="pt-4 border-t border-stone-100 dark:border-zinc-800 text-xs text-stone-500 dark:text-zinc-400 space-y-1">
            <div className="flex justify-between">
              <span>{t.writtenNotes}</span>
              <span className="font-numeric text-stone-900 dark:text-zinc-100">{yearly.notesCount}</span>
            </div>
            <div className="flex justify-between">
              <span>{t.reflectionEntries}</span>
              <span className="font-numeric text-stone-900 dark:text-zinc-100">{yearly.reflectionCount}</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
};
