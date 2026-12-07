import React, { useEffect, useState } from 'react';
import { WorkspaceLesson, WorkspaceModule } from '../../types/edvoskill';

interface CurriculumSidebarProps {
  open: boolean;
  modules: WorkspaceModule[];
  activeLessonId: string;
  completedLessonIds: string[];
  totalLessonsCount: number;
  onSelectLesson: (lesson: WorkspaceLesson) => void;
  onClose: () => void;
}

export const CurriculumSidebar: React.FC<CurriculumSidebarProps> = ({
  open,
  modules,
  activeLessonId,
  completedLessonIds,
  totalLessonsCount,
  onSelectLesson,
  onClose,
}) => {
  const [expandedIds, setExpandedIds] = useState<string[]>(() =>
    modules.map((m) => m.id)
  );

  useEffect(() => {
    setExpandedIds(modules.map((m) => m.id));
  }, [modules]);

  const toggleModule = (modId: string) => {
    setExpandedIds((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  };

  const completedCount = completedLessonIds.length;
  const pct = totalLessonsCount > 0 ? Math.min(100, Math.round((completedCount / totalLessonsCount) * 100)) : 0;
  const completedModulesCount = modules.filter(
    (m) => m.lessons.length > 0 && m.lessons.every((l) => completedLessonIds.includes(l.id))
  ).length;

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        id="curriculum-sidebar"
        aria-label="Course curriculum"
        className={`fixed inset-y-0 right-0 z-50 lg:static w-80 xl:w-96 h-dvh lg:h-auto lg:min-h-screen bg-surface border-l border-outline flex flex-col shrink-0 transition-transform duration-200 ${
          open ? 'translate-x-0 lg:flex' : 'translate-x-full lg:hidden'
        }`}
      >
        {/* Sidebar Header & Progress */}
        <div className="p-4 border-b border-outline flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-headline text-headline-sm text-on-surface">Course Curriculum</h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close curriculum panel"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <div className="p-3.5 rounded-md bg-surface-card border border-outline-subtle flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-label text-label-md text-on-surface-muted">Course Progress</span>
              <span className="font-label text-label-lg text-secondary tabular-nums">{pct}%</span>
            </div>
            <div
              className="w-full h-2 rounded-full bg-surface-elevated overflow-hidden"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Course completion"
            >
              <div
                className="h-full bg-primary rounded-full transition-all duration-200"
                style={{ width: `${pct}%` }}
              />
            </div>
            <div className="flex items-center justify-between font-body text-body-sm text-on-surface-muted tabular-nums">
              <span>
                {completedCount} of {totalLessonsCount} lessons
              </span>
              <span>
                {completedModulesCount} of {modules.length} modules
              </span>
            </div>
          </div>
        </div>

        {/* Scrollable Module Accordions */}
        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-2.5">
          {modules.map((mod) => {
            const isExpanded = expandedIds.includes(mod.id);
            const allDone =
              mod.lessons.length > 0 && mod.lessons.every((l) => completedLessonIds.includes(l.id));
            const hasCurrent = mod.lessons.some((l) => l.id === activeLessonId);
            const statusText = allDone ? 'Completed' : hasCurrent ? 'In Progress' : mod.statusLabel;
            const statusClass = allDone
              ? 'text-success'
              : hasCurrent
              ? 'text-highlight'
              : 'text-on-surface-muted';

            return (
              <div
                key={mod.id}
                className="shrink-0 rounded-md bg-surface-card border border-outline-subtle overflow-hidden"
              >
                <button
                  type="button"
                  aria-expanded={isExpanded}
                  aria-controls={`sidebar-${mod.id}`}
                  onClick={() => toggleModule(mod.id)}
                  className="w-full px-3.5 py-3 flex items-center justify-between gap-2 text-left hover:bg-surface-elevated cursor-pointer"
                >
                  <div className="min-w-0">
                    <p className={`font-label text-label-md tabular-nums ${statusClass}`}>
                      {mod.numberLabel} · {statusText}
                    </p>
                    <p className="font-label text-label-lg text-on-surface truncate">{mod.title}</p>
                  </div>
                  <span
                    className="material-symbols-outlined text-[18px] text-on-surface-muted shrink-0"
                    aria-hidden="true"
                  >
                    {isExpanded ? 'expand_less' : 'expand_more'}
                  </span>
                </button>

                {isExpanded && (
                  <div id={`sidebar-${mod.id}`} className="border-t border-outline-subtle divide-y divide-outline-subtle">
                    {mod.lessons.map((lesson) => {
                      const isCurrent = lesson.id === activeLessonId;
                      const isCompleted = completedLessonIds.includes(lesson.id);

                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          aria-current={isCurrent ? 'true' : undefined}
                          onClick={() => {
                            onSelectLesson(lesson);
                            if (window.innerWidth < 1024) onClose();
                          }}
                          className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left cursor-pointer transition-colors ${
                            isCurrent
                              ? 'bg-primary-container/60 border border-primary/60'
                              : 'hover:bg-surface-elevated'
                          }`}
                        >
                          <div className="min-w-0">
                            <p
                              className={`truncate ${
                                isCurrent
                                  ? 'font-label text-label-lg text-on-surface'
                                  : 'font-body text-body-sm text-on-surface'
                              }`}
                            >
                              {lesson.shortTitle}
                            </p>
                            <p
                              className={`font-label text-label-md tabular-nums ${
                                isCurrent ? 'text-secondary' : 'text-on-surface-muted'
                              }`}
                            >
                              {lesson.durationLabel} ·{' '}
                              {isCurrent ? 'Current' : isCompleted ? 'Completed' : 'Not Started'}
                            </p>
                          </div>
                          <span
                            className={`material-symbols-outlined text-[18px] shrink-0 ${
                              isCurrent
                                ? 'text-secondary'
                                : isCompleted
                                ? 'text-success'
                                : 'text-on-surface-muted'
                            }`}
                            aria-hidden="true"
                          >
                            {isCurrent
                              ? 'play_circle'
                              : isCompleted
                              ? 'check_circle'
                              : 'radio_button_unchecked'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </aside>
    </>
  );
};
