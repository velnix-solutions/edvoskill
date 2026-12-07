import React, { useState } from 'react';
import { ASSESSMENT_QUESTIONS, GALLERY_TABS, WORKSPACE_LESSONS } from '../../data/edvoskillData';
import { GalleryTabId } from '../../types/edvoskill';

interface WorkspaceGallerySectionProps {
  activeTab: GalleryTabId;
  onChangeTab: (tab: GalleryTabId) => void;
  onOpenDashboard: () => void;
  onOpenInstructorDashboard?: () => void;
  onOpenWorkspace?: () => void;
  onOpenAssessment?: () => void;
  onOpenProgress?: () => void;
}

export const WorkspaceGallerySection: React.FC<WorkspaceGallerySectionProps> = ({
  activeTab,
  onChangeTab,
  onOpenDashboard,
  onOpenInstructorDashboard,
  onOpenWorkspace,
  onOpenAssessment,
  onOpenProgress,
}) => {
  const [selectedLessonId, setSelectedLessonId] = useState('4.2');
  const [questionIndex, setQuestionIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<number, number>>({ 0: 0 });
  const [analyticsFilter, setAnalyticsFilter] = useState<'all' | 'cs402' | 'ml301'>('all');

  const activeLesson = WORKSPACE_LESSONS.find((l) => l.id === selectedLessonId) || WORKSPACE_LESSONS[1];
  const currentQuestion = ASSESSMENT_QUESTIONS[questionIndex];
  const chosenOption = selectedAnswers[questionIndex];

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const next = GALLERY_TABS[(idx + 1) % GALLERY_TABS.length];
      onChangeTab(next.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prev = GALLERY_TABS[(idx - 1 + GALLERY_TABS.length) % GALLERY_TABS.length];
      onChangeTab(prev.id);
    }
  };

  const analyticsMetrics =
    analyticsFilter === 'cs402'
      ? { completion: '94.2%', masteryTime: '2.9 wks', aiResolution: '98.0%' }
      : analyticsFilter === 'ml301'
      ? { completion: '88.6%', masteryTime: '3.6 wks', aiResolution: '95.8%' }
      : { completion: '91.4%', masteryTime: '3.2 wks', aiResolution: '97.1%' };

  return (
    <section id="gallery" className="py-16 lg:py-24 bg-surface border-y border-outline">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col gap-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex flex-col gap-2">
            <span className="font-label text-label-md uppercase tracking-widest text-secondary">
              PRODUCT INTERFACE GALLERY
            </span>
            <h2 className="font-headline text-headline-lg-mobile lg:text-headline-lg text-on-surface">
              Explore the EdvoSkill Workspace
            </h2>
          </div>
        </div>

        {/* Interactive Tabs */}
        <div className="w-full">
          <div
            role="tablist"
            aria-label="Product interface views"
            className="inline-flex flex-wrap gap-1.5 p-1.5 rounded-lg bg-surface-card border border-outline mb-6"
          >
            {GALLERY_TABS.map((tab, idx) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  id={`gallery-tab-${tab.id}`}
                  aria-selected={isSelected}
                  aria-controls={`gallery-panel-${tab.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => onChangeTab(tab.id)}
                  onKeyDown={(e) => handleTabKeyDown(e, idx)}
                  className={`inline-flex items-center gap-2 px-4 py-2 rounded-md transition-colors duration-200 cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                    isSelected
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    {tab.icon}
                  </span>
                  <span className="font-label text-label-lg">{tab.label}</span>
                </button>
              );
            })}
          </div>

          {/* Panel 1: Student Dashboard */}
          {activeTab === 'student' && (
            <div
              role="tabpanel"
              id="gallery-panel-student"
              aria-labelledby="gallery-tab-student"
              tabIndex={0}
              className="rounded-xl bg-surface-card border border-outline p-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-surface-elevated border border-outline-subtle flex flex-col gap-2">
                  <span className="font-label text-label-md text-on-surface-muted">Daily Goal</span>
                  <span className="font-headline text-headline-md text-on-surface tabular-nums">92% Complete</span>
                  <span className="font-body text-body-sm text-secondary">45 mins remaining today</span>
                </div>
                <div className="p-4 rounded-lg bg-surface-elevated border border-outline-subtle flex flex-col gap-2">
                  <span className="font-label text-label-md text-on-surface-muted">Current Course</span>
                  <span className="font-headline text-headline-md text-on-surface">Deep Learning 201</span>
                  <span className="font-body text-body-sm text-highlight">Module 5 • CNNs</span>
                </div>
                <div className="p-4 rounded-lg bg-surface-elevated border border-outline-subtle flex flex-col gap-2">
                  <span className="font-label text-label-md text-on-surface-muted">Next Live Session</span>
                  <span className="font-headline text-headline-md text-on-surface tabular-nums">4:00 PM EST</span>
                  <span className="font-body text-body-sm text-on-surface-muted">Office Hours with Dr. Patel</span>
                </div>
              </div>
              <div className="mt-4 flex justify-end">
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors cursor-pointer"
                >
                  <span>Open Full Student Dashboard</span>
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    arrow_forward
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Panel 2: Course Workspace */}
          {activeTab === 'workspace' && (
            <div
              role="tabpanel"
              id="gallery-panel-workspace"
              aria-labelledby="gallery-tab-workspace"
              tabIndex={0}
              className="rounded-xl bg-surface-card border border-outline p-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-4 p-4 rounded-lg bg-surface-elevated border border-outline-subtle flex flex-col gap-2">
                  <span className="font-label text-label-md text-highlight">Syllabus Tree</span>
                  {WORKSPACE_LESSONS.map((lesson) => {
                    const active = lesson.id === activeLesson.id;
                    return (
                      <button
                        key={lesson.id}
                        type="button"
                        onClick={() => setSelectedLessonId(lesson.id)}
                        className={`text-left font-body text-body-sm py-1 px-2 rounded-sm transition-colors duration-150 cursor-pointer ${
                          active
                            ? 'text-secondary bg-background/60 font-medium'
                            : 'text-on-surface-muted hover:text-on-surface'
                        }`}
                      >
                        {lesson.title} {active ? '(Active)' : ''}
                      </button>
                    );
                  })}
                </div>
                <div className="md:col-span-8 p-4 rounded-lg bg-background border border-outline-subtle flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-title text-title-md text-on-surface">{activeLesson.title}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-secondary-container text-on-secondary-container font-label text-label-md tabular-nums">
                      {activeLesson.duration}
                    </span>
                  </div>
                  <div className="p-4 rounded-md bg-surface-elevated border border-outline flex flex-col items-center justify-center gap-2 text-center">
                    <div className="flex items-center gap-2 text-on-surface">
                      <span className="material-symbols-outlined text-[28px] text-primary" aria-hidden="true">
                        play_circle
                      </span>
                      <span className="font-label text-label-lg">Interactive Video &amp; Synchronized Transcript</span>
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted max-w-xl">{activeLesson.transcript}</p>
                  </div>
                </div>
              </div>
              {onOpenWorkspace && (
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={onOpenWorkspace}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors cursor-pointer"
                  >
                    <span>Open Full Learning Workspace</span>
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Panel 3: Instructor Dashboard */}
          {activeTab === 'instructor' && (
            <div
              role="tabpanel"
              id="gallery-panel-instructor"
              aria-labelledby="gallery-tab-instructor"
              tabIndex={0}
              className="rounded-xl bg-surface-card border border-outline p-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-surface-elevated border border-outline-subtle">
                  <p className="font-label text-label-md text-on-surface-muted">Active Cohorts</p>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">6 Cohorts</p>
                </div>
                <div className="p-4 rounded-lg bg-surface-elevated border border-outline-subtle">
                  <p className="font-label text-label-md text-on-surface-muted">Submissions Pending</p>
                  <p className="font-headline text-headline-md text-highlight tabular-nums">12 Labs</p>
                </div>
                <div className="p-4 rounded-lg bg-surface-elevated border border-outline-subtle">
                  <p className="font-label text-label-md text-on-surface-muted">Cohort Engagement</p>
                  <p className="font-headline text-headline-md text-secondary tabular-nums">95.8%</p>
                </div>
              </div>
              {onOpenInstructorDashboard && (
                <div className="mt-4 flex justify-end">
                  <button
                    type="button"
                    onClick={onOpenInstructorDashboard}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors cursor-pointer"
                  >
                    <span>Open Full Instructor Dashboard</span>
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Panel 4: Assessment Interface */}
          {activeTab === 'assessment' && (
            <div
              role="tabpanel"
              id="gallery-panel-assessment"
              aria-labelledby="gallery-tab-assessment"
              tabIndex={0}
              className="rounded-xl bg-surface-card border border-outline p-6"
            >
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-title text-title-md text-on-surface">
                    Checkpoint Quiz 4.2 — Transformers
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="font-label text-label-md text-secondary tabular-nums">
                      Question {questionIndex + 1} of {ASSESSMENT_QUESTIONS.length}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        aria-label="Previous question"
                        onClick={() =>
                          setQuestionIndex((prev) => (prev - 1 + ASSESSMENT_QUESTIONS.length) % ASSESSMENT_QUESTIONS.length)
                        }
                        className="px-2 py-1 rounded-sm bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer"
                      >
                        Prev
                      </button>
                      <button
                        type="button"
                        aria-label="Next question"
                        onClick={() => setQuestionIndex((prev) => (prev + 1) % ASSESSMENT_QUESTIONS.length)}
                        className="px-2 py-1 rounded-sm bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-surface-elevated border border-outline-subtle">
                  <p className="font-body text-body-md text-on-surface mb-3">{currentQuestion.prompt}</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {currentQuestion.options.map((option, idx) => {
                      const isSelected = chosenOption === idx;
                      const isCorrect = idx === currentQuestion.correctIndex;
                      return (
                        <button
                          key={option}
                          type="button"
                          onClick={() => setSelectedAnswers((prev) => ({ ...prev, [questionIndex]: idx }))}
                          className={`text-left p-3 rounded-md border font-label text-label-lg transition-colors duration-150 cursor-pointer ${
                            isSelected && isCorrect
                              ? 'bg-primary/20 border-primary text-on-surface'
                              : isSelected && !isCorrect
                              ? 'bg-error/15 border-error text-on-surface'
                              : 'bg-background border-outline text-on-surface-muted hover:text-on-surface hover:border-highlight/60'
                          }`}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                  {chosenOption !== undefined && (
                    <p className="font-body text-body-sm text-secondary mt-3">
                      {chosenOption === currentQuestion.correctIndex ? 'Correct — ' : 'Review — '}
                      {currentQuestion.explanation}
                    </p>
                  )}
                </div>
                {onOpenAssessment && (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={onOpenAssessment}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors cursor-pointer"
                    >
                      <span>Open Full Assessment Workspace</span>
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Panel 5: Learning Analytics */}
          {activeTab === 'analytics' && (
            <div
              role="tabpanel"
              id="gallery-panel-analytics"
              aria-labelledby="gallery-tab-analytics"
              tabIndex={0}
              className="rounded-xl bg-surface-card border border-outline p-6 flex flex-col gap-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-label text-label-md text-on-surface-muted">Cohort Scope</span>
                <div className="inline-flex items-center gap-1 p-1 rounded-md bg-surface-elevated border border-outline-subtle">
                  {(
                    [
                      { id: 'all', label: 'All Cohorts' },
                      { id: 'cs402', label: 'CS402' },
                      { id: 'ml301', label: 'ML301' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAnalyticsFilter(item.id)}
                      className={`px-3 py-1 rounded-sm font-label text-label-md transition-colors duration-150 cursor-pointer ${
                        analyticsFilter === item.id
                          ? 'bg-primary text-on-primary'
                          : 'text-on-surface-muted hover:text-on-surface'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-surface-elevated border border-outline-subtle">
                  <p className="font-label text-label-md text-on-surface-muted">Avg Completion Rate</p>
                  <p className="font-headline text-headline-md text-secondary tabular-nums">
                    {analyticsMetrics.completion}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-surface-elevated border border-outline-subtle">
                  <p className="font-label text-label-md text-on-surface-muted">Time to Mastery</p>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {analyticsMetrics.masteryTime}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-surface-elevated border border-outline-subtle">
                  <p className="font-label text-label-md text-on-surface-muted">AI Assist Resolution</p>
                  <p className="font-headline text-headline-md text-highlight tabular-nums">
                    {analyticsMetrics.aiResolution}
                  </p>
                </div>
              </div>
              {onOpenProgress && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={onOpenProgress}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors cursor-pointer"
                  >
                    <span>Open Full Learning Progress</span>
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
