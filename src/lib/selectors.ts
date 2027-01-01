import { TIME_SLOTS } from '../data/handwrittenSchedule';
import {
  DayRecord,
  Habit,
  Language,
  PillarId,
  ResolvedTask,
  RoutineVersion,
  TimeSlotId,
  WorkspaceState,
} from '../types/journey';
import { getAll2027Dates, getDayOfWeek, getMonthDates, getWeekDates, shiftDateKey } from './dateUtils';

export function getEffectiveRoutineVersion(
  versions: RoutineVersion[],
  dateKey: string
): RoutineVersion {
  const sorted = [...versions].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
  let chosen = sorted[0];
  for (const v of sorted) {
    if (v.effectiveFrom <= dateKey) {
      chosen = v;
    }
  }
  return chosen;
}

export function getEmptyDayRecord(dateKey: string): DayRecord {
  return {
    dateKey,
    completedIds: [],
    skippedIds: [],
    overrides: [],
    customTasks: [],
    completedHabitIds: [],
    deletedHistory: [],
    updatedAt: new Date().toISOString(),
  };
}

export function normalizeTitle(str: string): string {
  return str.trim().toLowerCase().replace(/\s+/g, ' ');
}

export function resolveTasksForDate(
  state: WorkspaceState,
  dateKey: string,
  lang: Language
): ResolvedTask[] {
  const version = getEffectiveRoutineVersion(state.routineVersions, dateKey);
  const dow = getDayOfWeek(dateKey);
  const dayRec = state.days[dateKey];
  const completedSet = new Set(dayRec?.completedIds ?? []);
  const skippedSet = new Set(dayRec?.skippedIds ?? []);
  const overrideMap = new Map(
    (dayRec?.overrides ?? []).map((o) => [o.templateItemId, o])
  );

  const resolved: ResolvedTask[] = [];
  const seenNormalizedTitlesInSlot = new Set<string>();

  // 1. Recurring items from master weekly template (for this day of week)
  const templateItems = version.items
    .filter((item) => item.dayOfWeek === dow && !item.suspended)
    .sort((a, b) => a.order - b.order);

  for (const item of templateItems) {
    if (skippedSet.has(item.id)) continue;
    const ov = overrideMap.get(item.id);
    const titleAr = ov?.titleAr ?? item.titleAr;
    const titleEn = ov?.titleEn ?? item.titleEn;
    const descriptionAr = ov?.descriptionAr ?? item.descriptionAr;
    const descriptionEn = ov?.descriptionEn ?? item.descriptionEn;
    const timeSlot = ov?.timeSlot ?? item.timeSlot;
    const pillar = ov?.pillar ?? item.pillar;
    const priority = ov?.priority ?? item.priority;

    const displayTitle = lang === 'ar' ? titleAr : titleEn;
    const displayDescription = lang === 'ar' ? descriptionAr : descriptionEn;

    seenNormalizedTitlesInSlot.add(`${timeSlot}::${normalizeTitle(titleAr)}`);
    seenNormalizedTitlesInSlot.add(`${timeSlot}::${normalizeTitle(titleEn)}`);

    resolved.push({
      id: item.id,
      source: 'template',
      templateItemId: item.id,
      seriesKey: item.seriesKey,
      titleAr,
      titleEn,
      displayTitle,
      descriptionAr,
      descriptionEn,
      displayDescription,
      timeSlot,
      pillar,
      priority,
      order: item.order,
      completed: completedSet.has(item.id),
      isOverride: Boolean(ov),
      isRepeatedFromSlash: item.repeatedFromDay !== undefined,
      repeatedFromDay: item.repeatedFromDay,
      needsConfirmation: item.needsConfirmation && !ov,
      sourceNote: item.sourceNote,
      dateKey,
    });
  }

  // 2. Custom tasks explicitly stored on this date
  const customTasks = dayRec?.customTasks ?? [];
  customTasks.forEach((ct, idx) => {
    seenNormalizedTitlesInSlot.add(`${ct.timeSlot}::${normalizeTitle(ct.title)}`);
    resolved.push({
      id: ct.id,
      source: ct.source ?? 'custom',
      seriesKey: ct.seriesKey,
      titleAr: ct.title,
      titleEn: ct.title,
      displayTitle: ct.title,
      descriptionAr: ct.description,
      descriptionEn: ct.description,
      displayDescription: ct.description,
      timeSlot: ct.timeSlot,
      pillar: ct.pillar,
      priority: ct.priority,
      order: 100 + idx,
      completed: completedSet.has(ct.id),
      dateKey,
    });
  });

  // 3. Tasks planned in Tomorrow's Plan for this exact date (deduplicated against routine & custom!)
  const planned = state.tomorrowPlans[dateKey]?.tasks ?? [];
  planned.forEach((pt, idx) => {
    const key = `${pt.timeSlot}::${normalizeTitle(pt.title)}`;
    if (seenNormalizedTitlesInSlot.has(key)) return; // Avoid duplicating recurring routine task!
    seenNormalizedTitlesInSlot.add(key);

    const plannedId = `plan_${pt.id}`;
    resolved.push({
      id: plannedId,
      source: 'tomorrow_plan',
      titleAr: pt.title,
      titleEn: pt.title,
      displayTitle: pt.title,
      descriptionAr: pt.description,
      descriptionEn: pt.description,
      displayDescription: pt.description,
      timeSlot: pt.timeSlot,
      pillar: pt.pillar,
      priority: pt.priority,
      order: 200 + idx,
      completed: completedSet.has(plannedId),
      dateKey,
    });
  });

  // Sort by slot order then internal order
  const slotRank = new Map(TIME_SLOTS.map((s, i) => [s.id, i]));
  return resolved.sort((a, b) => {
    const sDiff = (slotRank.get(a.timeSlot) ?? 0) - (slotRank.get(b.timeSlot) ?? 0);
    if (sDiff !== 0) return sDiff;
    return a.order - b.order;
  });
}

export interface ProgressStats {
  total: number;
  completed: number;
  remaining: number;
  percentage: number;
}

export function calcPct(completed: number, total: number): number {
  if (total <= 0) return 0;
  return Math.round((completed / total) * 100);
}

export function getDailyStats(state: WorkspaceState, dateKey: string, lang: Language) {
  const tasks = resolveTasksForDate(state, dateKey, lang);
  const completed = tasks.filter((t) => t.completed).length;
  const total = tasks.length;

  const byPillar: Record<PillarId, ProgressStats> = {
    spiritual: { total: 0, completed: 0, remaining: 0, percentage: 0 },
    mental: { total: 0, completed: 0, remaining: 0, percentage: 0 },
    physical: { total: 0, completed: 0, remaining: 0, percentage: 0 },
    relationships: { total: 0, completed: 0, remaining: 0, percentage: 0 },
  };

  const bySlot: Record<TimeSlotId, ProgressStats> = {
    '00_07': { total: 0, completed: 0, remaining: 0, percentage: 0 },
    '07_10': { total: 0, completed: 0, remaining: 0, percentage: 0 },
    '10_13': { total: 0, completed: 0, remaining: 0, percentage: 0 },
    '13_16': { total: 0, completed: 0, remaining: 0, percentage: 0 },
    '16_18': { total: 0, completed: 0, remaining: 0, percentage: 0 },
    '18_19': { total: 0, completed: 0, remaining: 0, percentage: 0 },
  };

  for (const t of tasks) {
    byPillar[t.pillar].total += 1;
    if (t.completed) byPillar[t.pillar].completed += 1;
    bySlot[t.timeSlot].total += 1;
    if (t.completed) bySlot[t.timeSlot].completed += 1;
  }

  (Object.keys(byPillar) as PillarId[]).forEach((p) => {
    byPillar[p].remaining = byPillar[p].total - byPillar[p].completed;
    byPillar[p].percentage = calcPct(byPillar[p].completed, byPillar[p].total);
  });

  (Object.keys(bySlot) as TimeSlotId[]).forEach((s) => {
    bySlot[s].remaining = bySlot[s].total - bySlot[s].completed;
    bySlot[s].percentage = calcPct(bySlot[s].completed, bySlot[s].total);
  });

  return {
    tasks,
    overall: {
      total,
      completed,
      remaining: total - completed,
      percentage: calcPct(completed, total),
    },
    byPillar,
    bySlot,
  };
}

export function getWeeklyStats(state: WorkspaceState, anchorDateKey: string, lang: Language) {
  const dates = getWeekDates(anchorDateKey, (state.settings.weekStartDay as 0 | 1 | 6) ?? 0);
  const dailyBreakdown = dates.map((d) => {
    const s = getDailyStats(state, d, lang);
    return {
      dateKey: d,
      total: s.overall.total,
      completed: s.overall.completed,
      remaining: s.overall.remaining,
      percentage: s.overall.percentage,
      byPillar: s.byPillar,
    };
  });

  let total = 0;
  let completed = 0;
  const byPillar: Record<PillarId, ProgressStats> = {
    spiritual: { total: 0, completed: 0, remaining: 0, percentage: 0 },
    mental: { total: 0, completed: 0, remaining: 0, percentage: 0 },
    physical: { total: 0, completed: 0, remaining: 0, percentage: 0 },
    relationships: { total: 0, completed: 0, remaining: 0, percentage: 0 },
  };

  let activeDays = 0;
  for (const d of dailyBreakdown) {
    total += d.total;
    completed += d.completed;
    if (d.completed > 0) activeDays += 1;
    (Object.keys(byPillar) as PillarId[]).forEach((p) => {
      byPillar[p].total += d.byPillar[p].total;
      byPillar[p].completed += d.byPillar[p].completed;
    });
  }

  (Object.keys(byPillar) as PillarId[]).forEach((p) => {
    byPillar[p].remaining = byPillar[p].total - byPillar[p].completed;
    byPillar[p].percentage = calcPct(byPillar[p].completed, byPillar[p].total);
  });

  return {
    dates,
    dailyBreakdown,
    overall: {
      total,
      completed,
      remaining: total - completed,
      percentage: calcPct(completed, total),
    },
    consistency: calcPct(activeDays, 7),
    activeDays,
    byPillar,
  };
}

export function getHabitStreaks(state: WorkspaceState, habitId: string, upToDateKey: string) {
  // Calculate best streak across all recorded dates in 2027
  const recordedDates = Object.keys(state.days)
    .filter((d) => state.days[d]?.completedHabitIds?.includes(habitId))
    .sort();

  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of recordedDates) {
    if (prev && shiftDateKey(prev, 1) === d) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > best) best = run;
    prev = d;
  }

  // Calculate current streak ending at upToDateKey (or yesterday if today isn't checked yet)
  let current = 0;
  let cursor = upToDateKey;
  if (!state.days[cursor]?.completedHabitIds?.includes(habitId)) {
    cursor = shiftDateKey(cursor, -1);
  }
  while (state.days[cursor]?.completedHabitIds?.includes(habitId)) {
    current += 1;
    cursor = shiftDateKey(cursor, -1);
    if (cursor < '2027-01-01') break;
  }

  return {
    current,
    best,
    totalCompletions: recordedDates.length,
  };
}

export function getOverallHabitConsistency(
  state: WorkspaceState,
  dates: string[],
  pillarFilter?: PillarId
): number {
  const habits = Object.values(state.habits).filter(
    (h) => !h.archived && (!pillarFilter || h.pillar === pillarFilter)
  );
  if (habits.length === 0 || dates.length === 0) return 0;

  let done = 0;
  const total = habits.length * dates.length;
  for (const d of dates) {
    const doneSet = new Set(state.days[d]?.completedHabitIds ?? []);
    for (const h of habits) {
      if (doneSet.has(h.habitId)) done += 1;
    }
  }
  return calcPct(done, total);
}

export function getGoalStats(state: WorkspaceState, pillarFilter?: PillarId) {
  const pillars: PillarId[] = pillarFilter
    ? [pillarFilter]
    : ['spiritual', 'mental', 'physical', 'relationships'];
  let total = 0;
  let completed = 0;
  for (const p of pillars) {
    const goals = state.pillarNotes[p]?.goals ?? [];
    total += goals.length;
    completed += goals.filter((g) => g.completed).length;
  }
  return { total, completed, percentage: calcPct(completed, total) };
}

export function getYearlyStats(state: WorkspaceState, lang: Language, upToDateKey: string) {
  const allDates = getAll2027Dates();
  let totalCompletedTasks = 0;
  let totalScheduledUpToToday = 0;
  let totalCompletedUpToToday = 0;
  let activeDays = 0;

  const byPillar: Record<PillarId, ProgressStats> = {
    spiritual: { total: 0, completed: 0, remaining: 0, percentage: 0 },
    mental: { total: 0, completed: 0, remaining: 0, percentage: 0 },
    physical: { total: 0, completed: 0, remaining: 0, percentage: 0 },
    relationships: { total: 0, completed: 0, remaining: 0, percentage: 0 },
  };

  const heatmap = allDates.map((dateKey) => {
    const dayRec = state.days[dateKey];
    const hasActivity = Boolean(dayRec && (dayRec.completedIds.length > 0 || dayRec.completedHabitIds.length > 0));

    if (!hasActivity && dateKey > upToDateKey) {
      return { dateKey, count: 0, total: 0, percentage: 0 };
    }

    const stats = getDailyStats(state, dateKey, lang);
    const archivedCount = dayRec?.deletedHistory?.length ?? 0;
    const dayDone = stats.overall.completed + archivedCount;

    if (dayDone > 0 || (dayRec?.completedHabitIds?.length ?? 0) > 0) {
      activeDays += 1;
    }

    totalCompletedTasks += dayDone;

    if (dateKey <= upToDateKey) {
      totalScheduledUpToToday += stats.overall.total;
      totalCompletedUpToToday += stats.overall.completed;
      (Object.keys(byPillar) as PillarId[]).forEach((p) => {
        byPillar[p].total += stats.byPillar[p].total;
        byPillar[p].completed += stats.byPillar[p].completed;
      });
    }

    return {
      dateKey,
      count: stats.overall.completed,
      total: stats.overall.total,
      percentage: stats.overall.percentage,
    };
  });

  (Object.keys(byPillar) as PillarId[]).forEach((p) => {
    byPillar[p].remaining = byPillar[p].total - byPillar[p].completed;
    byPillar[p].percentage = calcPct(byPillar[p].completed, byPillar[p].total);
  });

  const heatmapMap = new Map(heatmap.map((h) => [h.dateKey, h]));
  const monthly = Array.from({ length: 12 }, (_, mIdx) => {
    const mDates = getMonthDates(2027, mIdx);
    let mDone = 0;
    let mTotal = 0;
    let mActive = 0;
    for (const d of mDates) {
      const h = heatmapMap.get(d);
      if (h) {
        mDone += h.count;
        if (d <= upToDateKey || h.count > 0) {
          mTotal += h.total;
        }
        if (h.count > 0) mActive += 1;
      }
    }
    return {
      monthIndex: mIdx,
      completed: mDone,
      total: mTotal,
      activeDays: mActive,
      percentage: calcPct(mDone, mTotal),
    };
  });

  const reflectionCount = Object.values(state.reflections).filter(
    (r) =>
      r.difficulties ||
      r.reasons ||
      r.response ||
      r.doBetter ||
      r.learned ||
      r.achievements ||
      r.gratitude
  ).length;

  return {
    heatmap,
    monthly,
    totalCompletedTasks,
    totalScheduledUpToToday,
    totalCompletedUpToToday,
    annualPercentage: calcPct(totalCompletedUpToToday, totalScheduledUpToToday),
    activeDays,
    byPillar,
    reflectionCount,
    notesCount: Object.keys(state.notes).length,
    habits: Object.values(state.habits).filter((h) => !h.archived) as Habit[],
  };
}

export function checkIsDuplicateInRoutine(
  state: WorkspaceState,
  dateKey: string,
  title: string,
  timeSlot: TimeSlotId
): boolean {
  const version = getEffectiveRoutineVersion(state.routineVersions, dateKey);
  const dow = getDayOfWeek(dateKey);
  const norm = normalizeTitle(title);
  if (!norm) return false;
  return version.items.some(
    (item) =>
      item.dayOfWeek === dow &&
      !item.suspended &&
      item.timeSlot === timeSlot &&
      (normalizeTitle(item.titleAr) === norm || normalizeTitle(item.titleEn) === norm)
  );
}
