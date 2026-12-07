import React from 'react';
import { AI_COURSE_CONTEXTS } from '../../data/aiAssistantData';
import { AiCourseContext, AppRoute } from '../../types/edvoskill';
import { CourseCoverArt } from '../courses/CourseArtwork';

interface CourseContextPanelProps {
  selectedCourse: AiCourseContext | null;
  mobileOpen: boolean;
  onSelectCourseId: (courseId: string | null) => void;
  onSelectPrompt: (promptText: string) => void;
  onOpenLesson: (courseId: string) => void;
  onNavigate: (route: AppRoute) => void;
  onCloseMobile: () => void;
}

export const CourseContextPanel: React.FC<CourseContextPanelProps> = ({
  selectedCourse,
  mobileOpen,
  onSelectCourseId,
  onSelectPrompt,
  onOpenLesson,
  onNavigate,
  onCloseMobile,
}) => {
  const panelContent = (
    <div className="p-4 flex flex-col gap-5 h-full overflow-y-auto">
      {mobileOpen && (
        <div className="flex items-center justify-between gap-2 xl:hidden">
          <span className="font-headline text-headline-sm text-on-surface">Course Context</span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close course context drawer"
            className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      )}

      {selectedCourse ? (
        <div className="flex flex-col gap-5">
          <div className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col">
            <div className="h-32 border-b border-outline-subtle shrink-0">
              <CourseCoverArt
                title={selectedCourse.courseTitle}
                category={selectedCourse.category}
                tone={selectedCourse.tone}
                compact
              />
            </div>

            <div className="p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-label text-label-md text-highlight">Current Learning Context</span>
                <button
                  type="button"
                  onClick={() => onSelectCourseId(null)}
                  className="font-label text-label-md text-on-surface-muted hover:text-error cursor-pointer"
                >
                  Clear
                </button>
              </div>

              <div>
                <label htmlFor="ai-course-context-select" className="sr-only">
                  Switch active course context
                </label>
                <select
                  id="ai-course-context-select"
                  value={selectedCourse.courseId}
                  onChange={(e) => onSelectCourseId(e.target.value)}
                  className="w-full px-2.5 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md focus:border-primary focus:outline-none cursor-pointer"
                >
                  {AI_COURSE_CONTEXTS.map((ctx) => (
                    <option key={ctx.courseId} value={ctx.courseId}>
                      {ctx.courseTitle}
                    </option>
                  ))}
                </select>
              </div>

              <p className="font-body text-body-sm text-on-surface-muted">
                Module: <span className="text-on-surface">{selectedCourse.module}</span>
              </p>
              <p className="font-body text-body-sm text-on-surface-muted">
                Lesson: <span className="text-on-surface">{selectedCourse.lesson}</span>
              </p>

              <div className="pt-1 flex flex-col gap-1.5">
                <div className="flex items-center justify-between font-label text-label-md">
                  <span className="text-on-surface-muted">Course Progress</span>
                  <span className="text-secondary tabular-nums">{selectedCourse.progressPercent}%</span>
                </div>
                <div className="w-full h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                  <div
                    className="h-full bg-secondary rounded-full transition-all duration-300"
                    style={{ width: `${selectedCourse.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Learning Resources */}
          <div className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-3">
            <h3 className="font-label text-label-lg text-on-surface">Learning Resources</h3>
            <ul className="flex flex-col gap-2">
              {selectedCourse.resources.map((res) => (
                <li key={res.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenLesson(selectedCourse.courseId);
                      onCloseMobile();
                    }}
                    className="w-full p-2.5 rounded-md bg-surface-elevated border border-outline-subtle hover:border-secondary flex items-center gap-2.5 font-body text-body-sm text-on-surface text-left cursor-pointer"
                  >
                    <span
                      className={`material-symbols-outlined text-[18px] shrink-0 ${
                        res.tone === 'secondary' ? 'text-secondary' : 'text-highlight'
                      }`}
                      aria-hidden="true"
                    >
                      {res.icon}
                    </span>
                    <span className="truncate">{res.title}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Quick Learning Tools */}
          <div className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-2.5">
            <h3 className="font-label text-label-lg text-on-surface">Quick Learning Tools</h3>
            {selectedCourse.quickTools.map((tool) => (
              <button
                key={tool.label}
                type="button"
                onClick={() => {
                  onSelectPrompt(tool.prompt);
                  onCloseMobile();
                }}
                className="w-full px-3 py-2 rounded-md bg-surface-elevated border border-outline-subtle hover:border-primary text-left font-label text-label-md text-on-surface cursor-pointer transition-colors"
              >
                {tool.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="rounded-lg bg-surface-card border border-outline p-6 text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-[32px] text-highlight" aria-hidden="true">
            library_books
          </span>
          <h2 className="font-title text-title-md text-on-surface">No Course Selected</h2>
          <p className="font-body text-body-sm text-on-surface-muted">
            Select an enrolled course to ground AI responses in your lesson materials.
          </p>
          <div className="w-full flex flex-col gap-2 pt-1">
            <button
              type="button"
              onClick={() => onSelectCourseId(AI_COURSE_CONTEXTS[0].courseId)}
              className="w-full px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md cursor-pointer"
            >
              Select Enrolled Course
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/courses')}
              className="w-full px-4 py-2 rounded-md bg-surface-elevated border border-outline hover:border-primary text-on-surface font-label text-label-md cursor-pointer"
            >
              Browse Course Catalog
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        aria-label="Current learning context"
        className="hidden xl:flex w-80 min-h-0 bg-surface border-l border-outline flex-col shrink-0"
      >
        {panelContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 xl:hidden flex justify-end">
          <button
            type="button"
            aria-label="Close course context backdrop"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-background/80 backdrop-blur-xs cursor-pointer"
          />
          <aside
            aria-label="Current learning context mobile drawer"
            className="relative z-10 w-80 max-w-[85vw] bg-surface border-l border-outline h-full flex flex-col"
          >
            {panelContent}
          </aside>
        </div>
      )}
    </>
  );
};
