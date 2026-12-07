import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  COURSE_BUILDER_CATEGORIES,
  COURSE_BUILDER_SECTIONS,
  addAssessmentToDraft,
  addLessonToModule,
  addModuleToDraft,
  addResourceToDraft,
  computeBuilderReadiness,
  createDefaultCourseDraft,
  moveModuleInDraft,
  removeLessonFromModule,
  updateLessonInDraft,
} from '../../data/courseBuilderData';
import { canAccessInstructorDashboard } from '../../data/instructorDashboardData';
import { getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  AppRoute,
  BuilderLessonItem,
  BuilderLessonKind,
  CourseBuilderDraft,
  CourseBuilderSectionId,
  CourseBuilderViewState,
  CourseLevel,
  UserSession,
} from '../../types/edvoskill';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import { CourseCoverArt } from '../courses/CourseArtwork';
import {
  CourseBuilderPreviewModal,
  LessonEditorModal,
  PublishCourseModal,
} from './CourseBuilderModals';

interface CourseBuilderPageProps {
  courseId: string;
  session: UserSession | null;
  authToken: string | null;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

const VIEW_STATES: { id: CourseBuilderViewState; label: string }[] = [
  { id: 'default', label: 'Default Studio' },
  { id: 'empty-curriculum', label: 'Empty Curriculum' },
  { id: 'save-failed', label: 'Save Failed' },
  { id: 'network-error', label: 'Network Error' },
];

const LESSON_KIND_META: Record<
  BuilderLessonKind,
  { icon: string; toneClass: string; label: string }
> = {
  video: { icon: 'play_circle', toneClass: 'text-secondary', label: 'Video' },
  text: { icon: 'article', toneClass: 'text-highlight', label: 'Text' },
  quiz: { icon: 'quiz', toneClass: 'text-warning', label: 'Quiz' },
  lab: { icon: 'terminal', toneClass: 'text-secondary', label: 'Lab' },
};

function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.\s+/i, '');
  const parts = cleaned.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ER';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const CourseBuilderPage: React.FC<CourseBuilderPageProps> = ({
  courseId,
  session,
  authToken,
  onNavigate,
  onSignOut,
}) => {
  const hasInstructorAccess = canAccessInstructorDashboard(session);

  const [viewState, setViewState] = useState<CourseBuilderViewState>('default');
  const [activeSection, setActiveSection] = useState<CourseBuilderSectionId>('overview');
  const [draft, setDraft] = useState<CourseBuilderDraft>(() => createDefaultCourseDraft(courseId));
  const [saveStatusText, setSaveStatusText] = useState('All changes saved · Just now');
  const [announcerMsg, setAnnouncerMsg] = useState('');

  // Thumbnail upload state
  const [customThumbUrl, setCustomThumbUrl] = useState<string | null>(null);
  const thumbInputRef = useRef<HTMLInputElement | null>(null);
  const resourceInputRef = useRef<HTMLInputElement | null>(null);

  // Add module / lesson inline inputs
  const [newModuleTitle, setNewModuleTitle] = useState('');
  const [addingLessonModuleId, setAddingLessonModuleId] = useState<string | null>(null);
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newLessonKind, setNewLessonKind] = useState<BuilderLessonKind>('video');
  const [newLessonDuration, setNewLessonDuration] = useState('12m');

  // Add assessment inline inputs
  const [newAssessmentTitle, setNewAssessmentTitle] = useState('');
  const [newAssessmentKind, setNewAssessmentKind] = useState<'Quiz' | 'Assignment'>('Quiz');
  const [newAssessmentMarks, setNewAssessmentMarks] = useState('20');

  // Modals
  const [editingLesson, setEditingLesson] = useState<{
    moduleId: string;
    lesson: BuilderLessonItem;
  } | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  useEffect(() => {
    setDraft(createDefaultCourseDraft(courseId));
    setSaveStatusText('All changes saved · Just now');
    setCustomThumbUrl(null);
  }, [courseId]);

  useEffect(() => {
    if (!authToken || !hasInstructorAccess) return;
    let cancelled = false;
    fetch(`/api/instructor/course-builder/${encodeURIComponent(courseId)}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { draft?: CourseBuilderDraft } | null) => {
        if (!cancelled && data?.draft) {
          setDraft(data.draft);
          setSaveStatusText(data.draft.updatedLabel || 'All changes saved · Just now');
        }
      })
      .catch(() => {
        // Retain local preset offline
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, courseId, hasInstructorAccess]);

  const readiness = useMemo(() => computeBuilderReadiness(draft), [draft]);

  if (!hasInstructorAccess) {
    return (
      <div className="min-h-screen bg-background text-on-background flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-xl bg-surface-card border border-outline p-8 flex flex-col items-center text-center gap-5">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2.5 cursor-pointer"
          >
            <AuthBrandLogo />
            <span className="font-headline text-headline-sm text-on-surface">EdvoSkill</span>
          </button>

          <div className="w-14 h-14 rounded-full bg-primary-container border border-primary/50 flex items-center justify-center text-highlight">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              lock
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="font-headline text-headline-md text-on-surface">
              Instructor Access Required
            </h1>
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              {session
                ? `You are currently signed in as ${session.name} (${session.role}). Switch to an Instructor account to open the Course Builder studio.`
                : 'Sign in with an Instructor account to create, structure, and publish courses in Course Builder.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            {session ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    onNavigate('/login');
                  }}
                  className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Switch to Instructor Login
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard')}
                  className="px-5 py-2.5 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Return to {getPortalBreadcrumbLabel(session.role)}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Instructor Sign In
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/signup')}
                  className="px-5 py-2.5 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Create Instructor Account
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  const instructorName = session?.name || 'Dr. Elena Ross';
  const instructorInitials = getInitials(instructorName);

  const persistDraft = async (nextDraft: CourseBuilderDraft, announceMessage?: string) => {
    setSaveStatusText('Saving...');
    if (authToken && viewState !== 'save-failed') {
      try {
        const res = await fetch(
          `/api/instructor/course-builder/${encodeURIComponent(nextDraft.id)}`,
          {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ draft: nextDraft }),
          }
        );
        if (!res.ok) {
          setViewState('save-failed');
          setSaveStatusText('Auto-save interrupted');
          return;
        }
        const payload = (await res.json()) as { draft?: CourseBuilderDraft };
        if (payload.draft) {
          setDraft(payload.draft);
        }
      } catch {
        setViewState('save-failed');
        setSaveStatusText('Auto-save interrupted');
        return;
      }
    }

    if (viewState === 'save-failed') {
      setViewState('default');
    }
    setSaveStatusText('All changes saved · Just now');
    if (announceMessage) setAnnouncerMsg(announceMessage);
  };

  const handleConfirmPublish = async () => {
    if (!readiness.canPublish || isPublishing) return;
    setIsPublishing(true);

    if (authToken) {
      try {
        await fetch(`/api/instructor/course-builder/${encodeURIComponent(draft.id)}`, {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ draft }),
        });
        const res = await fetch(
          `/api/instructor/course-builder/${encodeURIComponent(draft.id)}/publish`,
          {
            method: 'POST',
            headers: { Authorization: `Bearer ${authToken}` },
          }
        );
        if (res.ok) {
          const payload = (await res.json()) as { draft?: CourseBuilderDraft };
          if (payload.draft) {
            setDraft(payload.draft);
          }
        }
      } catch {
        // Local publish fallback below
      }
    }

    setDraft((prev) => ({
      ...prev,
      status: 'Published',
      updatedLabel: 'Published · Just now',
    }));
    setSaveStatusText('Published · Live for enrolled cohorts');
    setPublishOpen(false);
    setIsPublishing(false);
    setAnnouncerMsg(`${draft.title} published successfully.`);
  };

  const handleThumbUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCustomThumbUrl(url);
    setSaveStatusText(`Thumbnail updated (${file.name})`);
    setAnnouncerMsg(`Course thumbnail updated to ${file.name}.`);
  };

  const handleResourceUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const kb = Math.max(1, Math.round(file.size / 1024));
    const sizeLabel = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
    const nextDraft = addResourceToDraft(draft, {
      name: file.name,
      metaLabel: `${file.name.split('.').pop()?.toUpperCase() || 'File'} · ${sizeLabel}`,
      moduleLabel: draft.modules.length > 0 ? 'Module 01' : 'General',
      statusLabel: 'Uploaded',
    });
    setDraft(nextDraft);
    setSaveStatusText(`Uploaded ${file.name}`);
    setAnnouncerMsg(`Uploaded ${file.name}.`);
    e.target.value = '';
  };

  const handleAddModule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newModuleTitle.trim()) return;
    const nextDraft = addModuleToDraft(draft, newModuleTitle);
    setDraft(nextDraft);
    setNewModuleTitle('');
    if (viewState === 'empty-curriculum') {
      setViewState('default');
    }
    void persistDraft(nextDraft, 'New module added to curriculum.');
  };

  const handleAddLesson = (e: React.FormEvent, moduleId: string) => {
    e.preventDefault();
    if (!newLessonTitle.trim()) return;
    const nextDraft = addLessonToModule(draft, moduleId, {
      title: newLessonTitle,
      kind: newLessonKind,
      durationLabel: newLessonDuration,
    });
    setDraft(nextDraft);
    setNewLessonTitle('');
    setAddingLessonModuleId(null);
    void persistDraft(nextDraft, 'New lesson added.');
  };

  const handleAddAssessment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAssessmentTitle.trim()) return;
    const parsedMarks = Math.max(5, Math.min(200, Number(newAssessmentMarks) || 20));
    const nextDraft = addAssessmentToDraft(draft, {
      title: newAssessmentTitle,
      kind: newAssessmentKind,
      moduleLabel: draft.modules.length > 0 ? `Module 0${draft.modules.length}` : 'Module 01',
      marks: parsedMarks,
      targetRoute: newAssessmentKind === 'Quiz' ? '/assessment' : '/assignments',
    });
    setDraft(nextDraft);
    setNewAssessmentTitle('');
    void persistDraft(nextDraft, `Added ${newAssessmentKind} ${newAssessmentTitle}.`);
  };

  const showEmptyCurriculum = viewState === 'empty-curriculum' || draft.modules.length === 0;

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-background text-on-background">
      {/* 3A. Top Builder Header */}
      <header className="sticky top-0 z-30 bg-surface border-b border-outline px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('/instructor-dashboard')}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              arrow_back
            </span>
            <span className="hidden sm:inline">Course Management</span>
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            <div className="hidden sm:block shrink-0">
              <AuthBrandLogo />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 min-w-0">
                <p className="font-headline text-headline-sm text-on-surface truncate">
                  {draft.title || 'Untitled Course'}
                </p>
                <span
                  className={`px-2.5 py-0.5 rounded-full border font-label text-label-sm whitespace-nowrap shrink-0 ${
                    draft.status === 'Published'
                      ? 'bg-success/15 border-success/40 text-success'
                      : 'bg-surface-card border-outline text-on-surface-muted'
                  }`}
                >
                  {draft.status}
                </span>
              </div>
              <p className="font-label text-label-sm text-secondary truncate">{saveStatusText}</p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              visibility
            </span>
            <span className="hidden sm:inline">Preview Course</span>
          </button>

          <button
            type="button"
            onClick={() => void persistDraft(draft, 'Course draft saved.')}
            className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:border-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            Save Draft
          </button>

          <button
            type="button"
            onClick={() => setPublishOpen(true)}
            className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Publish Course
          </button>

          <div
            title={instructorName}
            className="hidden md:flex w-9 h-9 rounded-full bg-primary-container border border-primary/50 text-on-primary-container font-label text-label-md items-center justify-center shrink-0"
          >
            {instructorInitials}
          </div>
        </div>
      </header>

      {/* Main Studio Container */}
      <div className="flex-1 max-w-[1440px] w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6">
        <div aria-live="polite" className="sr-only">
          {announcerMsg}
        </div>

        {/* Studio State Preview Bar */}
        <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="font-label text-label-md text-on-surface-muted">Builder State:</span>
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Preview course builder states"
          >
            {VIEW_STATES.map((opt) => {
              const active = viewState === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setViewState(opt.id);
                    if (opt.id === 'empty-curriculum') {
                      setActiveSection('curriculum');
                    } else if (opt.id === 'save-failed') {
                      setSaveStatusText('Auto-save failed');
                    } else {
                      setSaveStatusText('All changes saved · Just now');
                    }
                  }}
                  className={`px-2.5 py-1 rounded-md font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Save Failed Alert Banner */}
        {viewState === 'save-failed' && (
          <div
            role="alert"
            className="rounded-lg bg-surface-card border border-error/60 p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[20px] text-error" aria-hidden="true">
                error
              </span>
              <p className="font-body text-body-sm text-on-surface">
                Auto-save failed due to a connection interruption. Your latest edits are kept locally.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setViewState('default');
                void persistDraft(draft, 'Draft synced with server.');
              }}
              className="px-3.5 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              Retry Save
            </button>
          </div>
        )}

        {/* Network Error State */}
        {viewState === 'network-error' ? (
          <section className="rounded-lg bg-surface-card border border-error/60 p-10 text-center flex flex-col items-center gap-4">
            <span className="material-symbols-outlined text-[40px] text-error" aria-hidden="true">
              cloud_off
            </span>
            <h1 className="font-headline text-headline-sm text-on-surface">
              Unable to Load Course Builder
            </h1>
            <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
              We could not load your course draft right now. Please try again.
            </p>
            <button
              type="button"
              onClick={() => setViewState('default')}
              className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </section>
        ) : (
          /* Builder Two-Column Workspace */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* 3B. Left Builder Section Navigation */}
            <nav
              aria-label="Course builder sections"
              className="lg:col-span-3 flex lg:flex-col gap-1.5 overflow-x-auto pb-2 lg:pb-0 rounded-lg bg-surface-card border border-outline p-3"
            >
              {COURSE_BUILDER_SECTIONS.map((sec) => {
                const active = activeSection === sec.id;
                return (
                  <button
                    key={sec.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => setActiveSection(sec.id)}
                    className={`shrink-0 flex items-center justify-between gap-2 px-3 py-2.5 rounded-md font-label text-label-md text-left whitespace-nowrap cursor-pointer transition-colors ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'text-on-surface-muted hover:text-on-surface hover:bg-surface'
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {sec.icon}
                      </span>
                      <span>{sec.label}</span>
                    </span>
                    {sec.id === 'curriculum' && (
                      <span className="font-label text-label-sm tabular-nums">
                        {showEmptyCurriculum ? 0 : draft.modules.length}
                      </span>
                    )}
                    {sec.id === 'overview' && (
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        check_circle
                      </span>
                    )}
                    {sec.id === 'info' && draft.title.trim().length >= 3 && (
                      <span
                        className={`material-symbols-outlined text-[16px] ${
                          active ? 'text-on-primary' : 'text-success'
                        }`}
                        aria-hidden="true"
                      >
                        check_circle
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Main Authoring Canvas */}
            <main className="lg:col-span-9 flex flex-col gap-6">
              {/* 4. Course Overview Section */}
              {activeSection === 'overview' && (
                <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-6">
                  <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-outline-subtle">
                    <div>
                      <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface">
                        Build Your Course
                      </h1>
                      <p className="font-body text-body-md text-on-surface-muted mt-1">
                        Create an engaging learning experience by organizing your content, lessons,
                        and assessments.
                      </p>
                    </div>
                    <span className="font-label text-label-md text-secondary tabular-nums whitespace-nowrap shrink-0">
                      {readiness.completedCount} of {readiness.totalCount} stages ready
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                    <div className="md:col-span-4 h-40 rounded-lg overflow-hidden border border-outline">
                      {customThumbUrl ? (
                        <img
                          src={customThumbUrl}
                          alt={`${draft.title} thumbnail`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <CourseCoverArt
                          title={draft.title}
                          category={draft.category}
                          tone={draft.tone}
                          compact
                          hideOverlay
                        />
                      )}
                    </div>
                    <div className="md:col-span-8 flex flex-col gap-3">
                      <div className="flex flex-wrap items-center gap-2.5 font-label text-label-md">
                        <span className="text-highlight">{draft.status}</span>
                        <span className="text-outline" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-on-surface-muted">
                          {draft.category} · {draft.level}
                        </span>
                        <span className="text-outline" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-on-surface-muted tabular-nums">
                          {draft.modules.length} modules · {readiness.totalLessons} lessons
                        </span>
                      </div>
                      <h2 className="font-headline text-headline-md text-on-surface">
                        {draft.title}
                      </h2>
                      <div
                        className="w-full h-2 rounded-full bg-surface-elevated overflow-hidden"
                        role="progressbar"
                        aria-valuenow={readiness.percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label="Course setup progress"
                      >
                        <div
                          className="h-full bg-primary rounded-full transition-all duration-300"
                          style={{ width: `${readiness.percent}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => setActiveSection('curriculum')}
                          className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Open Curriculum Builder
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveSection('info')}
                          className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Edit Course Info
                        </button>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* 5. Course Information Section */}
              {activeSection === 'info' && (
                <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-6">
                  <div className="pb-4 border-b border-outline-subtle">
                    <h2 className="font-headline text-headline-md text-on-surface">
                      Course Information
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                      Define your course title, learning outcomes, and promotional media.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                      <label htmlFor="cb-title" className="font-label text-label-md text-on-surface">
                        Course Title
                      </label>
                      <input
                        id="cb-title"
                        type="text"
                        value={draft.title}
                        onChange={(e) => {
                          setDraft((prev) => ({ ...prev, title: e.target.value }));
                          setSaveStatusText('Unsaved changes');
                        }}
                        className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                      <label
                        htmlFor="cb-short-desc"
                        className="font-label text-label-md text-on-surface"
                      >
                        Short Description
                      </label>
                      <input
                        id="cb-short-desc"
                        type="text"
                        value={draft.shortDescription}
                        onChange={(e) => {
                          setDraft((prev) => ({ ...prev, shortDescription: e.target.value }));
                          setSaveStatusText('Unsaved changes');
                        }}
                        className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="cb-category"
                        className="font-label text-label-md text-on-surface"
                      >
                        Course Category
                      </label>
                      <select
                        id="cb-category"
                        value={draft.category}
                        onChange={(e) => {
                          setDraft((prev) => ({ ...prev, category: e.target.value }));
                          setSaveStatusText('Unsaved changes');
                        }}
                        className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:outline-none font-body text-body-sm"
                      >
                        {COURSE_BUILDER_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="cb-level" className="font-label text-label-md text-on-surface">
                        Skill Level
                      </label>
                      <select
                        id="cb-level"
                        value={draft.level}
                        onChange={(e) => {
                          setDraft((prev) => ({ ...prev, level: e.target.value as CourseLevel }));
                          setSaveStatusText('Unsaved changes');
                        }}
                        className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:outline-none font-body text-body-sm"
                      >
                        <option value="Beginner">Beginner</option>
                        <option value="Intermediate">Intermediate</option>
                        <option value="Advanced">Advanced</option>
                        <option value="Professional">Professional</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1.5 sm:col-span-2">
                      <label
                        htmlFor="cb-objectives"
                        className="font-label text-label-md text-on-surface"
                      >
                        Learning Objectives
                      </label>
                      <textarea
                        id="cb-objectives"
                        rows={3}
                        value={draft.objectives}
                        onChange={(e) => {
                          setDraft((prev) => ({ ...prev, objectives: e.target.value }));
                          setSaveStatusText('Unsaved changes');
                        }}
                        className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                      />
                    </div>
                  </div>

                  {/* Course Thumbnail Upload */}
                  <div className="rounded-lg bg-surface border border-outline-subtle p-4 flex flex-wrap items-center gap-4">
                    <div className="w-36 h-24 rounded-md overflow-hidden border border-outline shrink-0">
                      {customThumbUrl ? (
                        <img
                          src={customThumbUrl}
                          alt="Thumbnail preview"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <CourseCoverArt
                          title={draft.title}
                          category={draft.category}
                          tone={draft.tone}
                          compact
                          hideOverlay
                        />
                      )}
                    </div>
                    <div className="flex flex-col gap-2">
                      <p className="font-label text-label-md text-on-surface">Course Thumbnail</p>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Recommended 16:9 ratio · JPG or PNG up to 5 MB
                      </p>
                      <input
                        ref={thumbInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleThumbUpload}
                        className="sr-only"
                        aria-label="Upload course thumbnail image"
                      />
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => thumbInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface hover:border-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Replace Image
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDraft((prev) => ({
                              ...prev,
                              tone: prev.tone === 'primary' ? 'secondary' : 'primary',
                            }));
                            setSaveStatusText('Cover palette updated');
                          }}
                          className="px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Switch Accent
                        </button>
                        {customThumbUrl && (
                          <button
                            type="button"
                            onClick={() => {
                              setCustomThumbUrl(null);
                              setSaveStatusText('Custom thumbnail removed');
                            }}
                            className="px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-error font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {/* 6 & 7. Curriculum Builder + Lesson Content Editor */}
              {activeSection === 'curriculum' && (
                <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline-subtle">
                    <div>
                      <h2 className="font-headline text-headline-md text-on-surface">
                        Course Curriculum
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                        Organize modules, lessons, and content types in sequence.
                      </p>
                    </div>
                  </div>

                  {/* Add Module Bar */}
                  <form onSubmit={handleAddModule} className="flex flex-col sm:flex-row gap-2.5">
                    <label htmlFor="new-module-title" className="sr-only">
                      New module title
                    </label>
                    <input
                      id="new-module-title"
                      type="text"
                      value={newModuleTitle}
                      onChange={(e) => setNewModuleTitle(e.target.value)}
                      placeholder="New module title (e.g., Monorepo Scaling)..."
                      className="flex-1 px-3.5 py-2 rounded-md bg-surface border border-outline text-on-surface placeholder:text-on-surface-muted/60 focus:border-primary focus:outline-none font-body text-body-sm"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        add
                      </span>
                      <span>Add Module</span>
                    </button>
                  </form>

                  {/* Empty Curriculum State */}
                  {showEmptyCurriculum ? (
                    <div className="rounded-lg bg-surface border border-outline-subtle p-10 text-center flex flex-col items-center gap-3">
                      <span
                        className="material-symbols-outlined text-[36px] text-on-surface-muted"
                        aria-hidden="true"
                      >
                        account_tree
                      </span>
                      <h3 className="font-headline text-headline-sm text-on-surface">
                        No Modules Added Yet
                      </h3>
                      <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                        Create your first module to start adding video, text, document, and
                        assessment lessons.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setViewState('default');
                          if (draft.modules.length === 0) {
                            const seeded = addModuleToDraft(draft, 'Module Foundations');
                            setDraft(seeded);
                          }
                        }}
                        className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Add First Module
                      </button>
                    </div>
                  ) : (
                    /* Modules List */
                    <div className="flex flex-col gap-4">
                      {draft.modules.map((mod, modIdx) => (
                        <div
                          key={mod.id}
                          className="rounded-lg bg-surface border border-outline p-4 flex flex-col gap-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="material-symbols-outlined text-[18px] text-on-surface-muted shrink-0"
                                aria-hidden="true"
                              >
                                drag_indicator
                              </span>
                              <span className="font-label text-label-sm text-highlight uppercase whitespace-nowrap shrink-0 tabular-nums">
                                Module 0{modIdx + 1}
                              </span>
                              <h3 className="font-label text-label-lg text-on-surface truncate">
                                {mod.title}
                              </h3>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                disabled={modIdx === 0}
                                aria-label={`Move ${mod.title} up`}
                                onClick={() => setDraft((prev) => moveModuleInDraft(prev, mod.id, 'up'))}
                                className="p-1.5 rounded-md text-on-surface-muted hover:text-on-surface disabled:opacity-30 cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                  arrow_upward
                                </span>
                              </button>
                              <button
                                type="button"
                                disabled={modIdx === draft.modules.length - 1}
                                aria-label={`Move ${mod.title} down`}
                                onClick={() =>
                                  setDraft((prev) => moveModuleInDraft(prev, mod.id, 'down'))
                                }
                                className="p-1.5 rounded-md text-on-surface-muted hover:text-on-surface disabled:opacity-30 cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                  arrow_downward
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setAddingLessonModuleId((cur) => (cur === mod.id ? null : mod.id));
                                  setNewLessonTitle('');
                                }}
                                className="px-2.5 py-1 rounded-md bg-surface-card border border-outline text-on-surface hover:border-primary font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                + Add Lesson
                              </button>
                              <button
                                type="button"
                                aria-label={`${mod.collapsed ? 'Expand' : 'Collapse'} ${mod.title}`}
                                onClick={() =>
                                  setDraft((prev) => ({
                                    ...prev,
                                    modules: prev.modules.map((m) =>
                                      m.id === mod.id ? { ...m, collapsed: !m.collapsed } : m
                                    ),
                                  }))
                                }
                                className="p-1.5 rounded-md text-on-surface-muted hover:text-on-surface cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                  {mod.collapsed ? 'expand_more' : 'expand_less'}
                                </span>
                              </button>
                            </div>
                          </div>

                          {/* Inline Add Lesson Form */}
                          {addingLessonModuleId === mod.id && (
                            <form
                              onSubmit={(e) => handleAddLesson(e, mod.id)}
                              className="rounded-md bg-surface-card border border-primary/40 p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                            >
                              <input
                                type="text"
                                required
                                value={newLessonTitle}
                                onChange={(e) => setNewLessonTitle(e.target.value)}
                                placeholder="Lesson title..."
                                className="sm:col-span-5 px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                              />
                              <select
                                value={newLessonKind}
                                onChange={(e) =>
                                  setNewLessonKind(e.target.value as BuilderLessonKind)
                                }
                                className="sm:col-span-3 px-2.5 py-1.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                              >
                                <option value="video">Video</option>
                                <option value="text">Text</option>
                                <option value="lab">Lab</option>
                                <option value="quiz">Quiz</option>
                              </select>
                              <input
                                type="text"
                                value={newLessonDuration}
                                onChange={(e) => setNewLessonDuration(e.target.value)}
                                placeholder="12m"
                                className="sm:col-span-2 px-2.5 py-1.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
                              />
                              <button
                                type="submit"
                                className="sm:col-span-2 px-3 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Add
                              </button>
                            </form>
                          )}

                          {!mod.collapsed && (
                            <div className="flex flex-col gap-2 pl-4 border-l border-outline-subtle">
                              {mod.lessons.length === 0 ? (
                                <p className="font-body text-body-sm text-on-surface-muted py-1">
                                  No lessons in this module yet. Click &ldquo;+ Add Lesson&rdquo; to
                                  create one.
                                </p>
                              ) : (
                                mod.lessons.map((lesson, lesIdx) => {
                                  const kindMeta = LESSON_KIND_META[lesson.kind];
                                  return (
                                    <div
                                      key={lesson.id}
                                      className="rounded-md bg-surface-card border border-outline-subtle px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2"
                                    >
                                      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                                        <span
                                          className={`material-symbols-outlined text-[18px] ${kindMeta.toneClass}`}
                                          aria-hidden="true"
                                        >
                                          {kindMeta.icon}
                                        </span>
                                        <span className="font-label text-label-md text-on-surface">
                                          Lesson 0{lesIdx + 1}: {lesson.title}
                                        </span>
                                        <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                                          {kindMeta.label} · {lesson.durationLabel}
                                          {lesson.freePreview ? ' · Free Preview' : ''}
                                        </span>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setEditingLesson({ moduleId: mod.id, lesson })
                                        }
                                        className="font-label text-label-md text-highlight hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                                      >
                                        Edit Content
                                      </button>
                                    </div>
                                  );
                                })
                              )}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* 8. Learning Materials Section */}
              {activeSection === 'materials' && (
                <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline-subtle">
                    <div>
                      <h2 className="font-headline text-headline-md text-on-surface">
                        Course Resources
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                        Upload PDFs, study guides, and reference links.
                      </p>
                    </div>
                    <input
                      ref={resourceInputRef}
                      type="file"
                      onChange={handleResourceUpload}
                      className="sr-only"
                      aria-label="Upload course resource file"
                    />
                    <button
                      type="button"
                      onClick={() => resourceInputRef.current?.click()}
                      className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Upload Resources
                    </button>
                  </div>

                  {draft.resources.length === 0 ? (
                    <p className="font-body text-body-sm text-on-surface-muted">
                      No downloadable resources uploaded yet.
                    </p>
                  ) : (
                    <div className="rounded-lg bg-surface border border-outline-subtle divide-y divide-outline-subtle">
                      {draft.resources.map((res) => (
                        <div
                          key={res.id}
                          className="p-4 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="font-label text-label-md text-on-surface truncate">
                              {res.name}
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                              {res.metaLabel} · {res.moduleLabel}
                            </p>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <span className="font-label text-label-sm text-success">
                              {res.statusLabel}
                            </span>
                            <button
                              type="button"
                              aria-label={`Remove ${res.name}`}
                              onClick={() =>
                                setDraft((prev) => ({
                                  ...prev,
                                  resources: prev.resources.filter((r) => r.id !== res.id),
                                }))
                              }
                              className="text-on-surface-muted hover:text-error cursor-pointer"
                            >
                              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                delete
                              </span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>
              )}

              {/* 9. Assessments Configuration Section */}
              {activeSection === 'assessments' && (
                <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline-subtle">
                    <div>
                      <h2 className="font-headline text-headline-md text-on-surface">
                        Course Assessments
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                        Associate quizzes and assignments with course modules.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigate('/assessment-builder')}
                        className="px-3.5 py-2 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Open Assessment Builder
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('/assessment')}
                        className="px-3.5 py-2 rounded-md bg-surface border border-outline text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Open Quiz Workspace
                      </button>
                      <button
                        type="button"
                        onClick={() => onNavigate('/instructor-assignments')}
                        className="px-3.5 py-2 rounded-md bg-surface border border-outline text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Open Assignments
                      </button>
                    </div>
                  </div>

                  <form
                    onSubmit={handleAddAssessment}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center"
                  >
                    <input
                      type="text"
                      value={newAssessmentTitle}
                      onChange={(e) => setNewAssessmentTitle(e.target.value)}
                      placeholder="New quiz or assignment title..."
                      className="sm:col-span-6 px-3.5 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                    />
                    <select
                      value={newAssessmentKind}
                      onChange={(e) =>
                        setNewAssessmentKind(e.target.value as 'Quiz' | 'Assignment')
                      }
                      className="sm:col-span-2 px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                    >
                      <option value="Quiz">Quiz</option>
                      <option value="Assignment">Assignment</option>
                    </select>
                    <input
                      type="number"
                      min={5}
                      max={200}
                      value={newAssessmentMarks}
                      onChange={(e) => setNewAssessmentMarks(e.target.value)}
                      aria-label="Total marks"
                      className="sm:col-span-2 px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
                    />
                    <button
                      type="submit"
                      className="sm:col-span-2 px-3.5 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      + Attach
                    </button>
                  </form>

                  <div className="rounded-lg bg-surface border border-outline-subtle divide-y divide-outline-subtle">
                    {draft.assessments.map((asmt) => (
                      <div
                        key={asmt.id}
                        className="p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-label text-label-md text-on-surface">{asmt.title}</p>
                          <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                            {asmt.kind} · {asmt.moduleLabel} · {asmt.marks} Marks
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate(asmt.targetRoute)}
                          className="font-label text-label-md text-highlight hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Edit in Builder
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* 10. Pricing & Enrollment Section */}
              {activeSection === 'pricing' && (
                <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-5">
                  <div className="pb-4 border-b border-outline-subtle">
                    <h2 className="font-headline text-headline-md text-on-surface">
                      Pricing &amp; Enrollment
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                      Configure enrollment type and student access dates.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="cb-enroll-type"
                        className="font-label text-label-md text-on-surface"
                      >
                        Enrollment Type
                      </label>
                      <select
                        id="cb-enroll-type"
                        value={draft.enrollmentType}
                        onChange={(e) => {
                          setDraft((prev) => ({
                            ...prev,
                            enrollmentType: e.target.value as 'free' | 'paid',
                          }));
                          setSaveStatusText('Unsaved changes');
                        }}
                        className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                      >
                        <option value="free">Free Course</option>
                        <option value="paid">Paid Course</option>
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label
                        htmlFor="cb-enroll-access"
                        className="font-label text-label-md text-on-surface"
                      >
                        Enrollment Availability
                      </label>
                      <select
                        id="cb-enroll-access"
                        value={draft.enrollmentAvailability}
                        onChange={(e) => {
                          setDraft((prev) => ({
                            ...prev,
                            enrollmentAvailability: e.target.value as
                              | 'Open Enrollment'
                              | 'Restricted Enrollment',
                          }));
                          setSaveStatusText('Unsaved changes');
                        }}
                        className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                      >
                        <option value="Open Enrollment">Open Enrollment</option>
                        <option value="Restricted Enrollment">Restricted Enrollment</option>
                      </select>
                    </div>

                    {draft.enrollmentType === 'paid' && (
                      <div className="sm:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="cb-price"
                            className="font-label text-label-md text-on-surface"
                          >
                            Course Price (USD)
                          </label>
                          <input
                            id="cb-price"
                            type="number"
                            min={1}
                            max={5000}
                            value={draft.priceUsd}
                            onChange={(e) => {
                              setDraft((prev) => ({
                                ...prev,
                                priceUsd: Number(e.target.value) || 0,
                              }));
                              setSaveStatusText('Unsaved changes');
                            }}
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="cb-capacity"
                            className="font-label text-label-md text-on-surface"
                          >
                            Max Enrollment Capacity
                          </label>
                          <input
                            id="cb-capacity"
                            type="number"
                            value={draft.maxCapacity}
                            onChange={(e) => {
                              setDraft((prev) => ({ ...prev, maxCapacity: e.target.value }));
                              setSaveStatusText('Unsaved changes');
                            }}
                            placeholder="Unlimited"
                            className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* 11. Course Settings Section */}
              {activeSection === 'settings' && (
                <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-5">
                  <div className="pb-4 border-b border-outline-subtle">
                    <h2 className="font-headline text-headline-md text-on-surface">
                      Course Settings
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                      Control visibility, completion criteria, and student experience.
                    </p>
                  </div>
                  <div className="rounded-lg bg-surface border border-outline-subtle divide-y divide-outline-subtle">
                    <div className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-label text-label-md text-on-surface">
                          Certificate Eligibility
                        </p>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          Issue a completion certificate when all required lessons and quizzes pass
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draft.certificateEligible}
                        aria-label="Certificate Eligibility"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            certificateEligible: !prev.certificateEligible,
                          }))
                        }
                        className={`w-11 h-6 rounded-full p-0.5 flex items-center shrink-0 cursor-pointer transition-colors ${
                          draft.certificateEligible
                            ? 'bg-primary justify-end'
                            : 'bg-surface-elevated border border-outline justify-start'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full ${
                            draft.certificateEligible ? 'bg-on-primary' : 'bg-on-surface-muted'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-label text-label-md text-on-surface">
                          Course Discussions
                        </p>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          Allow enrolled learners to post questions on lessons
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draft.discussionsEnabled}
                        aria-label="Course Discussions"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            discussionsEnabled: !prev.discussionsEnabled,
                          }))
                        }
                        className={`w-11 h-6 rounded-full p-0.5 flex items-center shrink-0 cursor-pointer transition-colors ${
                          draft.discussionsEnabled
                            ? 'bg-primary justify-end'
                            : 'bg-surface-elevated border border-outline justify-start'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full ${
                            draft.discussionsEnabled ? 'bg-on-primary' : 'bg-on-surface-muted'
                          }`}
                        />
                      </button>
                    </div>

                    <div className="p-4 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-label text-label-md text-on-surface">
                          Cohort Pacing Reminders
                        </p>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          Send weekly milestone reminders for active cohorts
                        </p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={draft.cohortPacingReminders}
                        aria-label="Cohort Pacing Reminders"
                        onClick={() =>
                          setDraft((prev) => ({
                            ...prev,
                            cohortPacingReminders: !prev.cohortPacingReminders,
                          }))
                        }
                        className={`w-11 h-6 rounded-full p-0.5 flex items-center shrink-0 cursor-pointer transition-colors ${
                          draft.cohortPacingReminders
                            ? 'bg-primary justify-end'
                            : 'bg-surface-elevated border border-outline justify-start'
                        }`}
                      >
                        <span
                          className={`w-5 h-5 rounded-full ${
                            draft.cohortPacingReminders ? 'bg-on-primary' : 'bg-on-surface-muted'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </section>
              )}

              {/* 12. Review & Publish Section */}
              {activeSection === 'review' && (
                <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-6">
                  <div className="pb-4 border-b border-outline-subtle">
                    <h2 className="font-headline text-headline-md text-on-surface">
                      Review Your Course
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                      Verify all required sections are complete before publishing.
                    </p>
                  </div>

                  <div className="rounded-lg bg-surface border border-outline-subtle divide-y divide-outline-subtle">
                    {readiness.items.map((item) => (
                      <div
                        key={item.id}
                        className="p-3.5 flex flex-wrap items-center justify-between gap-3"
                      >
                        <button
                          type="button"
                          onClick={() => setActiveSection(item.sectionId)}
                          className="font-label text-label-md text-on-surface hover:text-highlight text-left cursor-pointer"
                        >
                          {item.label}
                        </button>
                        <span
                          className={`inline-flex items-center gap-1 font-label text-label-sm ${
                            item.completed ? 'text-success' : 'text-warning'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            {item.completed ? 'check_circle' : 'pending'}
                          </span>
                          {item.completed ? 'Completed' : 'Needs Review'}
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3">
                    <button
                      type="button"
                      onClick={() => void persistDraft(draft, 'Course saved as Draft.')}
                      className="px-4 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Save as Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => setPublishOpen(true)}
                      className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Publish Course
                    </button>
                  </div>
                </section>
              )}
            </main>
          </div>
        )}
      </div>

      {/* Modals */}
      <LessonEditorModal
        open={Boolean(editingLesson)}
        lesson={editingLesson?.lesson || null}
        onClose={() => setEditingLesson(null)}
        onSave={(updates) => {
          if (!editingLesson) return;
          const nextDraft = updateLessonInDraft(
            draft,
            editingLesson.moduleId,
            editingLesson.lesson.id,
            updates
          );
          setDraft(nextDraft);
          setEditingLesson(null);
          void persistDraft(nextDraft, 'Lesson content saved.');
        }}
        onDelete={() => {
          if (!editingLesson) return;
          const nextDraft = removeLessonFromModule(
            draft,
            editingLesson.moduleId,
            editingLesson.lesson.id
          );
          setDraft(nextDraft);
          setEditingLesson(null);
          void persistDraft(nextDraft, 'Lesson removed from module.');
        }}
      />

      <PublishCourseModal
        open={publishOpen}
        courseTitle={draft.title}
        readiness={readiness}
        isPublishing={isPublishing}
        onClose={() => setPublishOpen(false)}
        onConfirmPublish={() => void handleConfirmPublish()}
      />

      <CourseBuilderPreviewModal
        open={previewOpen}
        draft={draft}
        instructorName={instructorName}
        customThumbUrl={customThumbUrl}
        onClose={() => setPreviewOpen(false)}
      />
    </div>
  );
};
