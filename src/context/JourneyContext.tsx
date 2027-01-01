import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { buildInitialHandwrittenItems } from '../data/handwrittenSchedule';
import { getTodayKey, sanitizeId } from '../lib/dateUtils';
import { auth, googleProvider, testConnection } from '../lib/firebase';
import { getEffectiveRoutineVersion, getEmptyDayRecord } from '../lib/selectors';
import {
  deleteHabitFromCloud,
  deleteNoteFromCloud,
  loadCloudWorkspace,
  loadLocalWorkspace,
  pushFullWorkspaceToCloud,
  saveLocalWorkspace,
  syncDayToCloud,
  syncHabitToCloud,
  syncNoteToCloud,
  syncPillarNoteToCloud,
  syncReflectionToCloud,
  syncRoutineVersionToCloud,
  syncSettingsToCloud,
  syncTomorrowPlanToCloud,
  syncWeeklyReviewToCloud,
} from '../lib/storage';
import {
  CustomTask,
  DailyReflection,
  DayRecord,
  EditScope,
  Habit,
  Language,
  NavSection,
  OccurrenceOverride,
  PersonalNote,
  PillarGoal,
  PillarId,
  PillarNote,
  Priority,
  ResolvedTask,
  RoutineItem,
  RoutineVersion,
  ThemeMode,
  TimeSlotId,
  TomorrowTaskDraft,
  WeeklyReview,
  WorkspaceState,
} from '../types/journey';

interface TaskUpdatePayload {
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  timeSlot: TimeSlotId;
  pillar: PillarId;
  priority: Priority;
}

interface JourneyContextValue {
  state: WorkspaceState;
  lang: Language;
  theme: ThemeMode;
  activeNav: NavSection;
  setActiveNav: (nav: NavSection) => void;
  selectedDate: string;
  setSelectedDate: (dateKey: string) => void;
  todayKey: string;
  user: User | null;
  authReady: boolean;
  syncStatus: 'local' | 'syncing' | 'synced' | 'error';
  lastSavedAt: string | null;
  setLanguage: (lang: Language) => void;
  setTheme: (theme: ThemeMode) => void;
  setHandwrittenVerified: (verified: boolean) => void;
  signInWithGoogle: () => Promise<void>;
  signOutAccount: () => Promise<void>;
  syncNow: () => Promise<void>;
  toggleTaskCompletion: (dateKey: string, taskId: string) => void;
  addCustomTask: (dateKey: string, task: Omit<CustomTask, 'id' | 'dateKey'>) => void;
  editResolvedTask: (
    dateKey: string,
    task: ResolvedTask,
    payload: TaskUpdatePayload,
    scope: EditScope
  ) => void;
  skipTaskForDay: (dateKey: string, templateItemId: string) => void;
  restoreSkippedTask: (dateKey: string, templateItemId: string) => void;
  deleteTask: (dateKey: string, task: ResolvedTask) => void;
  addRoutineItem: (item: Omit<RoutineItem, 'id' | 'order'>, effectiveFrom?: string) => void;
  updateRoutineItem: (item: RoutineItem, scope: 'template' | 'future', effectiveFrom?: string) => void;
  toggleSuspendRoutineItem: (itemId: string) => void;
  removeRoutineItem: (itemId: string) => void;
  restoreRoutineVersion: (versionId: string) => void;
  resetToHandwrittenSchedule: () => void;
  updateDailyReflection: (dateKey: string, patch: Partial<Omit<DailyReflection, 'dateKey' | 'updatedAt'>>) => void;
  updateWeeklyReview: (weekKey: string, patch: Partial<Omit<WeeklyReview, 'weekKey' | 'updatedAt'>>) => void;
  addTomorrowTask: (targetDateKey: string, draft: Omit<TomorrowTaskDraft, 'id'>) => void;
  updateTomorrowTask: (targetDateKey: string, draft: TomorrowTaskDraft) => void;
  deleteTomorrowTask: (targetDateKey: string, taskId: string) => void;
  updateTomorrowNotes: (targetDateKey: string, notes: string) => void;
  upsertNote: (note: PersonalNote) => void;
  deleteNote: (noteId: string) => void;
  upsertHabit: (habit: Habit) => void;
  deleteHabit: (habitId: string) => void;
  toggleHabitForDate: (dateKey: string, habitId: string) => void;
  updatePillarNotes: (pillarId: PillarId, notes: string) => void;
  addPillarGoal: (pillarId: PillarId, title: string, targetDate?: string) => void;
  togglePillarGoal: (pillarId: PillarId, goalId: string) => void;
  deletePillarGoal: (pillarId: PillarId, goalId: string) => void;
  replaceEntireWorkspace: (next: WorkspaceState) => void;
}

const JourneyContext = createContext<JourneyContextValue | null>(null);

export const JourneyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<WorkspaceState>(() => loadLocalWorkspace());
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [todayKey] = useState<string>(() => getTodayKey());
  const [selectedDate, setSelectedDate] = useState<string>(() => getTodayKey());
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const timersRef = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const stateRef = useRef<WorkspaceState>(state);
  stateRef.current = state;

  const lang = state.settings.language;
  const theme = state.settings.theme;

  // Apply RTL/LTR & dark class on <html>
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  // Persist to localStorage automatically on state change
  useEffect(() => {
    saveLocalWorkspace(state);
    setLastSavedAt(new Date().toISOString());
  }, [state]);

  // Startup connection validation & Auth subscription
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      setAuthReady(true);
      if (u && u.emailVerified) {
        setSyncStatus('syncing');
        try {
          const cloud = await loadCloudWorkspace(u.uid);
          if (cloud) {
            setState(cloud);
            saveLocalWorkspace(cloud);
          } else {
            await pushFullWorkspaceToCloud(u.uid, stateRef.current);
          }
          setSyncStatus('synced');
        } catch {
          setSyncStatus('error');
        }
      } else {
        setSyncStatus('local');
      }
    });
    return () => unsub();
  }, []);

  const scheduleCloudWrite = useCallback(
    (key: string, fn: (uid: string) => Promise<void>, delayMs = 650) => {
      if (!user || !user.emailVerified) return;
      if (timersRef.current[key]) {
        clearTimeout(timersRef.current[key]);
      }
      setSyncStatus('syncing');
      timersRef.current[key] = setTimeout(async () => {
        try {
          await fn(user.uid);
          setSyncStatus('synced');
        } catch {
          setSyncStatus('error');
        }
      }, delayMs);
    },
    [user]
  );

  const setLanguage = useCallback(
    (nextLang: Language) => {
      setState((prev) => {
        const nextSettings = {
          ...prev.settings,
          language: nextLang,
          updatedAt: new Date().toISOString(),
        };
        scheduleCloudWrite('settings', (uid) => syncSettingsToCloud(uid, nextSettings), 200);
        return { ...prev, settings: nextSettings };
      });
    },
    [scheduleCloudWrite]
  );

  const setTheme = useCallback(
    (nextTheme: ThemeMode) => {
      setState((prev) => {
        const nextSettings = {
          ...prev.settings,
          theme: nextTheme,
          updatedAt: new Date().toISOString(),
        };
        scheduleCloudWrite('settings', (uid) => syncSettingsToCloud(uid, nextSettings), 200);
        return { ...prev, settings: nextSettings };
      });
    },
    [scheduleCloudWrite]
  );

  const setHandwrittenVerified = useCallback(
    (verified: boolean) => {
      setState((prev) => {
        const nextSettings = {
          ...prev.settings,
          handwrittenVerified: verified,
          updatedAt: new Date().toISOString(),
        };
        scheduleCloudWrite('settings', (uid) => syncSettingsToCloud(uid, nextSettings), 200);
        return { ...prev, settings: nextSettings };
      });
    },
    [scheduleCloudWrite]
  );

  const signInWithGoogle = useCallback(async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google Sign-In failed:', err);
      setSyncStatus('error');
    }
  }, []);

  const signOutAccount = useCallback(async () => {
    try {
      await signOut(auth);
      setSyncStatus('local');
    } catch (err) {
      console.error('Sign out failed:', err);
    }
  }, []);

  const syncNow = useCallback(async () => {
    if (!user || !user.emailVerified) return;
    setSyncStatus('syncing');
    try {
      await pushFullWorkspaceToCloud(user.uid, stateRef.current);
      setSyncStatus('synced');
    } catch {
      setSyncStatus('error');
    }
  }, [user]);

  const mutateDay = useCallback(
    (dateKey: string, updater: (current: DayRecord) => DayRecord) => {
      setState((prev) => {
        const base = prev.days[dateKey] ?? getEmptyDayRecord(dateKey);
        const updated: DayRecord = {
          ...updater(base),
          updatedAt: new Date().toISOString(),
        };
        scheduleCloudWrite(`day_${dateKey}`, (uid) => syncDayToCloud(uid, updated), 400);
        return {
          ...prev,
          days: { ...prev.days, [dateKey]: updated },
        };
      });
    },
    [scheduleCloudWrite]
  );

  const toggleTaskCompletion = useCallback(
    (dateKey: string, taskId: string) => {
      mutateDay(dateKey, (day) => {
        const exists = day.completedIds.includes(taskId);
        return {
          ...day,
          completedIds: exists
            ? day.completedIds.filter((id) => id !== taskId)
            : [...day.completedIds, taskId],
        };
      });
    },
    [mutateDay]
  );

  const addCustomTask = useCallback(
    (dateKey: string, task: Omit<CustomTask, 'id' | 'dateKey'>) => {
      const id = sanitizeId('task');
      mutateDay(dateKey, (day) => ({
        ...day,
        customTasks: [
          ...day.customTasks,
          { ...task, id, dateKey, source: task.source ?? 'custom' },
        ],
      }));
    },
    [mutateDay]
  );

  const editResolvedTask = useCallback(
    (
      dateKey: string,
      task: ResolvedTask,
      payload: TaskUpdatePayload,
      scope: EditScope
    ) => {
      const now = new Date().toISOString();

      // Custom task edit
      if (task.source === 'custom') {
        mutateDay(dateKey, (day) => ({
          ...day,
          customTasks: day.customTasks.map((ct) =>
            ct.id === task.id
              ? {
                  ...ct,
                  title: lang === 'ar' ? payload.titleAr || payload.titleEn : payload.titleEn || payload.titleAr,
                  description: lang === 'ar' ? payload.descriptionAr : payload.descriptionEn,
                  timeSlot: payload.timeSlot,
                  pillar: payload.pillar,
                  priority: payload.priority,
                }
              : ct
          ),
        }));
        return;
      }

      // Tomorrow plan task edit
      if (task.source === 'tomorrow_plan') {
        const rawId = task.id.replace(/^plan_/, '');
        setState((prev) => {
          const plan = prev.tomorrowPlans[dateKey];
          if (!plan) return prev;
          const nextPlan = {
            ...plan,
            tasks: plan.tasks.map((t) =>
              t.id === rawId
                ? {
                    ...t,
                    title: lang === 'ar' ? payload.titleAr || payload.titleEn : payload.titleEn || payload.titleAr,
                    description: lang === 'ar' ? payload.descriptionAr : payload.descriptionEn,
                    timeSlot: payload.timeSlot,
                    pillar: payload.pillar,
                    priority: payload.priority,
                  }
                : t
            ),
            updatedAt: now,
          };
          scheduleCloudWrite(`tp_${dateKey}`, (uid) => syncTomorrowPlanToCloud(uid, nextPlan), 400);
          return { ...prev, tomorrowPlans: { ...prev.tomorrowPlans, [dateKey]: nextPlan } };
        });
        return;
      }

      // Template recurring task edit with explicit scope!
      const tplId = task.templateItemId ?? task.id;
      if (scope === 'occurrence' || scope === 'day') {
        const ov: OccurrenceOverride = {
          templateItemId: tplId,
          titleAr: payload.titleAr,
          titleEn: payload.titleEn,
          descriptionAr: payload.descriptionAr,
          descriptionEn: payload.descriptionEn,
          timeSlot: payload.timeSlot,
          pillar: payload.pillar,
          priority: payload.priority,
        };
        mutateDay(dateKey, (day) => ({
          ...day,
          overrides: [...day.overrides.filter((o) => o.templateItemId !== tplId), ov],
        }));
      } else if (scope === 'future') {
        setState((prev) => {
          const active = getEffectiveRoutineVersion(prev.routineVersions, dateKey);
          const nextVersionId = sanitizeId('rv');
          const nextItems = active.items.map((it) =>
            it.id === tplId
              ? {
                  ...it,
                  titleAr: payload.titleAr,
                  titleEn: payload.titleEn,
                  descriptionAr: payload.descriptionAr,
                  descriptionEn: payload.descriptionEn,
                  timeSlot: payload.timeSlot,
                  pillar: payload.pillar,
                  priority: payload.priority,
                  needsConfirmation: false,
                }
              : it
          );
          const nextVersion: RoutineVersion = {
            versionId: nextVersionId,
            label: `${lang === 'ar' ? 'تحديث سارٍ من' : 'Updated effective'} ${dateKey}`,
            effectiveFrom: dateKey,
            items: nextItems,
            createdAt: now,
            updatedAt: now,
          };
          // Replace if same effectiveFrom exists, else append
          const others = prev.routineVersions.filter((v) => v.effectiveFrom !== dateKey);
          const kept = others.length === prev.routineVersions.length ? prev.routineVersions : others;
          scheduleCloudWrite(`rv_${nextVersionId}`, (uid) => syncRoutineVersionToCloud(uid, nextVersion), 300);
          return {
            ...prev,
            routineVersions: [...kept, nextVersion].sort((a, b) =>
              a.effectiveFrom.localeCompare(b.effectiveFrom)
            ),
          };
        });
      } else {
        // scope === 'template': update the active master version in place
        setState((prev) => {
          const active = getEffectiveRoutineVersion(prev.routineVersions, dateKey);
          const updated: RoutineVersion = {
            ...active,
            items: active.items.map((it) =>
              it.id === tplId
                ? {
                    ...it,
                    titleAr: payload.titleAr,
                    titleEn: payload.titleEn,
                    descriptionAr: payload.descriptionAr,
                    descriptionEn: payload.descriptionEn,
                    timeSlot: payload.timeSlot,
                    pillar: payload.pillar,
                    priority: payload.priority,
                    needsConfirmation: false,
                  }
                : it
            ),
            updatedAt: now,
          };
          scheduleCloudWrite(`rv_${updated.versionId}`, (uid) => syncRoutineVersionToCloud(uid, updated), 300);
          return {
            ...prev,
            routineVersions: prev.routineVersions.map((v) =>
              v.versionId === updated.versionId ? updated : v
            ),
          };
        });
      }
    },
    [lang, mutateDay, scheduleCloudWrite]
  );

  const skipTaskForDay = useCallback(
    (dateKey: string, templateItemId: string) => {
      mutateDay(dateKey, (day) => ({
        ...day,
        skippedIds: day.skippedIds.includes(templateItemId)
          ? day.skippedIds
          : [...day.skippedIds, templateItemId],
      }));
    },
    [mutateDay]
  );

  const restoreSkippedTask = useCallback(
    (dateKey: string, templateItemId: string) => {
      mutateDay(dateKey, (day) => ({
        ...day,
        skippedIds: day.skippedIds.filter((id) => id !== templateItemId),
      }));
    },
    [mutateDay]
  );

  const deleteTask = useCallback(
    (dateKey: string, task: ResolvedTask) => {
      if (task.source === 'template') {
        // Archive if completed today, then skip today only (preserves master template & history!)
        mutateDay(dateKey, (day) => ({
          ...day,
          skippedIds: day.skippedIds.includes(task.id)
            ? day.skippedIds
            : [...day.skippedIds, task.id],
          deletedHistory: task.completed
            ? [
                ...day.deletedHistory,
                {
                  id: task.id,
                  title: task.displayTitle,
                  timeSlot: task.timeSlot,
                  pillar: task.pillar,
                  dateKey,
                  deletedAt: new Date().toISOString(),
                },
              ]
            : day.deletedHistory,
        }));
        return;
      }

      if (task.source === 'custom') {
        mutateDay(dateKey, (day) => ({
          ...day,
          customTasks: day.customTasks.filter((c) => c.id !== task.id),
          completedIds: day.completedIds.filter((id) => id !== task.id),
          deletedHistory: task.completed
            ? [
                ...day.deletedHistory,
                {
                  id: task.id,
                  title: task.displayTitle,
                  timeSlot: task.timeSlot,
                  pillar: task.pillar,
                  dateKey,
                  deletedAt: new Date().toISOString(),
                },
              ]
            : day.deletedHistory,
        }));
        return;
      }

      if (task.source === 'tomorrow_plan') {
        const rawId = task.id.replace(/^plan_/, '');
        setState((prev) => {
          const plan = prev.tomorrowPlans[dateKey];
          if (!plan) return prev;
          const nextPlan = {
            ...plan,
            tasks: plan.tasks.filter((t) => t.id !== rawId),
            updatedAt: new Date().toISOString(),
          };
          scheduleCloudWrite(`tp_${dateKey}`, (uid) => syncTomorrowPlanToCloud(uid, nextPlan), 400);
          return { ...prev, tomorrowPlans: { ...prev.tomorrowPlans, [dateKey]: nextPlan } };
        });
      }
    },
    [mutateDay, scheduleCloudWrite]
  );

  const addRoutineItem = useCallback(
    (item: Omit<RoutineItem, 'id' | 'order'>, effectiveFrom?: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const targetDate = effectiveFrom ?? '2027-01-01';
        const active = getEffectiveRoutineVersion(prev.routineVersions, targetDate);
        const existingInSlot = active.items.filter(
          (i) => i.dayOfWeek === item.dayOfWeek && i.timeSlot === item.timeSlot
        );
        const newItem: RoutineItem = {
          ...item,
          id: sanitizeId(`tpl_d${item.dayOfWeek}`),
          order: existingInSlot.length + 1,
          sourceNote: 'user_added',
        };
        if (effectiveFrom && effectiveFrom > active.effectiveFrom) {
          const v: RoutineVersion = {
            versionId: sanitizeId('rv'),
            label: `${lang === 'ar' ? 'إضافة روتين من' : 'Routine updated from'} ${effectiveFrom}`,
            effectiveFrom,
            items: [...active.items, newItem],
            createdAt: now,
            updatedAt: now,
          };
          scheduleCloudWrite(`rv_${v.versionId}`, (uid) => syncRoutineVersionToCloud(uid, v), 300);
          return { ...prev, routineVersions: [...prev.routineVersions, v] };
        }
        const updated: RoutineVersion = {
          ...active,
          items: [...active.items, newItem],
          updatedAt: now,
        };
        scheduleCloudWrite(`rv_${updated.versionId}`, (uid) => syncRoutineVersionToCloud(uid, updated), 300);
        return {
          ...prev,
          routineVersions: prev.routineVersions.map((v) =>
            v.versionId === updated.versionId ? updated : v
          ),
        };
      });
    },
    [lang, scheduleCloudWrite]
  );

  const updateRoutineItem = useCallback(
    (item: RoutineItem, scope: 'template' | 'future', effectiveFrom?: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const dateRef = effectiveFrom ?? selectedDate;
        const active = getEffectiveRoutineVersion(prev.routineVersions, dateRef);
        const nextItems = active.items.map((i) =>
          i.id === item.id ? { ...item, needsConfirmation: false } : i
        );
        if (scope === 'future' && effectiveFrom && effectiveFrom > active.effectiveFrom) {
          const v: RoutineVersion = {
            versionId: sanitizeId('rv'),
            label: `${lang === 'ar' ? 'تحديث سارٍ من' : 'Effective from'} ${effectiveFrom}`,
            effectiveFrom,
            items: nextItems,
            createdAt: now,
            updatedAt: now,
          };
          scheduleCloudWrite(`rv_${v.versionId}`, (uid) => syncRoutineVersionToCloud(uid, v), 300);
          return { ...prev, routineVersions: [...prev.routineVersions, v] };
        }
        const updated: RoutineVersion = { ...active, items: nextItems, updatedAt: now };
        scheduleCloudWrite(`rv_${updated.versionId}`, (uid) => syncRoutineVersionToCloud(uid, updated), 300);
        return {
          ...prev,
          routineVersions: prev.routineVersions.map((v) =>
            v.versionId === updated.versionId ? updated : v
          ),
        };
      });
    },
    [lang, scheduleCloudWrite, selectedDate]
  );

  const toggleSuspendRoutineItem = useCallback(
    (itemId: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const active = getEffectiveRoutineVersion(prev.routineVersions, selectedDate);
        const updated: RoutineVersion = {
          ...active,
          items: active.items.map((i) =>
            i.id === itemId ? { ...i, suspended: !i.suspended } : i
          ),
          updatedAt: now,
        };
        scheduleCloudWrite(`rv_${updated.versionId}`, (uid) => syncRoutineVersionToCloud(uid, updated), 300);
        return {
          ...prev,
          routineVersions: prev.routineVersions.map((v) =>
            v.versionId === updated.versionId ? updated : v
          ),
        };
      });
    },
    [scheduleCloudWrite, selectedDate]
  );

  const removeRoutineItem = useCallback(
    (itemId: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const active = getEffectiveRoutineVersion(prev.routineVersions, selectedDate);
        const updated: RoutineVersion = {
          ...active,
          items: active.items.filter((i) => i.id !== itemId),
          updatedAt: now,
        };
        scheduleCloudWrite(`rv_${updated.versionId}`, (uid) => syncRoutineVersionToCloud(uid, updated), 300);
        return {
          ...prev,
          routineVersions: prev.routineVersions.map((v) =>
            v.versionId === updated.versionId ? updated : v
          ),
        };
      });
    },
    [scheduleCloudWrite, selectedDate]
  );

  const restoreRoutineVersion = useCallback(
    (versionId: string) => {
      const now = new Date().toISOString();
      setState((prev) => {
        const target = prev.routineVersions.find((v) => v.versionId === versionId);
        if (!target) return prev;
        const restored: RoutineVersion = {
          versionId: sanitizeId('rv_restored'),
          label: `${lang === 'ar' ? 'استعادة:' : 'Restored:'} ${target.label}`.slice(0, 140),
          effectiveFrom: selectedDate,
          items: target.items,
          createdAt: now,
          updatedAt: now,
        };
        scheduleCloudWrite(`rv_${restored.versionId}`, (uid) => syncRoutineVersionToCloud(uid, restored), 300);
        return {
          ...prev,
          routineVersions: [...prev.routineVersions, restored].sort((a, b) =>
            a.effectiveFrom.localeCompare(b.effectiveFrom)
          ),
        };
      });
    },
    [lang, scheduleCloudWrite, selectedDate]
  );

  const resetToHandwrittenSchedule = useCallback(() => {
    const now = new Date().toISOString();
    const baseVersion: RoutineVersion = {
      versionId: 'v1_handwritten_2027',
      label: lang === 'ar' ? 'البرنامج الأسبوعي الأصلي (مكتوب بخط اليد)' : 'Original Handwritten Schedule',
      effectiveFrom: '2027-01-01',
      items: buildInitialHandwrittenItems(),
      createdAt: now,
      updatedAt: now,
    };
    setState((prev) => {
      scheduleCloudWrite(`rv_${baseVersion.versionId}`, (uid) => syncRoutineVersionToCloud(uid, baseVersion), 300);
      return { ...prev, routineVersions: [baseVersion] };
    });
  }, [lang, scheduleCloudWrite]);

  const updateDailyReflection = useCallback(
    (dateKey: string, patch: Partial<Omit<DailyReflection, 'dateKey' | 'updatedAt'>>) => {
      setState((prev) => {
        const existing: DailyReflection = prev.reflections[dateKey] ?? {
          dateKey,
          difficulties: '',
          reasons: '',
          response: '',
          doBetter: '',
          learned: '',
          achievements: '',
          gratitude: '',
          updatedAt: new Date().toISOString(),
        };
        const updated: DailyReflection = {
          ...existing,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        scheduleCloudWrite(`refl_${dateKey}`, (uid) => syncReflectionToCloud(uid, updated), 900);
        return { ...prev, reflections: { ...prev.reflections, [dateKey]: updated } };
      });
    },
    [scheduleCloudWrite]
  );

  const updateWeeklyReview = useCallback(
    (weekKey: string, patch: Partial<Omit<WeeklyReview, 'weekKey' | 'updatedAt'>>) => {
      setState((prev) => {
        const existing: WeeklyReview = prev.weeklyReviews[weekKey] ?? {
          weekKey,
          biggestDifficulties: '',
          reasons: '',
          handled: '',
          biggestAchievements: '',
          mistakes: '',
          lessonsLearned: '',
          improvements: '',
          nextWeekPriorities: '',
          notes: '',
          updatedAt: new Date().toISOString(),
        };
        const updated: WeeklyReview = {
          ...existing,
          ...patch,
          updatedAt: new Date().toISOString(),
        };
        scheduleCloudWrite(`wr_${weekKey}`, (uid) => syncWeeklyReviewToCloud(uid, updated), 900);
        return { ...prev, weeklyReviews: { ...prev.weeklyReviews, [weekKey]: updated } };
      });
    },
    [scheduleCloudWrite]
  );

  const addTomorrowTask = useCallback(
    (targetDateKey: string, draft: Omit<TomorrowTaskDraft, 'id'>) => {
      const id = sanitizeId('tmr');
      setState((prev) => {
        const existing = prev.tomorrowPlans[targetDateKey] ?? {
          dateKey: targetDateKey,
          tasks: [],
          notes: '',
          updatedAt: new Date().toISOString(),
        };
        const updated = {
          ...existing,
          tasks: [...existing.tasks, { ...draft, id }],
          updatedAt: new Date().toISOString(),
        };
        scheduleCloudWrite(`tp_${targetDateKey}`, (uid) => syncTomorrowPlanToCloud(uid, updated), 400);
        return { ...prev, tomorrowPlans: { ...prev.tomorrowPlans, [targetDateKey]: updated } };
      });
    },
    [scheduleCloudWrite]
  );

  const updateTomorrowTask = useCallback(
    (targetDateKey: string, draft: TomorrowTaskDraft) => {
      setState((prev) => {
        const existing = prev.tomorrowPlans[targetDateKey];
        if (!existing) return prev;
        const updated = {
          ...existing,
          tasks: existing.tasks.map((t) => (t.id === draft.id ? draft : t)),
          updatedAt: new Date().toISOString(),
        };
        scheduleCloudWrite(`tp_${targetDateKey}`, (uid) => syncTomorrowPlanToCloud(uid, updated), 400);
        return { ...prev, tomorrowPlans: { ...prev.tomorrowPlans, [targetDateKey]: updated } };
      });
    },
    [scheduleCloudWrite]
  );

  const deleteTomorrowTask = useCallback(
    (targetDateKey: string, taskId: string) => {
      setState((prev) => {
        const existing = prev.tomorrowPlans[targetDateKey];
        if (!existing) return prev;
        const updated = {
          ...existing,
          tasks: existing.tasks.filter((t) => t.id !== taskId),
          updatedAt: new Date().toISOString(),
        };
        scheduleCloudWrite(`tp_${targetDateKey}`, (uid) => syncTomorrowPlanToCloud(uid, updated), 400);
        return { ...prev, tomorrowPlans: { ...prev.tomorrowPlans, [targetDateKey]: updated } };
      });
    },
    [scheduleCloudWrite]
  );

  const updateTomorrowNotes = useCallback(
    (targetDateKey: string, notes: string) => {
      setState((prev) => {
        const existing = prev.tomorrowPlans[targetDateKey] ?? {
          dateKey: targetDateKey,
          tasks: [],
          notes: '',
          updatedAt: new Date().toISOString(),
        };
        const updated = { ...existing, notes, updatedAt: new Date().toISOString() };
        scheduleCloudWrite(`tp_${targetDateKey}`, (uid) => syncTomorrowPlanToCloud(uid, updated), 900);
        return { ...prev, tomorrowPlans: { ...prev.tomorrowPlans, [targetDateKey]: updated } };
      });
    },
    [scheduleCloudWrite]
  );

  const upsertNote = useCallback(
    (note: PersonalNote) => {
      const updated = { ...note, updatedAt: new Date().toISOString() };
      setState((prev) => {
        scheduleCloudWrite(`note_${updated.noteId}`, (uid) => syncNoteToCloud(uid, updated), 800);
        return { ...prev, notes: { ...prev.notes, [updated.noteId]: updated } };
      });
    },
    [scheduleCloudWrite]
  );

  const deleteNote = useCallback(
    (noteId: string) => {
      setState((prev) => {
        const next = { ...prev.notes };
        delete next[noteId];
        scheduleCloudWrite(`del_note_${noteId}`, (uid) => deleteNoteFromCloud(uid, noteId), 200);
        return { ...prev, notes: next };
      });
    },
    [scheduleCloudWrite]
  );

  const upsertHabit = useCallback(
    (habit: Habit) => {
      const updated = { ...habit, updatedAt: new Date().toISOString() };
      setState((prev) => {
        scheduleCloudWrite(`habit_${updated.habitId}`, (uid) => syncHabitToCloud(uid, updated), 400);
        return { ...prev, habits: { ...prev.habits, [updated.habitId]: updated } };
      });
    },
    [scheduleCloudWrite]
  );

  const deleteHabit = useCallback(
    (habitId: string) => {
      setState((prev) => {
        const next = { ...prev.habits };
        delete next[habitId];
        scheduleCloudWrite(`del_habit_${habitId}`, (uid) => deleteHabitFromCloud(uid, habitId), 200);
        return { ...prev, habits: next };
      });
    },
    [scheduleCloudWrite]
  );

  const toggleHabitForDate = useCallback(
    (dateKey: string, habitId: string) => {
      mutateDay(dateKey, (day) => {
        const exists = day.completedHabitIds.includes(habitId);
        return {
          ...day,
          completedHabitIds: exists
            ? day.completedHabitIds.filter((id) => id !== habitId)
            : [...day.completedHabitIds, habitId],
        };
      });
    },
    [mutateDay]
  );

  const updatePillarNotes = useCallback(
    (pillarId: PillarId, notes: string) => {
      setState((prev) => {
        const updated: PillarNote = {
          ...prev.pillarNotes[pillarId],
          notes,
          updatedAt: new Date().toISOString(),
        };
        scheduleCloudWrite(`pn_${pillarId}`, (uid) => syncPillarNoteToCloud(uid, updated), 900);
        return { ...prev, pillarNotes: { ...prev.pillarNotes, [pillarId]: updated } };
      });
    },
    [scheduleCloudWrite]
  );

  const addPillarGoal = useCallback(
    (pillarId: PillarId, title: string, targetDate?: string) => {
      const goal: PillarGoal = {
        id: sanitizeId('goal'),
        title,
        completed: false,
        targetDate: targetDate || '2027-12-31',
      };
      setState((prev) => {
        const current = prev.pillarNotes[pillarId];
        const updated: PillarNote = {
          ...current,
          goals: [...current.goals, goal],
          updatedAt: new Date().toISOString(),
        };
        scheduleCloudWrite(`pn_${pillarId}`, (uid) => syncPillarNoteToCloud(uid, updated), 400);
        return { ...prev, pillarNotes: { ...prev.pillarNotes, [pillarId]: updated } };
      });
    },
    [scheduleCloudWrite]
  );

  const togglePillarGoal = useCallback(
    (pillarId: PillarId, goalId: string) => {
      setState((prev) => {
        const current = prev.pillarNotes[pillarId];
        const updated: PillarNote = {
          ...current,
          goals: current.goals.map((g) => (g.id === goalId ? { ...g, completed: !g.completed } : g)),
          updatedAt: new Date().toISOString(),
        };
        scheduleCloudWrite(`pn_${pillarId}`, (uid) => syncPillarNoteToCloud(uid, updated), 400);
        return { ...prev, pillarNotes: { ...prev.pillarNotes, [pillarId]: updated } };
      });
    },
    [scheduleCloudWrite]
  );

  const deletePillarGoal = useCallback(
    (pillarId: PillarId, goalId: string) => {
      setState((prev) => {
        const current = prev.pillarNotes[pillarId];
        const updated: PillarNote = {
          ...current,
          goals: current.goals.filter((g) => g.id !== goalId),
          updatedAt: new Date().toISOString(),
        };
        scheduleCloudWrite(`pn_${pillarId}`, (uid) => syncPillarNoteToCloud(uid, updated), 400);
        return { ...prev, pillarNotes: { ...prev.pillarNotes, [pillarId]: updated } };
      });
    },
    [scheduleCloudWrite]
  );

  const replaceEntireWorkspace = useCallback((next: WorkspaceState) => {
    setState(next);
    saveLocalWorkspace(next);
    if (user && user.emailVerified) {
      setSyncStatus('syncing');
      pushFullWorkspaceToCloud(user.uid, next)
        .then(() => setSyncStatus('synced'))
        .catch(() => setSyncStatus('error'));
    }
  }, [user]);

  return (
    <JourneyContext.Provider
      value={{
        state,
        lang,
        theme,
        activeNav,
        setActiveNav,
        selectedDate,
        setSelectedDate,
        todayKey,
        user,
        authReady,
        syncStatus,
        lastSavedAt,
        setLanguage,
        setTheme,
        setHandwrittenVerified,
        signInWithGoogle,
        signOutAccount,
        syncNow,
        toggleTaskCompletion,
        addCustomTask,
        editResolvedTask,
        skipTaskForDay,
        restoreSkippedTask,
        deleteTask,
        addRoutineItem,
        updateRoutineItem,
        toggleSuspendRoutineItem,
        removeRoutineItem,
        restoreRoutineVersion,
        resetToHandwrittenSchedule,
        updateDailyReflection,
        updateWeeklyReview,
        addTomorrowTask,
        updateTomorrowTask,
        deleteTomorrowTask,
        updateTomorrowNotes,
        upsertNote,
        deleteNote,
        upsertHabit,
        deleteHabit,
        toggleHabitForDate,
        updatePillarNotes,
        addPillarGoal,
        togglePillarGoal,
        deletePillarGoal,
        replaceEntireWorkspace,
      }}
    >
      {children}
    </JourneyContext.Provider>
  );
};

export function useJourney(): JourneyContextValue {
  const ctx = useContext(JourneyContext);
  if (!ctx) throw new Error('useJourney must be used within JourneyProvider');
  return ctx;
}
