import React, { useMemo } from 'react';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useJourney } from '../../context/JourneyContext';
import { DAY_SHORT, PILLAR_META, UI_COPY } from '../../data/i18n';
import { formatShortDate, getDayOfWeek, getWeekKey } from '../../lib/dateUtils';
import { getWeeklyStats } from '../../lib/selectors';
import { PillarId, WeeklyReview } from '../../types/journey';
import { ProgressBar } from '../ui/ProgressBar';

const REVIEW_KEYS: Array<keyof Omit<WeeklyReview, 'weekKey' | 'updatedAt'>> = [
  'biggestDifficulties',
  'reasons',
  'handled',
  'biggestAchievements',
  'mistakes',
  'lessonsLearned',
  'improvements',
  'nextWeekPriorities',
  'notes',
];

export const WeeklyReviewView: React.FC = () => {
  const { state, lang, selectedDate, setSelectedDate, updateWeeklyReview } = useJourney();
  const t = UI_COPY[lang];

  const weekKey = useMemo(() => getWeekKey(selectedDate), [selectedDate]);
  const weekly = useMemo(() => getWeeklyStats(state, selectedDate, lang), [state, selectedDate, lang]);

  const review: Omit<WeeklyReview, 'weekKey' | 'updatedAt'> = state.weeklyReviews[weekKey] ?? {
    biggestDifficulties: '',
    reasons: '',
    handled: '',
    biggestAchievements: '',
    mistakes: '',
    lessonsLearned: '',
    improvements: '',
    nextWeekPriorities: '',
    notes: '',
  };

  const chartData = weekly.dailyBreakdown.map((d) => ({
    name: DAY_SHORT[lang][getDayOfWeek(d.dateKey)],
    pct: d.percentage,
    dateKey: d.dateKey,
  }));

  return (
    <div className="space-y-6 fade-in-view">
      {/* Weekly Stats Summary */}
      <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-numeric text-emerald-700 dark:text-emerald-400 font-medium">
              {weekKey} · {formatShortDate(weekly.dates[0], lang)} – {formatShortDate(weekly.dates[6], lang)}
            </p>
            <div className="flex items-baseline gap-3 mt-1">
              <span className="text-4xl font-semibold font-numeric text-stone-900 dark:text-zinc-100">
                {weekly.overall.percentage}%
              </span>
              <span className="text-sm text-stone-500 dark:text-zinc-400 font-numeric">
                {weekly.overall.completed}/{weekly.overall.total} {t.tasks}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 shrink-0">
            <div>
              <div className="text-xs text-stone-500 dark:text-zinc-400">{t.completed}</div>
              <div className="text-xl font-semibold font-numeric text-stone-900 dark:text-zinc-100">
                {weekly.overall.completed}
              </div>
            </div>
            <div>
              <div className="text-xs text-stone-500 dark:text-zinc-400">{t.remaining}</div>
              <div className="text-xl font-semibold font-numeric text-stone-900 dark:text-zinc-100">
                {weekly.overall.remaining}
              </div>
            </div>
            <div>
              <div className="text-xs text-stone-500 dark:text-zinc-400">{t.consistency}</div>
              <div className="text-xl font-semibold font-numeric text-stone-900 dark:text-zinc-100">
                {weekly.activeDays}/7
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 h-52" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 6, right: 4, left: -24, bottom: 0 }}>
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#78716c' }} />
                <YAxis domain={[0, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#78716c' }} />
                <Tooltip formatter={(val) => [`${val ?? 0}%`, t.completionRate]} />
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

          <div className="lg:col-span-5 space-y-3">
            {(['spiritual', 'mental', 'physical', 'relationships'] as PillarId[]).map((pid) => {
              const meta = PILLAR_META[pid];
              const stat = weekly.byPillar[pid];
              return (
                <div key={pid} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-stone-700 dark:text-zinc-300">
                      {lang === 'ar' ? meta.nameAr : meta.nameEn}
                    </span>
                    <span className="font-numeric text-stone-500 dark:text-zinc-400">
                      {stat.completed}/{stat.total} · {stat.percentage}%
                    </span>
                  </div>
                  <ProgressBar value={stat.percentage} barClass={meta.barClass} />
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Weekly Reflection Form */}
      <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 overflow-hidden">
        <div className="px-6 py-4 border-b border-stone-200 dark:border-zinc-800 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
            {t.weeklyReviewTitle}
          </h2>
          <span className="text-xs text-emerald-700 dark:text-emerald-400">{t.saved}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:gap-px bg-stone-100 dark:bg-zinc-800">
          {REVIEW_KEYS.map((key) => (
            <div
              key={key}
              className={`p-5 bg-white dark:bg-zinc-900 space-y-2 ${
                key === 'notes' ? 'md:col-span-2' : ''
              }`}
            >
              <label className="block text-sm font-medium text-stone-900 dark:text-zinc-100">
                {t.weeklyReviewFields[key]}
              </label>
              <textarea
                rows={key === 'notes' ? 5 : 3}
                value={review[key]}
                onChange={(e) => updateWeeklyReview(weekKey, { [key]: e.target.value })}
                placeholder={lang === 'ar' ? 'دوّن تأملك هنا...' : 'Write your reflection here...'}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-stone-200 dark:border-zinc-700 bg-stone-50/70 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100 leading-relaxed resize-y"
              />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
