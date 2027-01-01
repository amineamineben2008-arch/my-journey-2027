import React, { useRef, useState } from 'react';
import { Cloud, Download, LogIn, LogOut, RefreshCw, RotateCcw, Upload } from 'lucide-react';
import { useJourney } from '../../context/JourneyContext';
import { UI_COPY } from '../../data/i18n';
import { exportWorkspaceJson, parseBackupJson } from '../../lib/storage';

export const SettingsView: React.FC = () => {
  const {
    state,
    lang,
    theme,
    user,
    syncStatus,
    setLanguage,
    setTheme,
    signInWithGoogle,
    signOutAccount,
    syncNow,
    replaceEntireWorkspace,
    resetToHandwrittenSchedule,
  } = useJourney();
  const t = UI_COPY[lang];
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [notice, setNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const handleExport = () => {
    const json = exportWorkspaceJson(state);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `my-journey-2027-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupJson(text);
      if (!parsed) {
        setNotice({ type: 'err', text: t.importError });
      } else {
        replaceEntireWorkspace(parsed);
        setNotice({ type: 'ok', text: t.importSuccess });
      }
    } catch {
      setNotice({ type: 'err', text: t.importError });
    }
    e.target.value = '';
  };

  return (
    <div className="max-w-3xl space-y-6 fade-in-view">
      {/* Language & Theme */}
      <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 divide-y divide-stone-100 dark:divide-zinc-800">
        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              {t.language}
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400 mt-0.5">
              {lang === 'ar'
                ? 'تغيير اللغة لا يؤثر على المهام أو الملاحظات أو السجلات المحفوظة.'
                : 'Changing language never affects stored tasks, notes, or history.'}
            </p>
          </div>
          <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-zinc-950 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setLanguage('ar')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                lang === 'ar'
                  ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-xs'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              العربية (RTL)
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                lang === 'en'
                  ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-xs'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              English (LTR)
            </button>
          </div>
        </div>

        <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
              {t.appearance}
            </h2>
          </div>
          <div className="flex items-center gap-1 p-1 bg-stone-100 dark:bg-zinc-950 rounded-lg shrink-0">
            <button
              type="button"
              onClick={() => setTheme('light')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                theme === 'light'
                  ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-xs'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              {t.lightMode}
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              className={`px-4 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                theme === 'dark'
                  ? 'bg-white dark:bg-zinc-800 text-stone-900 dark:text-zinc-100 shadow-xs'
                  : 'text-stone-600 dark:text-zinc-400'
              }`}
            >
              {t.darkMode}
            </button>
          </div>
        </div>
      </section>

      {/* Cloud Sync (Firebase) */}
      <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100 flex items-center gap-2">
              <Cloud className="w-4 h-4 text-emerald-700 dark:text-emerald-400" />
              <span>{t.cloudSync}</span>
            </h2>
            <p className="text-xs text-stone-500 dark:text-zinc-400 leading-relaxed">
              {t.localModeNotice}
            </p>
            {user && (
              <p className="text-xs text-stone-700 dark:text-zinc-300 font-numeric pt-1">
                {user.email} · {syncStatus === 'syncing' ? (lang === 'ar' ? 'جاري المزامنة...' : 'Syncing...') : syncStatus === 'synced' ? (lang === 'ar' ? 'متزامن' : 'Synced') : syncStatus === 'error' ? (lang === 'ar' ? 'تعذّرت المزامنة' : 'Sync issue') : (lang === 'ar' ? 'محلي' : 'Local')}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {!user ? (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>{t.signInGoogle}</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={syncNow}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>{t.syncNow}</span>
              </button>
              <button
                type="button"
                onClick={signOutAccount}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 text-xs font-medium hover:bg-stone-50 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.signOut}</span>
              </button>
            </>
          )}
        </div>
      </section>

      {/* Backup Export / Restore / Reset */}
      <section className="rounded-xl bg-white dark:bg-zinc-900 border border-stone-200 dark:border-zinc-800 p-6 space-y-4">
        <h2 className="text-sm font-semibold text-stone-900 dark:text-zinc-100">
          {lang === 'ar' ? 'النسخ الاحتياطي والاستعادة' : 'Backup & Restore'}
        </h2>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-stone-200 dark:border-zinc-700 text-stone-800 dark:text-zinc-200 text-xs font-medium hover:bg-stone-50 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.backupExport}</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-stone-200 dark:border-zinc-700 text-stone-800 dark:text-zinc-200 text-xs font-medium hover:bg-stone-50 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{t.backupImport}</span>
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {notice && (
          <p
            className={`text-xs font-medium ${
              notice.type === 'ok'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {notice.text}
          </p>
        )}

        <div className="pt-4 border-t border-stone-100 dark:border-zinc-800 space-y-2.5">
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 text-xs font-medium hover:bg-rose-50 dark:hover:bg-rose-950/30 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t.resetRoutine}</span>
            </button>
          ) : (
            <div className="space-y-2.5">
              <p className="text-xs text-stone-600 dark:text-zinc-400">{t.resetConfirm}</p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    resetToHandwrittenSchedule();
                    setConfirmReset(false);
                    setNotice({
                      type: 'ok',
                      text:
                        lang === 'ar'
                          ? 'تمت إعادة ضبط الروتين الأسبوعي إلى الجدول الأصلي.'
                          : 'Weekly routine reset to the original handwritten timetable.',
                    });
                  }}
                  className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-medium cursor-pointer"
                >
                  {lang === 'ar' ? 'نعم، أعد الضبط' : 'Yes, Reset Routine'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-4 py-2 rounded-lg border border-stone-200 dark:border-zinc-700 text-stone-700 dark:text-zinc-300 text-xs font-medium cursor-pointer"
                >
                  {t.cancel}
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
