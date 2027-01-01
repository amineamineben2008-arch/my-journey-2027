export type Language = 'ar' | 'en';
export type ThemeMode = 'light' | 'dark';

export type PillarId = 'spiritual' | 'mental' | 'physical' | 'relationships';
export type NotePillarId = PillarId | 'general';

export type TimeSlotId =
  | '00_07'
  | '07_10'
  | '10_13'
  | '13_16'
  | '16_18'
  | '18_19';

export type Priority = 'high' | 'medium' | 'low';

export type NavSection =
  | 'dashboard'
  | 'weekly-routine'
  | 'daily-planner'
  | 'pillar-spiritual'
  | 'pillar-mental'
  | 'pillar-physical'
  | 'pillar-relationships'
  | 'habits'
  | 'daily-reflection'
  | 'tomorrow-plan'
  | 'notes'
  | 'weekly-review'
  | 'yearly-progress'
  | 'settings';

export type EditScope = 'occurrence' | 'day' | 'future' | 'template';

export interface RoutineItem {
  id: string;
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday
  timeSlot: TimeSlotId;
  order: number;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  pillar: PillarId;
  priority: Priority;
  sourceNote?: string; // e.g., 'resolved_from_slash' | 'handwritten_original' | 'unclear_verify' | 'margin_note'
  repeatedFromDay?: number; // original day index when resolved from / or //
  suspended?: boolean;
  needsConfirmation?: boolean;
  /** Optional unique key linking equivalent recurring items across days */
  seriesKey?: string;
}

export interface RoutineVersion {
  versionId: string;
  label: string;
  effectiveFrom: string; // YYYY-MM-DD
  items: RoutineItem[];
  createdAt: string; // ISO string locally, Timestamp in Firestore
  updatedAt: string;
}

export interface OccurrenceOverride {
  templateItemId: string;
  titleAr?: string;
  titleEn?: string;
  descriptionAr?: string;
  descriptionEn?: string;
  timeSlot?: TimeSlotId;
  pillar?: PillarId;
  priority?: Priority;
}

export interface CustomTask {
  id: string;
  title: string;
  description: string;
  timeSlot: TimeSlotId;
  pillar: PillarId;
  priority: Priority;
  dateKey: string;
  source?: 'custom' | 'tomorrow_plan';
  seriesKey?: string;
}

export interface ArchivedCompletedTask {
  id: string;
  title: string;
  timeSlot: TimeSlotId;
  pillar: PillarId;
  dateKey: string;
  deletedAt: string;
}

export interface DayRecord {
  dateKey: string;
  completedIds: string[];
  skippedIds: string[];
  overrides: OccurrenceOverride[];
  customTasks: CustomTask[];
  completedHabitIds: string[];
  deletedHistory: ArchivedCompletedTask[];
  updatedAt: string;
}

export interface ResolvedTask {
  id: string;
  source: 'template' | 'custom' | 'tomorrow_plan';
  templateItemId?: string;
  seriesKey?: string;
  titleAr: string;
  titleEn: string;
  displayTitle: string;
  descriptionAr: string;
  descriptionEn: string;
  displayDescription: string;
  timeSlot: TimeSlotId;
  pillar: PillarId;
  priority: Priority;
  order: number;
  completed: boolean;
  isOverride?: boolean;
  isRepeatedFromSlash?: boolean;
  repeatedFromDay?: number;
  needsConfirmation?: boolean;
  sourceNote?: string;
  dateKey: string;
}

export interface DailyReflection {
  dateKey: string;
  difficulties: string;
  reasons: string;
  response: string;
  doBetter: string;
  learned: string;
  achievements: string;
  gratitude: string;
  updatedAt: string;
}

export interface WeeklyReview {
  weekKey: string; // YYYY-WXX
  biggestDifficulties: string;
  reasons: string;
  handled: string;
  biggestAchievements: string;
  mistakes: string;
  lessonsLearned: string;
  improvements: string;
  nextWeekPriorities: string;
  notes: string;
  updatedAt: string;
}

export interface TomorrowTaskDraft {
  id: string;
  title: string;
  description: string;
  timeSlot: TimeSlotId;
  pillar: PillarId;
  priority: Priority;
}

export interface TomorrowPlan {
  dateKey: string; // target date this plan is FOR
  tasks: TomorrowTaskDraft[];
  notes: string;
  updatedAt: string;
}

export interface PersonalNote {
  noteId: string;
  title: string;
  content: string;
  category: string;
  pillar: NotePillarId;
  dateKey: string;
  createdAt: string;
  updatedAt: string;
}

export interface Habit {
  habitId: string;
  titleAr: string;
  titleEn: string;
  description: string;
  pillar: PillarId;
  targetPerWeek: number;
  archived: boolean;
  fromMarginNote?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PillarGoal {
  id: string;
  title: string;
  completed: boolean;
  targetDate?: string;
}

export interface PillarNote {
  pillarId: PillarId;
  notes: string;
  goals: PillarGoal[];
  updatedAt: string;
}

export interface UserSettings {
  language: Language;
  theme: ThemeMode;
  weekStartDay: number; // 0 = Sunday
  handwrittenVerified: boolean;
  updatedAt: string;
}

export interface WorkspaceState {
  settings: UserSettings;
  routineVersions: RoutineVersion[];
  days: Record<string, DayRecord>;
  reflections: Record<string, DailyReflection>;
  weeklyReviews: Record<string, WeeklyReview>;
  tomorrowPlans: Record<string, TomorrowPlan>;
  notes: Record<string, PersonalNote>;
  habits: Record<string, Habit>;
  pillarNotes: Record<PillarId, PillarNote>;
}

export interface TimeSlotMeta {
  id: TimeSlotId;
  label: string;
  shortLabel: string;
  startHour: number;
  endHour: number;
}
