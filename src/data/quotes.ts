import { getDayOfYear, parseISO } from 'date-fns';
import { Language } from '../types/journey';

export interface DailyQuote {
  ar: string;
  en: string;
}

export const DAILY_QUOTES: DailyQuote[] = [
  // Group 1: Discipline
  {
    ar: 'انضباطك اليوم يصنع حياتك غدًا.',
    en: 'Your discipline today builds your life tomorrow.',
  },
  {
    ar: 'الانضباط هو أن تفعل ما يجب فعله، حتى عندما لا ترغب في فعله.',
    en: 'Discipline is doing what needs to be done, even when you do not feel like doing it.',
  },
  {
    ar: 'لا تنتظر الحماس، ابدأ وسيأتي الحماس في الطريق.',
    en: 'Do not wait for motivation; begin, and motivation will meet you on the way.',
  },
  {
    ar: 'افعلها وأنت متعب، افعلها وأنت غير متحمس، لكن لا تتوقف.',
    en: 'Do it tired, do it unmotivated, but do not stop.',
  },
  {
    ar: 'كل مرة تنتصر فيها على كسلك، تصبح أقوى.',
    en: 'Every time you defeat laziness, you become stronger.',
  },
  {
    ar: 'لا تجعل مزاجك يتحكم في مستقبلك.',
    en: 'Do not let your mood control your future.',
  },
  {
    ar: 'الانضباط هو الوفاء بالوعود التي قطعتها لنفسك.',
    en: 'Discipline is keeping the promises you made to yourself.',
  },
  {
    ar: 'ما تفعله يوميًا أهم مما تفعله أحيانًا.',
    en: 'What you do daily matters more than what you do occasionally.',
  },
  {
    ar: 'لا تبحث عن يوم مثالي، اصنع يومًا منضبطًا.',
    en: 'Do not search for a perfect day; build a disciplined one.',
  },
  {
    ar: 'مستقبلك يتشكل من قراراتك الصغيرة اليوم.',
    en: 'Your future is shaped by the small decisions you make today.',
  },

  // Group 2: Consistency
  {
    ar: 'القليل كل يوم يصنع الكثير مع الوقت.',
    en: 'A little every day creates a lot over time.',
  },
  {
    ar: 'لا يهم أن تتقدم ببطء، المهم ألا تتوقف.',
    en: 'It does not matter how slowly you move, as long as you do not stop.',
  },
  {
    ar: 'يوم سيئ لا يعني حياة سيئة.',
    en: 'A bad day does not mean a bad life.',
  },
  {
    ar: 'الاستمرارية تتفوق على الاندفاع المؤقت.',
    en: 'Consistency outperforms temporary bursts of energy.',
  },
  {
    ar: 'لا تحتقر خطوة صغيرة في الاتجاه الصحيح.',
    en: 'Never underestimate a small step in the right direction.',
  },
  {
    ar: 'النجاح ليس قفزة واحدة، بل آلاف الخطوات الصغيرة.',
    en: 'Success is not one giant leap, but thousands of small steps.',
  },
  {
    ar: 'إذا تعثرت اليوم، عُد غدًا دون أعذار.',
    en: 'If you stumble today, return tomorrow without excuses.',
  },
  {
    ar: 'لا تبدأ بقوة ثم تختفي، ابدأ بصدق واستمر.',
    en: 'Do not start fiercely and disappear; start sincerely and keep going.',
  },
  {
    ar: 'التقدم البطيء أفضل من الانتظار الطويل.',
    en: 'Slow progress is better than waiting endlessly.',
  },
  {
    ar: 'اصنع نظامًا لا يعتمد على مزاجك.',
    en: 'Build a system that does not depend on your mood.',
  },

  // Group 3: Time & Habits
  {
    ar: 'كل ساعة تضيعها اليوم لن تعود غدًا.',
    en: 'Every hour wasted today will never return tomorrow.',
  },
  {
    ar: 'أنت تكتب قصة حياتك بعاداتك اليومية.',
    en: 'You are writing your life story through your daily habits.',
  },
  {
    ar: 'لا تضحِّ بمستقبلك من أجل راحة مؤقتة.',
    en: 'Do not sacrifice your future for temporary comfort.',
  },
  {
    ar: 'الأيام تمر سواء عملت أم لم تعمل، فاجعل مرورها في صالحك.',
    en: 'Days pass whether you act or not; make their passing work in your favor.',
  },
  {
    ar: 'نسخة الغد منك تنتظر قرارات اليوم.',
    en: 'Tomorrow’s version of you is waiting for today’s decisions.',
  },
  {
    ar: 'استثمر في نفسك، فهي مشروع حياتك الأهم.',
    en: 'Invest in yourself—it is the most important project of your life.',
  },
  {
    ar: 'لا تنتظر بداية جديدة، ابدأ من هذه اللحظة.',
    en: 'Do not wait for a fresh start; begin from this moment.',
  },
  {
    ar: 'الوقت الذي تستثمره في نفسك لن يضيع.',
    en: 'Time invested in yourself is never wasted.',
  },

  // Group 4: Self-Mastery
  {
    ar: 'تعلّم أن تقود نفسك بدلًا من أن تقودك رغباتك.',
    en: 'Learn to lead yourself instead of letting your impulses lead you.',
  },
  {
    ar: 'الراحة جميلة، لكن الإفراط فيها يسرق أحلامك.',
    en: 'Rest is good, but too much of it steals your dreams.',
  },
  {
    ar: 'القوة ليست ألا تتعب، بل أن تعرف كيف تستمر.',
    en: 'Strength is not never getting tired, but knowing how to continue.',
  },
  {
    ar: 'لا تسمح لعقلك أن يقنعك بالتراجع كلما اقتربت من هدفك.',
    en: 'Do not let your mind talk you into retreating the moment you near your goal.',
  },
  {
    ar: 'أصعب انتصار هو الانتصار على نفسك.',
    en: 'The hardest victory is the victory over yourself.',
  },
  {
    ar: 'تحمّل مشقة التغيير، فمشقة الندم أثقل.',
    en: 'Bear the hardship of change, for the weight of regret is far heavier.',
  },
  {
    ar: 'أنت لست مطالبًا بأن تكون مثاليًا، بل أن تكون صادقًا مع نفسك.',
    en: 'You are not required to be perfect—only to be honest with yourself.',
  },
];

export function getQuoteForDate(dateKey: string, lang: Language): string {
  try {
    const dayIndex = getDayOfYear(parseISO(dateKey)) - 1; // 0-indexed (Jan 1 = 0)
    const idx = ((dayIndex % DAILY_QUOTES.length) + DAILY_QUOTES.length) % DAILY_QUOTES.length;
    return DAILY_QUOTES[idx][lang];
  } catch {
    return DAILY_QUOTES[0][lang];
  }
}

export function getQuoteNumberForDate(dateKey: string): number {
  try {
    const dayIndex = getDayOfYear(parseISO(dateKey)) - 1;
    return (((dayIndex % DAILY_QUOTES.length) + DAILY_QUOTES.length) % DAILY_QUOTES.length) + 1;
  } catch {
    return 1;
  }
}
