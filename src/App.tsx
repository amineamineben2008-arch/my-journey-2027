/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/ui/Sidebar';
import { TaskModal } from './components/ui/TaskModal';
import { TopBar } from './components/ui/TopBar';
import { DailyPlannerView } from './components/views/DailyPlannerView';
import { DailyReflectionView } from './components/views/DailyReflectionView';
import { DashboardView } from './components/views/DashboardView';
import { HabitsView } from './components/views/HabitsView';
import { NotesView } from './components/views/NotesView';
import { PillarView } from './components/views/PillarView';
import { SettingsView } from './components/views/SettingsView';
import { TomorrowPlanView } from './components/views/TomorrowPlanView';
import { WeeklyReviewView } from './components/views/WeeklyReviewView';
import { WeeklyRoutineView } from './components/views/WeeklyRoutineView';
import { YearlyProgressView } from './components/views/YearlyProgressView';
import { JourneyProvider, useJourney } from './context/JourneyContext';

const AppShell: React.FC = () => {
  const { activeNav, lang, selectedDate, addCustomTask } = useJourney();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [quickAddOpen, setQuickAddOpen] = useState(false);

  const renderView = () => {
    switch (activeNav) {
      case 'dashboard':
        return <DashboardView />;
      case 'weekly-routine':
        return <WeeklyRoutineView />;
      case 'daily-planner':
        return <DailyPlannerView />;
      case 'pillar-spiritual':
        return <PillarView pillarId="spiritual" />;
      case 'pillar-mental':
        return <PillarView pillarId="mental" />;
      case 'pillar-physical':
        return <PillarView pillarId="physical" />;
      case 'pillar-relationships':
        return <PillarView pillarId="relationships" />;
      case 'habits':
        return <HabitsView />;
      case 'daily-reflection':
        return <DailyReflectionView />;
      case 'tomorrow-plan':
        return <TomorrowPlanView />;
      case 'notes':
        return <NotesView />;
      case 'weekly-review':
        return <WeeklyReviewView />;
      case 'yearly-progress':
        return <YearlyProgressView />;
      case 'settings':
        return <SettingsView />;
      default:
        return <DashboardView />;
    }
  };

  return (
    <div className="min-h-screen flex bg-stone-50 dark:bg-zinc-950 text-stone-900 dark:text-zinc-100">
      <Sidebar mobileOpen={mobileMenuOpen} onCloseMobile={() => setMobileMenuOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 main-canvas-bg">
        <TopBar
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onQuickAddTask={() => setQuickAddOpen(true)}
        />
        <main className="flex-1 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {renderView()}
        </main>
      </div>

      <TaskModal
        open={quickAddOpen}
        mode="create"
        lang={lang}
        initialDate={selectedDate}
        onClose={() => setQuickAddOpen(false)}
        onCreate={(payload) => addCustomTask(selectedDate, payload)}
      />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <JourneyProvider>
        <AppShell />
      </JourneyProvider>
    </ErrorBoundary>
  );
}
