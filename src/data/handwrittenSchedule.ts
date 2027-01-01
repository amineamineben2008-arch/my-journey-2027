import { Habit, PillarId, PillarNote, RoutineItem, RoutineVersion, TimeSlotMeta, WorkspaceState } from '../types/journey';

export const TIME_SLOTS: TimeSlotMeta[] = [
  { id: '00_07', label: '00:00–07:00', shortLabel: '00–07', startHour: 0, endHour: 7 },
  { id: '07_10', label: '07:00–10:00', shortLabel: '07–10', startHour: 7, endHour: 10 },
  { id: '10_13', label: '10:00–13:00', shortLabel: '10–13', startHour: 10, endHour: 13 },
  { id: '13_16', label: '13:00–16:00', shortLabel: '13–16', startHour: 13, endHour: 16 },
  { id: '16_18', label: '16:00–18:00', shortLabel: '16–18', startHour: 16, endHour: 18 },
  { id: '18_19', label: '18:00–19:00', shortLabel: '18–19', startHour: 18, endHour: 19 },
];

export const HANDWRITTEN_IMAGE_PATH = '/assets/aistudio/20270101_091852-Picsart-AiImageEnhancer_0a8e25eb.jpg';

/**
 * Exact digitization of the attached handwritten Arabic weekly timetable.
 *
 * All slash repetition symbols (`/`, `//`, `"`) from the original paper table
 * are resolved automatically into complete recurring tasks carrying their
 * original task name, time period, and life pillar—never displayed as slashes.
 *
 * Original day rows (Sunday -> Saturday):
 * - Sunday (الأحد)
 * - Monday (الاثنين)
 * - Tuesday (الثلاثاء)
 * - Wednesday (الأربعاء)
 * - Thursday (الخميس)
 * - Friday (الجمعة)
 * - Saturday (السبت)
 */

interface SlotSeed {
  seriesKey: string;
  order: number;
  titleAr: string;
  titleEn: string;
  descriptionAr: string;
  descriptionEn: string;
  pillar: PillarId;
  priority: 'high' | 'medium' | 'low';
  repeatedFromDay?: number;
  needsConfirmation?: boolean;
  sourceNote?: string;
}

const MORNING_00_07: Omit<SlotSeed, 'repeatedFromDay'>[] = [
  {
    seriesKey: 'night_prayer',
    order: 1,
    titleAr: 'قيام الليل',
    titleEn: 'Night Prayer (Qiyam al-Layl)',
    descriptionAr: 'صلاة وخشوع في جوف الليل قبل الفجر.',
    descriptionEn: 'Voluntary night prayer before Fajr.',
    pillar: 'spiritual',
    priority: 'high',
  },
  {
    seriesKey: 'fajr_prayer',
    order: 2,
    titleAr: 'صلاة الفجر',
    titleEn: 'Fajr Prayer',
    descriptionAr: 'أداء صلاة الفجر في وقتها.',
    descriptionEn: 'Performing Fajr prayer on time.',
    pillar: 'spiritual',
    priority: 'high',
  },
  {
    seriesKey: 'morning_adhkar',
    order: 3,
    titleAr: 'أذكار الصباح',
    titleEn: 'Morning Remembrance',
    descriptionAr: 'تلاوة أذكار الصباح كاملة.',
    descriptionEn: 'Reciting morning remembrance (Adhkar).',
    pillar: 'spiritual',
    priority: 'high',
  },
  {
    seriesKey: 'drink_coffee',
    order: 4,
    titleAr: 'شرب قهوة',
    titleEn: 'Drink Coffee',
    descriptionAr: 'بداية هادئة للصباح والاستعداد ليوم منضبط.',
    descriptionEn: 'Calm morning coffee routine to begin the day.',
    pillar: 'physical',
    priority: 'low',
  },
];

const MORNING_07_10: Omit<SlotSeed, 'repeatedFromDay'>[] = [
  {
    seriesKey: 'english_study',
    order: 1,
    titleAr: 'إنجليزية',
    titleEn: 'English Language Study',
    descriptionAr: 'دراسة وتطوير اللغة الإنجليزية بانتظام.',
    descriptionEn: 'Focused English learning and practice.',
    pillar: 'mental',
    priority: 'high',
  },
  {
    seriesKey: 'annex_study',
    order: 2,
    titleAr: 'ملحقة (دراسة مواد المدرسة العليا في البيت)',
    titleEn: 'Annex Study (Higher School Home Review)',
    descriptionAr: 'دراسة مواد الملحقة التابعة للمدرسة العليا في البيت.',
    descriptionEn: 'Home study on subjects related to the Higher School annex (الملحقة).',
    pillar: 'mental',
    priority: 'high',
  },
  {
    seriesKey: 'ebooks',
    order: 3,
    titleAr: 'كتب إلكترونية',
    titleEn: 'Electronic Books & Summaries',
    descriptionAr: 'قراءة الكتب الإلكترونية وإعداد الملخصات.',
    descriptionEn: 'Reading electronic books and preparing summaries.',
    pillar: 'mental',
    priority: 'medium',
  },
];

const EVENING_WALK_FAMILY: Omit<SlotSeed, 'repeatedFromDay'>[] = [
  {
    seriesKey: 'walking',
    order: 1,
    titleAr: 'مشي',
    titleEn: 'Walking',
    descriptionAr: 'الفترة المخصصة (18:00–19:00): المشي اليومي للحفاظ على النشاط البدني.',
    descriptionEn: 'Dedicated 18:00–19:00 slot: daily walking for physical health.',
    pillar: 'physical',
    priority: 'high',
  },
  {
    seriesKey: 'talking_with_family',
    order: 2,
    titleAr: 'حديث مع عائلة',
    titleEn: 'Talking with Family',
    descriptionAr: 'الفترة المخصصة (18:00–19:00): التواصل والحديث مع العائلة.',
    descriptionEn: 'Dedicated 18:00–19:00 slot: meaningful conversation with family.',
    pillar: 'relationships',
    priority: 'high',
  },
];

const CONTENT_WORK_BASE = {
  titleAr: 'محتوى',
  titleEn: 'Content & Educational Work',
  descriptionAr: 'العمل على المحتوى الأكاديمي والتعليمي والبحث.',
  descriptionEn: 'Academic content creation, educational work, and study.',
  pillar: 'mental' as PillarId,
  priority: 'high' as const,
};

const TP_BASE = {
  titleAr: 'TP — أعمال تطبيقية (المدرسة العليا)',
  titleEn: 'TP — Higher School Practical Work',
  descriptionAr: 'نشاط أكاديمي تطبيقي مرتبط بالمدرسة العليا (TP).',
  descriptionEn: 'Academic practical lab session at the Higher School (TP).',
  pillar: 'mental' as PillarId,
  priority: 'high' as const,
};

const TD_BASE = {
  titleAr: 'TD — أعمال موجهة (المدرسة العليا)',
  titleEn: 'TD — Higher School Tutorial Work',
  descriptionAr: 'نشاط أكاديمي موجه مرتبط بالمدرسة العليا (TD).',
  descriptionEn: 'Academic directed tutorial session at the Higher School (TD).',
  pillar: 'mental' as PillarId,
  priority: 'high' as const,
};

const EVENING_ADHKAR_BASE = {
  seriesKey: 'evening_adhkar',
  titleAr: 'أذكار مساء',
  titleEn: 'Evening Remembrance',
  descriptionAr: 'تلاوة أذكار المساء كاملة.',
  descriptionEn: 'Reciting evening remembrance (Adhkar).',
  pillar: 'spiritual' as PillarId,
  priority: 'high' as const,
};

const CHESS_BASE = {
  seriesKey: 'chess',
  titleAr: 'شطرنج',
  titleEn: 'Chess',
  descriptionAr: 'تدريب ذهني وتخطيط استراتيجي عبر الشطرنج.',
  descriptionEn: 'Strategic mental exercise through chess.',
  pillar: 'mental' as PillarId,
  priority: 'low' as const,
};

const RELAXATION_BASE = {
  seriesKey: 'relaxation_meditation',
  titleAr: 'استرخاء وتأمل',
  titleEn: 'Relaxation & Meditation',
  descriptionAr: 'جلسة هادئة للاسترخاء وتصفية الذهن واستعادة التوازن.',
  descriptionEn: 'Quiet session for relaxation, breathing, and meditation.',
  pillar: 'physical' as PillarId,
  priority: 'medium' as const,
};

const SHOWER_BASE = {
  seriesKey: 'shower_monday',
  titleAr: 'دوش',
  titleEn: 'Shower',
  descriptionAr: 'مقروءة من خط اليد في خانة الاثنين (16:00–18:00) — يمكنك تعديلها إن كان المقصود نشاطاً آخر.',
  descriptionEn: 'Read from Monday handwriting (16:00–18:00) — editable if you meant a different activity.',
  pillar: 'physical' as PillarId,
  priority: 'low' as const,
  needsConfirmation: true,
  sourceNote: 'handwritten_verify',
};

function makeItem(
  dayOfWeek: number,
  timeSlot: RoutineItem['timeSlot'],
  seed: SlotSeed
): RoutineItem {
  return {
    id: `tpl_d${dayOfWeek}_${timeSlot}_${seed.seriesKey}`,
    dayOfWeek,
    timeSlot,
    order: seed.order,
    titleAr: seed.titleAr,
    titleEn: seed.titleEn,
    descriptionAr: seed.descriptionAr,
    descriptionEn: seed.descriptionEn,
    pillar: seed.pillar,
    priority: seed.priority,
    seriesKey: seed.seriesKey,
    repeatedFromDay: seed.repeatedFromDay,
    needsConfirmation: seed.needsConfirmation,
    sourceNote:
      seed.sourceNote ??
      (seed.repeatedFromDay !== undefined ? 'resolved_from_slash' : 'handwritten_original'),
    suspended: false,
  };
}

export function buildInitialHandwrittenItems(): RoutineItem[] {
  const items: RoutineItem[] = [];

  for (let day = 0; day <= 6; day++) {
    // 00:00–07:00 — Written on Sunday, `/` repeated Mon–Sat
    for (const seed of MORNING_00_07) {
      items.push(
        makeItem(day, '00_07', {
          ...seed,
          repeatedFromDay: day === 0 ? undefined : 0,
        })
      );
    }

    // 07:00–10:00 — Written on Sunday; Monday writes `1- إنجليزية` and `//` for 2 & 3; Tue–Sat `//`
    for (const seed of MORNING_07_10) {
      const isMondayEnglish = day === 1 && seed.seriesKey === 'english_study';
      items.push(
        makeItem(day, '07_10', {
          ...seed,
          repeatedFromDay: day === 0 || isMondayEnglish ? undefined : 0,
        })
      );
    }

    // 18:00–19:00 — Written on Sunday (`مشي + حديث مع عائلة`), `//` repeated Mon–Sat
    for (const seed of EVENING_WALK_FAMILY) {
      items.push(
        makeItem(day, '18_19', {
          ...seed,
          repeatedFromDay: day === 0 ? undefined : 0,
        })
      );
    }
  }

  // 10:00–13:00 (Day-by-day exact preservation)
  items.push(
    makeItem(0, '10_13', { ...CONTENT_WORK_BASE, seriesKey: 'content_10_13', order: 1 }),
    makeItem(1, '10_13', { ...TP_BASE, seriesKey: 'tp_10_13', order: 1 }),
    makeItem(2, '10_13', { ...TD_BASE, seriesKey: 'td_10_13', order: 1 }),
    makeItem(3, '10_13', { ...TD_BASE, seriesKey: 'td_10_13', order: 1 }),
    makeItem(4, '10_13', { ...CONTENT_WORK_BASE, seriesKey: 'content_10_13', order: 1 }),
    // Friday: محتوى + جمعة
    makeItem(5, '10_13', { ...CONTENT_WORK_BASE, seriesKey: 'content_10_13', order: 1 }),
    makeItem(5, '10_13', {
      seriesKey: 'jumuah_prayer',
      order: 2,
      titleAr: 'صلاة الجمعة',
      titleEn: 'Friday Jumuah Prayer',
      descriptionAr: 'أداء صلاة الجمعة والاستماع للخطبة.',
      descriptionEn: 'Attending Friday congregational prayer (Jumuah).',
      pillar: 'spiritual',
      priority: 'high',
    }),
    makeItem(6, '10_13', { ...TD_BASE, seriesKey: 'td_10_13', order: 1 })
  );

  // 13:00–16:00 (Day-by-day exact preservation)
  items.push(
    makeItem(0, '13_16', { ...CONTENT_WORK_BASE, seriesKey: 'content_13_16', order: 1 }),
    makeItem(1, '13_16', { ...TP_BASE, seriesKey: 'tp_13_16', order: 1 }),
    makeItem(2, '13_16', { ...CONTENT_WORK_BASE, seriesKey: 'content_13_16', order: 1 }),
    makeItem(3, '13_16', { ...CONTENT_WORK_BASE, seriesKey: 'content_13_16', order: 1 }),
    makeItem(4, '13_16', { ...CONTENT_WORK_BASE, seriesKey: 'content_13_16', order: 1 }),
    makeItem(5, '13_16', { ...CONTENT_WORK_BASE, seriesKey: 'content_13_16', order: 1 }),
    makeItem(6, '13_16', {
      ...TD_BASE,
      seriesKey: 'td_13_16',
      order: 1,
      descriptionAr: 'مقروءة TD من خط اليد في خانة السبت (13:00–16:00) — قابلة للتعديل للتأكيد.',
      descriptionEn: 'Read as TD from Saturday handwriting (13:00–16:00) — editable for confirmation.',
      needsConfirmation: true,
      sourceNote: 'handwritten_verify',
    })
  );

  // 16:00–18:00 (Day-by-day exact preservation!)
  // Sunday: 1- أذكار مساء, 2- شطرنج, 3- استرخاء وتأمل
  items.push(
    makeItem(0, '16_18', { ...EVENING_ADHKAR_BASE, order: 1 }),
    makeItem(0, '16_18', { ...CHESS_BASE, order: 2 }),
    makeItem(0, '16_18', { ...RELAXATION_BASE, order: 3 }),

    // Monday: 1- " (Evening remembrance), 2- دوش (Shower), 3- شطرنج (Chess)
    makeItem(1, '16_18', { ...EVENING_ADHKAR_BASE, order: 1, repeatedFromDay: 0 }),
    makeItem(1, '16_18', { ...SHOWER_BASE, order: 2 }),
    makeItem(1, '16_18', { ...CHESS_BASE, order: 3, repeatedFromDay: 0 }),

    // Tuesday: 1- " (Evening remembrance), 2- شطرنج, 3- استرخاء وتأمل
    makeItem(2, '16_18', { ...EVENING_ADHKAR_BASE, order: 1, repeatedFromDay: 0 }),
    makeItem(2, '16_18', { ...CHESS_BASE, order: 2 }),
    makeItem(2, '16_18', { ...RELAXATION_BASE, order: 3 })
  );

  // Wednesday, Thursday, Friday, Saturday: ", ", // (repeating Tuesday/Sunday pattern)
  for (const day of [3, 4, 5, 6]) {
    items.push(
      makeItem(day, '16_18', { ...EVENING_ADHKAR_BASE, order: 1, repeatedFromDay: 2 }),
      makeItem(day, '16_18', { ...CHESS_BASE, order: 2, repeatedFromDay: 2 }),
      makeItem(day, '16_18', { ...RELAXATION_BASE, order: 3, repeatedFromDay: 2 })
    );
  }

  return items;
}

export function buildInitialHabits(): Record<string, Habit> {
  const now = new Date().toISOString();
  const list: Habit[] = [
    {
      habitId: 'habit_quran',
      titleAr: 'قراءة القرآن الكريم',
      titleEn: 'Daily Quran Reading',
      description: 'ورد يومي ثابت من القرآن الكريم مع التدبر.',
      pillar: 'spiritual',
      targetPerWeek: 7,
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      habitId: 'habit_reading_50',
      titleAr: 'قراءة 50 ورقة بعد العشاء',
      titleEn: 'Read 50 Pages (After Isha)',
      description: 'مستخلصة من الملاحظة الجانبية في جدولك المكتوب بخط اليد.',
      pillar: 'mental',
      targetPerWeek: 7,
      archived: false,
      fromMarginNote: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      habitId: 'habit_log_tomorrow',
      titleAr: 'تدوين ما تم عمله ومهام الغد',
      titleEn: 'Log Accomplishments & Tomorrow Plan',
      description: 'مستخلصة من الملاحظة الجانبية بعد العشاء في جدولك المكتوب بخط اليد.',
      pillar: 'mental',
      targetPerWeek: 7,
      archived: false,
      fromMarginNote: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      habitId: 'habit_adhkar_complete',
      titleAr: 'أذكار الصباح والمساء كاملة',
      titleEn: 'Morning & Evening Adhkar',
      description: 'المحافظة على الأذكار اليومية في وقتها.',
      pillar: 'spiritual',
      targetPerWeek: 7,
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      habitId: 'habit_daily_walk',
      titleAr: 'المشي اليومي (18:00–19:00)',
      titleEn: 'Daily Walk (18:00–19:00)',
      description: 'الالتزام بالمشي اليومي لتنشيط الجسم وتصفية الذهن.',
      pillar: 'physical',
      targetPerWeek: 7,
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
    {
      habitId: 'habit_family_talk',
      titleAr: 'الحديث مع العائلة',
      titleEn: 'Daily Family Conversation',
      description: 'وقت حقيقي خالٍ من التشتت للحديث مع العائلة.',
      pillar: 'relationships',
      targetPerWeek: 7,
      archived: false,
      createdAt: now,
      updatedAt: now,
    },
  ];

  return Object.fromEntries(list.map((h) => [h.habitId, h]));
}

export function buildInitialPillarNotes(): Record<PillarId, PillarNote> {
  const now = new Date().toISOString();
  return {
    spiritual: {
      pillarId: 'spiritual',
      notes: '',
      goals: [
        { id: 'g_sp_1', title: 'المحافظة على قيام الليل وصلاة الفجر يومياً', completed: false, targetDate: '2027-12-31' },
        { id: 'g_sp_2', title: 'الالتزام بورد القرآن الكريم وأذكار الصباح والمساء', completed: false, targetDate: '2027-12-31' },
      ],
      updatedAt: now,
    },
    mental: {
      pillarId: 'mental',
      notes: '',
      goals: [
        { id: 'g_me_1', title: 'الانتظام في جلسات TP و TD والملحقة بالمدرسة العليا', completed: false, targetDate: '2027-06-30' },
        { id: 'g_me_2', title: 'تطوير اللغة الإنجليزية وقراءة 50 ورقة يومياً بعد العشاء', completed: false, targetDate: '2027-12-31' },
      ],
      updatedAt: now,
    },
    physical: {
      pillarId: 'physical',
      notes: '',
      goals: [
        { id: 'g_ph_1', title: 'الالتزام بالمشي اليومي بين 18:00 و 19:00', completed: false, targetDate: '2027-12-31' },
        { id: 'g_ph_2', title: 'تخصيص وقت منتظم للاسترخاء والتأمل والنوم الجيد', completed: false, targetDate: '2027-12-31' },
      ],
      updatedAt: now,
    },
    relationships: {
      pillarId: 'relationships',
      notes: '',
      goals: [
        { id: 'g_re_1', title: 'حفظ جلسة الحديث اليومي مع العائلة دون انقطاع', completed: false, targetDate: '2027-12-31' },
      ],
      updatedAt: now,
    },
  };
}

export function buildInitialWorkspace(): WorkspaceState {
  const now = new Date().toISOString();
  const baseVersion: RoutineVersion = {
    versionId: 'v1_handwritten_2027',
    label: 'البرنامج الأسبوعي الأصلي (مكتوب بخط اليد)',
    effectiveFrom: '2027-01-01',
    items: buildInitialHandwrittenItems(),
    createdAt: now,
    updatedAt: now,
  };

  return {
    settings: {
      language: 'ar',
      theme: 'light',
      weekStartDay: 0, // Sunday
      handwrittenVerified: false,
      updatedAt: now,
    },
    routineVersions: [baseVersion],
    days: {},
    reflections: {},
    weeklyReviews: {},
    tomorrowPlans: {},
    notes: {},
    habits: buildInitialHabits(),
    pillarNotes: buildInitialPillarNotes(),
  };
}
