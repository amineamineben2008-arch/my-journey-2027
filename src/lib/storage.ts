import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { buildInitialWorkspace } from '../data/handwrittenSchedule';
import {
  DailyReflection,
  DayRecord,
  Habit,
  PersonalNote,
  PillarId,
  PillarNote,
  RoutineVersion,
  TomorrowPlan,
  UserSettings,
  WeeklyReview,
  WorkspaceState,
} from '../types/journey';
import { db, handleFirestoreError, OperationType } from './firebase';

const STORAGE_KEY = 'my_journey_2027_workspace_v1';

export function loadLocalWorkspace(): WorkspaceState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialWorkspace();
    const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
    const fallback = buildInitialWorkspace();
    return {
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) },
      routineVersions:
        Array.isArray(parsed.routineVersions) && parsed.routineVersions.length > 0
          ? parsed.routineVersions
          : fallback.routineVersions,
      days: parsed.days ?? {},
      reflections: parsed.reflections ?? {},
      weeklyReviews: parsed.weeklyReviews ?? {},
      tomorrowPlans: parsed.tomorrowPlans ?? {},
      notes: parsed.notes ?? {},
      habits:
        parsed.habits && Object.keys(parsed.habits).length > 0
          ? parsed.habits
          : fallback.habits,
      pillarNotes: {
        spiritual: parsed.pillarNotes?.spiritual ?? fallback.pillarNotes.spiritual,
        mental: parsed.pillarNotes?.mental ?? fallback.pillarNotes.mental,
        physical: parsed.pillarNotes?.physical ?? fallback.pillarNotes.physical,
        relationships: parsed.pillarNotes?.relationships ?? fallback.pillarNotes.relationships,
      },
    };
  } catch {
    return buildInitialWorkspace();
  }
}

export function saveLocalWorkspace(state: WorkspaceState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.warn('Could not save to localStorage:', err);
  }
}

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function clampStr(v: unknown, max: number): string {
  return String(v ?? '').slice(0, max);
}

// --- Firestore Sync Helpers (strictly matching firestore.rules schema) ---
export async function syncSettingsToCloud(uid: string, settings: UserSettings): Promise<void> {
  const path = `users/${uid}/settings/prefs`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      language: settings.language === 'en' ? 'en' : 'ar',
      theme: settings.theme === 'dark' ? 'dark' : 'light',
      weekStartDay: Number.isInteger(settings.weekStartDay) ? settings.weekStartDay : 0,
      handwrittenVerified: Boolean(settings.handwrittenVerified),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncRoutineVersionToCloud(
  uid: string,
  version: RoutineVersion
): Promise<void> {
  const path = `users/${uid}/routineVersions/${version.versionId}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      versionId: version.versionId,
      label: clampStr(version.label, 160),
      effectiveFrom: version.effectiveFrom,
      items: version.items.slice(0, 250),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncDayToCloud(uid: string, day: DayRecord): Promise<void> {
  const path = `users/${uid}/days/${day.dateKey}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      dateKey: day.dateKey,
      completedIds: day.completedIds.slice(0, 250),
      skippedIds: day.skippedIds.slice(0, 150),
      overrides: day.overrides.slice(0, 100),
      customTasks: day.customTasks.slice(0, 100),
      completedHabitIds: day.completedHabitIds.slice(0, 100),
      deletedHistory: day.deletedHistory.slice(0, 100),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncReflectionToCloud(
  uid: string,
  entry: DailyReflection
): Promise<void> {
  const path = `users/${uid}/reflections/${entry.dateKey}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      dateKey: entry.dateKey,
      difficulties: clampStr(entry.difficulties, 5000),
      reasons: clampStr(entry.reasons, 5000),
      response: clampStr(entry.response, 5000),
      doBetter: clampStr(entry.doBetter, 5000),
      learned: clampStr(entry.learned, 5000),
      achievements: clampStr(entry.achievements, 5000),
      gratitude: clampStr(entry.gratitude, 5000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncWeeklyReviewToCloud(
  uid: string,
  review: WeeklyReview
): Promise<void> {
  const path = `users/${uid}/weeklyReviews/${review.weekKey}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      weekKey: review.weekKey,
      biggestDifficulties: clampStr(review.biggestDifficulties, 5000),
      reasons: clampStr(review.reasons, 5000),
      handled: clampStr(review.handled, 5000),
      biggestAchievements: clampStr(review.biggestAchievements, 5000),
      mistakes: clampStr(review.mistakes, 5000),
      lessonsLearned: clampStr(review.lessonsLearned, 5000),
      improvements: clampStr(review.improvements, 5000),
      nextWeekPriorities: clampStr(review.nextWeekPriorities, 5000),
      notes: clampStr(review.notes, 8000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncTomorrowPlanToCloud(
  uid: string,
  plan: TomorrowPlan
): Promise<void> {
  const path = `users/${uid}/tomorrowPlans/${plan.dateKey}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      dateKey: plan.dateKey,
      tasks: plan.tasks.slice(0, 100),
      notes: clampStr(plan.notes, 5000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncNoteToCloud(uid: string, note: PersonalNote): Promise<void> {
  const path = `users/${uid}/notes/${note.noteId}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      noteId: note.noteId,
      title: clampStr(note.title, 240),
      content: clampStr(note.content, 20000),
      category: clampStr(note.category, 80),
      pillar: note.pillar,
      dateKey: note.dateKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteNoteFromCloud(uid: string, noteId: string): Promise<void> {
  const path = `users/${uid}/notes/${noteId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncHabitToCloud(uid: string, habit: Habit): Promise<void> {
  const path = `users/${uid}/habits/${habit.habitId}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      habitId: habit.habitId,
      titleAr: clampStr(habit.titleAr, 160),
      titleEn: clampStr(habit.titleEn, 160),
      description: clampStr(habit.description, 600),
      pillar: habit.pillar,
      targetPerWeek: Math.min(7, Math.max(1, Math.round(habit.targetPerWeek))),
      archived: Boolean(habit.archived),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteHabitFromCloud(uid: string, habitId: string): Promise<void> {
  const path = `users/${uid}/habits/${habitId}`;
  try {
    await deleteDoc(doc(db, path));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function syncPillarNoteToCloud(uid: string, pn: PillarNote): Promise<void> {
  const path = `users/${uid}/pillarNotes/${pn.pillarId}`;
  try {
    await setDoc(doc(db, path), {
      ownerId: uid,
      pillarId: pn.pillarId,
      notes: clampStr(pn.notes, 10000),
      goals: pn.goals.slice(0, 50),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadCloudWorkspace(uid: string): Promise<WorkspaceState | null> {
  try {
    const [
      settingsSnap,
      rvSnap,
      daysSnap,
      reflSnap,
      wrSnap,
      tpSnap,
      notesSnap,
      habitsSnap,
      pnSnap,
    ] = await Promise.all([
      getDocs(collection(db, `users/${uid}/settings`)).catch((e) => {
        handleFirestoreError(e, OperationType.LIST, `users/${uid}/settings`);
      }),
      getDocs(collection(db, `users/${uid}/routineVersions`)).catch((e) => {
        handleFirestoreError(e, OperationType.LIST, `users/${uid}/routineVersions`);
      }),
      getDocs(collection(db, `users/${uid}/days`)).catch((e) => {
        handleFirestoreError(e, OperationType.LIST, `users/${uid}/days`);
      }),
      getDocs(collection(db, `users/${uid}/reflections`)).catch((e) => {
        handleFirestoreError(e, OperationType.LIST, `users/${uid}/reflections`);
      }),
      getDocs(collection(db, `users/${uid}/weeklyReviews`)).catch((e) => {
        handleFirestoreError(e, OperationType.LIST, `users/${uid}/weeklyReviews`);
      }),
      getDocs(collection(db, `users/${uid}/tomorrowPlans`)).catch((e) => {
        handleFirestoreError(e, OperationType.LIST, `users/${uid}/tomorrowPlans`);
      }),
      getDocs(collection(db, `users/${uid}/notes`)).catch((e) => {
        handleFirestoreError(e, OperationType.LIST, `users/${uid}/notes`);
      }),
      getDocs(collection(db, `users/${uid}/habits`)).catch((e) => {
        handleFirestoreError(e, OperationType.LIST, `users/${uid}/habits`);
      }),
      getDocs(collection(db, `users/${uid}/pillarNotes`)).catch((e) => {
        handleFirestoreError(e, OperationType.LIST, `users/${uid}/pillarNotes`);
      }),
    ]);

    if (rvSnap.empty && daysSnap.empty && notesSnap.empty && habitsSnap.empty) {
      return null; // Brand new cloud account; caller can push local state up
    }

    const base = buildInitialWorkspace();
    const prefsDoc = settingsSnap.docs[0]?.data();
    const settings: UserSettings = prefsDoc
      ? {
          language: prefsDoc.language === 'en' ? 'en' : 'ar',
          theme: prefsDoc.theme === 'dark' ? 'dark' : 'light',
          weekStartDay: prefsDoc.weekStartDay ?? 0,
          handwrittenVerified: Boolean(prefsDoc.handwrittenVerified),
          updatedAt: tsToIso(prefsDoc.updatedAt),
        }
      : base.settings;

    const routineVersions: RoutineVersion[] = rvSnap.empty
      ? base.routineVersions
      : rvSnap.docs.map((d) => {
          const data = d.data();
          return {
            versionId: data.versionId,
            label: data.label,
            effectiveFrom: data.effectiveFrom,
            items: Array.isArray(data.items) ? data.items : [],
            createdAt: tsToIso(data.createdAt),
            updatedAt: tsToIso(data.updatedAt),
          };
        });

    const days: Record<string, DayRecord> = {};
    daysSnap.docs.forEach((d) => {
      const data = d.data();
      days[data.dateKey] = {
        dateKey: data.dateKey,
        completedIds: data.completedIds ?? [],
        skippedIds: data.skippedIds ?? [],
        overrides: data.overrides ?? [],
        customTasks: data.customTasks ?? [],
        completedHabitIds: data.completedHabitIds ?? [],
        deletedHistory: data.deletedHistory ?? [],
        updatedAt: tsToIso(data.updatedAt),
      };
    });

    const reflections: Record<string, DailyReflection> = {};
    reflSnap.docs.forEach((d) => {
      const data = d.data();
      reflections[data.dateKey] = {
        dateKey: data.dateKey,
        difficulties: data.difficulties ?? '',
        reasons: data.reasons ?? '',
        response: data.response ?? '',
        doBetter: data.doBetter ?? '',
        learned: data.learned ?? '',
        achievements: data.achievements ?? '',
        gratitude: data.gratitude ?? '',
        updatedAt: tsToIso(data.updatedAt),
      };
    });

    const weeklyReviews: Record<string, WeeklyReview> = {};
    wrSnap.docs.forEach((d) => {
      const data = d.data();
      weeklyReviews[data.weekKey] = {
        weekKey: data.weekKey,
        biggestDifficulties: data.biggestDifficulties ?? '',
        reasons: data.reasons ?? '',
        handled: data.handled ?? '',
        biggestAchievements: data.biggestAchievements ?? '',
        mistakes: data.mistakes ?? '',
        lessonsLearned: data.lessonsLearned ?? '',
        improvements: data.improvements ?? '',
        nextWeekPriorities: data.nextWeekPriorities ?? '',
        notes: data.notes ?? '',
        updatedAt: tsToIso(data.updatedAt),
      };
    });

    const tomorrowPlans: Record<string, TomorrowPlan> = {};
    tpSnap.docs.forEach((d) => {
      const data = d.data();
      tomorrowPlans[data.dateKey] = {
        dateKey: data.dateKey,
        tasks: data.tasks ?? [],
        notes: data.notes ?? '',
        updatedAt: tsToIso(data.updatedAt),
      };
    });

    const notes: Record<string, PersonalNote> = {};
    notesSnap.docs.forEach((d) => {
      const data = d.data();
      notes[data.noteId] = {
        noteId: data.noteId,
        title: data.title ?? '',
        content: data.content ?? '',
        category: data.category ?? '',
        pillar: data.pillar ?? 'general',
        dateKey: data.dateKey ?? '2027-01-01',
        createdAt: tsToIso(data.createdAt),
        updatedAt: tsToIso(data.updatedAt),
      };
    });

    const habits: Record<string, Habit> = habitsSnap.empty ? base.habits : {};
    habitsSnap.docs.forEach((d) => {
      const data = d.data();
      habits[data.habitId] = {
        habitId: data.habitId,
        titleAr: data.titleAr ?? '',
        titleEn: data.titleEn ?? '',
        description: data.description ?? '',
        pillar: data.pillar ?? 'spiritual',
        targetPerWeek: data.targetPerWeek ?? 7,
        archived: Boolean(data.archived),
        createdAt: tsToIso(data.createdAt),
        updatedAt: tsToIso(data.updatedAt),
      };
    });

    const pillarNotes = { ...base.pillarNotes };
    pnSnap.docs.forEach((d) => {
      const data = d.data();
      const pid = data.pillarId as PillarId;
      if (pid in pillarNotes) {
        pillarNotes[pid] = {
          pillarId: pid,
          notes: data.notes ?? '',
          goals: Array.isArray(data.goals) ? data.goals : [],
          updatedAt: tsToIso(data.updatedAt),
        };
      }
    });

    return {
      settings,
      routineVersions,
      days,
      reflections,
      weeklyReviews,
      tomorrowPlans,
      notes,
      habits,
      pillarNotes,
    };
  } catch {
    return null;
  }
}

export async function pushFullWorkspaceToCloud(
  uid: string,
  state: WorkspaceState
): Promise<void> {
  // Keep writes minimal and ordered
  await syncSettingsToCloud(uid, state.settings);
  for (const v of state.routineVersions.slice(0, 10)) {
    await syncRoutineVersionToCloud(uid, v);
  }
  for (const h of Object.values(state.habits).slice(0, 20)) {
    await syncHabitToCloud(uid, h);
  }
  for (const pn of Object.values(state.pillarNotes)) {
    await syncPillarNoteToCloud(uid, pn);
  }
  for (const d of Object.values(state.days).slice(0, 50)) {
    await syncDayToCloud(uid, d);
  }
  for (const r of Object.values(state.reflections).slice(0, 50)) {
    await syncReflectionToCloud(uid, r);
  }
  for (const wr of Object.values(state.weeklyReviews).slice(0, 20)) {
    await syncWeeklyReviewToCloud(uid, wr);
  }
  for (const tp of Object.values(state.tomorrowPlans).slice(0, 20)) {
    await syncTomorrowPlanToCloud(uid, tp);
  }
  for (const n of Object.values(state.notes).slice(0, 50)) {
    await syncNoteToCloud(uid, n);
  }
}

// Keep unused lint check clean if query limit is used later
export { limit };

export function exportWorkspaceJson(state: WorkspaceState): string {
  return JSON.stringify(
    {
      app: 'MY JOURNEY 2027',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: state,
    },
    null,
    2
  );
}

export function parseBackupJson(raw: string): WorkspaceState | null {
  try {
    const parsed = JSON.parse(raw);
    const data = parsed?.data ?? parsed;
    if (!data || !Array.isArray(data.routineVersions) || !data.settings) {
      return null;
    }
    const base = buildInitialWorkspace();
    return {
      settings: { ...base.settings, ...data.settings },
      routineVersions: data.routineVersions,
      days: data.days ?? {},
      reflections: data.reflections ?? {},
      weeklyReviews: data.weeklyReviews ?? {},
      tomorrowPlans: data.tomorrowPlans ?? {},
      notes: data.notes ?? {},
      habits: data.habits ?? base.habits,
      pillarNotes: {
        spiritual: data.pillarNotes?.spiritual ?? base.pillarNotes.spiritual,
        mental: data.pillarNotes?.mental ?? base.pillarNotes.mental,
        physical: data.pillarNotes?.physical ?? base.pillarNotes.physical,
        relationships: data.pillarNotes?.relationships ?? base.pillarNotes.relationships,
      },
    };
  } catch {
    return null;
  }
}
