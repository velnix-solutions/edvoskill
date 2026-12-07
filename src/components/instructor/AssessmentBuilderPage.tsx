import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ASSESSMENT_BUILDER_COURSES,
  BUILDER_QUESTION_TYPES,
  INITIAL_ASSESSMENT_BUILDER_DRAFT,
  addQuestionToAssessment,
  cloneAssessmentDraft,
  computeAssessmentTotals,
  duplicateQuestionInAssessment,
  getQuestionTypeLabel,
  importFromQuestionBank,
  moveQuestionInAssessment,
  removeQuestionFromAssessment,
  updateQuestionInAssessment,
  validateAssessmentDraft,
} from '../../data/assessmentBuilderData';
import { canAccessInstructorDashboard } from '../../data/instructorDashboardData';
import { getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  AppRoute,
  AssessmentBuilderDraft,
  AssessmentBuilderViewState,
  AssessmentQuestionBankItem,
  BuilderAssessmentQuestion,
  BuilderAssessmentType,
  BuilderQuestionType,
  UserSession,
} from '../../types/edvoskill';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import {
  AssessmentPreviewModal,
  PublishAssessmentModal,
  QuestionBankModal,
} from './AssessmentBuilderModals';

interface AssessmentBuilderPageProps {
  session: UserSession | null;
  authToken: string | null;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

const STUDIO_STATES: { id: AssessmentBuilderViewState; label: string }[] = [
  { id: 'default', label: 'Default 3-Panel' },
  { id: 'empty', label: 'Empty Questions' },
  { id: 'save-failed', label: 'Save Failed' },
  { id: 'validation', label: 'Validation Error' },
];

export const AssessmentBuilderPage: React.FC<AssessmentBuilderPageProps> = ({
  session,
  authToken,
  onNavigate,
  onSignOut,
}) => {
  const hasInstructorAccess = canAccessInstructorDashboard(session);

  const [viewState, setViewState] = useState<AssessmentBuilderViewState>('default');
  const [draft, setDraft] = useState<AssessmentBuilderDraft>(() =>
    cloneAssessmentDraft(INITIAL_ASSESSMENT_BUILDER_DRAFT)
  );
  const [activeQuestionId, setActiveQuestionId] = useState<string>(
    INITIAL_ASSESSMENT_BUILDER_DRAFT.questions[0]?.id || ''
  );
  const [saveStatusText, setSaveStatusText] = useState('All changes saved • Just now');
  const [alertMessage, setAlertMessage] = useState<string | null>(null);
  const [announcerMsg, setAnnouncerMsg] = useState('');

  const [questionBankOpen, setQuestionBankOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [isPublishing, setIsPublishing] = useState(false);

  const promptTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!authToken || !hasInstructorAccess) return;
    let cancelled = false;
    fetch('/api/instructor/assessment-builder', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { draft?: AssessmentBuilderDraft } | null) => {
        if (!cancelled && data?.draft) {
          setDraft(data.draft);
          setActiveQuestionId((prevId) =>
            data.draft!.questions.some((q) => q.id === prevId)
              ? prevId
              : data.draft!.questions[0]?.id || ''
          );
          setSaveStatusText(data.draft.updatedLabel || 'All changes saved • Just now');
        }
      })
      .catch(() => {
        // Retain local preset offline
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, hasInstructorAccess]);

  const totals = useMemo(() => computeAssessmentTotals(draft), [draft]);

  const isEmptyMode = viewState === 'empty' || draft.questions.length === 0;
  const activeIndex = useMemo(() => {
    const idx = draft.questions.findIndex((q) => q.id === activeQuestionId);
    return idx >= 0 ? idx : 0;
  }, [draft.questions, activeQuestionId]);
  const activeQuestion = draft.questions[activeIndex];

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
                ? `You are currently signed in as ${session.name} (${session.role}). Switch to an Instructor account to author assessments.`
                : 'Sign in with an Instructor account to create, edit, and publish assessments in Assessment Builder.'}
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

  const persistDraft = async (nextDraft: AssessmentBuilderDraft, announceMessage?: string) => {
    setSaveStatusText('Saving...');
    if (authToken && viewState !== 'save-failed') {
      try {
        const res = await fetch('/api/instructor/assessment-builder', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ draft: nextDraft }),
        });
        if (!res.ok) {
          const errBody = (await res.json().catch(() => null)) as { error?: string } | null;
          setViewState('save-failed');
          setAlertMessage(
            errBody?.error || 'Auto-save failed due to a connection interruption. Please retry.'
          );
          setSaveStatusText('Auto-save interrupted');
          return;
        }
        const data = (await res.json()) as { draft?: AssessmentBuilderDraft };
        if (data.draft) {
          setDraft(data.draft);
        }
      } catch {
        setViewState('save-failed');
        setAlertMessage('Auto-save failed due to a connection interruption. Please retry.');
        setSaveStatusText('Auto-save interrupted');
        return;
      }
    }

    if (viewState === 'save-failed' || viewState === 'validation') {
      setViewState('default');
    }
    setAlertMessage(null);
    setSaveStatusText('All changes saved • Just now');
    if (announceMessage) setAnnouncerMsg(announceMessage);
  };

  const handleSelectStudioState = (nextState: AssessmentBuilderViewState) => {
    setViewState(nextState);
    if (nextState === 'save-failed') {
      setAlertMessage('Auto-save failed due to a connection interruption. Please retry.');
      setSaveStatusText('Auto-save interrupted');
    } else if (nextState === 'validation') {
      setAlertMessage(
        'Please add a question prompt and assign at least 1 mark before publishing.'
      );
    } else {
      setAlertMessage(null);
      if (nextState === 'default') {
        setSaveStatusText('All changes saved • Just now');
      }
    }
  };

  const handleUpdateQuestion = (updated: BuilderAssessmentQuestion) => {
    setDraft((prev) => updateQuestionInAssessment(prev, updated));
    setSaveStatusText('Unsaved changes');
  };

  const handleTypeChange = (nextType: BuilderQuestionType) => {
    if (!activeQuestion) return;
    const stamp = Date.now();
    const updated: BuilderAssessmentQuestion = {
      ...activeQuestion,
      type: nextType,
      options:
        nextType === 'mcq' || nextType === 'multi'
          ? activeQuestion.options && activeQuestion.options.length >= 2
            ? activeQuestion.options
            : [
                { id: `opt-${stamp}-1`, text: 'Option A', isCorrect: true },
                { id: `opt-${stamp}-2`, text: 'Option B', isCorrect: false },
              ]
          : activeQuestion.options,
      trueFalseAnswer:
        nextType === 'tf' ? activeQuestion.trueFalseAnswer || 'true' : activeQuestion.trueFalseAnswer,
      blankAnswers:
        nextType === 'blank'
          ? activeQuestion.blankAnswers ?? 'useState, useReducer'
          : activeQuestion.blankAnswers,
      matchingPairs:
        nextType === 'match'
          ? activeQuestion.matchingPairs && activeQuestion.matchingPairs.length > 0
            ? activeQuestion.matchingPairs
            : [
                { id: `pair-${stamp}-1`, left: 'useState', right: 'Local component state' },
                { id: `pair-${stamp}-2`, left: 'useReducer', right: 'Complex state transitions' },
              ]
          : activeQuestion.matchingPairs,
      rubricGuide:
        nextType === 'short' || nextType === 'long'
          ? activeQuestion.rubricGuide ??
            'Award full marks for clear reasoning and accurate technical terminology.'
          : activeQuestion.rubricGuide,
    };
    handleUpdateQuestion(updated);
    setAnnouncerMsg(`Changed question ${activeIndex + 1} to ${getQuestionTypeLabel(nextType)}`);
  };

  const handleApplyFormatting = (
    kind: 'bold' | 'italic' | 'bullets' | 'numbers' | 'code'
  ) => {
    if (!activeQuestion) return;
    const textarea = promptTextareaRef.current;
    const value = activeQuestion.prompt;
    const start = textarea ? textarea.selectionStart : value.length;
    const end = textarea ? textarea.selectionEnd : value.length;
    const selected = value.slice(start, end);

    let replacement = '';
    if (kind === 'bold') {
      replacement = `**${selected || 'important concept'}**`;
    } else if (kind === 'italic') {
      replacement = `*${selected || 'emphasis'}*`;
    } else if (kind === 'bullets') {
      replacement = selected
        ? selected
            .split('\n')
            .map((line) => (line.startsWith('- ') ? line : `- ${line}`))
            .join('\n')
        : '\n- Key criterion';
    } else if (kind === 'numbers') {
      replacement = selected
        ? selected
            .split('\n')
            .map((line, i) => `${i + 1}. ${line}`)
            .join('\n')
        : '\n1. Step one';
    } else {
      replacement = `\n\`\`\`ts\n${selected || 'const [state, setState] = useState(0);'}\n\`\`\``;
    }

    const nextPrompt = `${value.slice(0, start)}${replacement}${value.slice(end)}`;
    handleUpdateQuestion({ ...activeQuestion, prompt: nextPrompt });
  };

  const handleAddQuestion = () => {
    const result = addQuestionToAssessment(draft);
    setDraft(result.draft);
    setActiveQuestionId(result.addedId);
    if (viewState === 'empty') setViewState('default');
    setSaveStatusText('Unsaved changes');
    setAnnouncerMsg(`Added Question ${result.draft.questions.length}`);
  };

  const handleDuplicateQuestion = () => {
    if (!activeQuestion) return;
    const result = duplicateQuestionInAssessment(draft, activeQuestion.id);
    if (result.duplicatedId) {
      setDraft(result.draft);
      setActiveQuestionId(result.duplicatedId);
      setSaveStatusText('Unsaved changes');
      setAnnouncerMsg('Question duplicated');
    }
  };

  const handleRemoveQuestion = (questionId: string) => {
    const idx = draft.questions.findIndex((q) => q.id === questionId);
    const nextDraft = removeQuestionFromAssessment(draft, questionId);
    setDraft(nextDraft);
    if (activeQuestionId === questionId) {
      const fallback = nextDraft.questions[Math.max(0, idx - 1)] || nextDraft.questions[0];
      setActiveQuestionId(fallback?.id || '');
    }
    setSaveStatusText('Unsaved changes');
    setAnnouncerMsg('Question removed');
  };

  const handleMoveQuestion = (questionId: string, direction: 'up' | 'down') => {
    setDraft((prev) => moveQuestionInAssessment(prev, questionId, direction));
    setSaveStatusText('Unsaved changes');
  };

  const handleImportFromBank = (item: AssessmentQuestionBankItem) => {
    const result = importFromQuestionBank(draft, item);
    setDraft(result.draft);
    setActiveQuestionId(result.importedId);
    if (viewState === 'empty') setViewState('default');
    setQuestionBankOpen(false);
    setSaveStatusText('Unsaved changes');
    setAnnouncerMsg(`Imported "${item.title}" from Question Bank`);
  };

  const handleSaveQuestion = async () => {
    if (!activeQuestion) return;
    if (activeQuestion.prompt.trim().length < 3 || activeQuestion.marks < 1) {
      setViewState('validation');
      setAlertMessage(
        'Please add a question prompt and assign at least 1 mark before saving.'
      );
      return;
    }
    const sanitizedQuestion: BuilderAssessmentQuestion = {
      ...activeQuestion,
      prompt: activeQuestion.prompt.trim(),
      marks: Math.max(1, Math.min(100, Math.round(activeQuestion.marks) || 1)),
    };
    const nextDraft = updateQuestionInAssessment(draft, sanitizedQuestion);
    setDraft(nextDraft);
    await persistDraft(nextDraft, `Question ${activeIndex + 1} saved`);
  };

  const handleConfirmPublish = async () => {
    const validation = validateAssessmentDraft(draft);
    if (!validation.valid || isPublishing) {
      setPublishOpen(false);
      setViewState('validation');
      setAlertMessage(
        validation.errors[0] ||
          'Please add a question prompt and assign at least 1 mark before publishing.'
      );
      return;
    }
    setIsPublishing(true);

    let syncedFromServer = false;
    if (authToken) {
      try {
        await fetch('/api/instructor/assessment-builder', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ draft }),
        });
        const pubRes = await fetch('/api/instructor/assessment-builder/publish', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ draft }),
        });
        if (pubRes.ok) {
          const data = (await pubRes.json()) as { draft?: AssessmentBuilderDraft };
          if (data.draft) {
            setDraft(data.draft);
            syncedFromServer = true;
          }
        }
      } catch {
        // Fall back to local publish update
      }
    }

    if (!syncedFromServer) {
      setDraft((prev) => ({
        ...prev,
        status: 'Published',
        updatedLabel: 'Published • Just now',
      }));
    }

    setIsPublishing(false);
    setPublishOpen(false);
    setViewState('default');
    setAlertMessage(null);
    setSaveStatusText('Published • Just now');
    setAnnouncerMsg('Assessment published');
  };

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col overflow-x-hidden">
      {/* Top Builder Header */}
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
            <span className="hidden sm:inline">Dashboard</span>
          </button>

          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-headline text-headline-sm text-on-surface truncate">
                {draft.title || 'Untitled Assessment'}
              </p>
              <span
                className={`px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap shrink-0 ${
                  draft.status === 'Published'
                    ? 'bg-success/15 border border-success/40 text-success'
                    : 'bg-surface-card border border-outline text-on-surface-muted'
                }`}
              >
                {draft.status}
              </span>
            </div>
            <p
              className={`font-label text-label-sm ${
                viewState === 'save-failed' ? 'text-error' : 'text-secondary'
              }`}
            >
              {saveStatusText}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setQuestionBankOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span
              className="material-symbols-outlined text-[18px] text-highlight"
              aria-hidden="true"
            >
              library_books
            </span>
            <span className="hidden sm:inline">Question Bank</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              visibility
            </span>
            <span className="hidden sm:inline">Preview Assessment</span>
          </button>
          <button
            type="button"
            onClick={() => persistDraft(draft, 'Draft saved')}
            className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:border-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={() => setPublishOpen(true)}
            className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Publish Assessment
          </button>
        </div>
      </header>

      <div className="flex-1 max-w-[1440px] w-full mx-auto p-4 sm:p-6 lg:p-8 flex flex-col gap-6">
        <div aria-live="polite" className="sr-only">
          {announcerMsg}
        </div>

        {/* Studio State Preview Bar */}
        <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
          <span className="font-label text-label-md text-on-surface-muted">Studio State:</span>
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Preview assessment builder states"
          >
            {STUDIO_STATES.map((item) => {
              const active = viewState === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectStudioState(item.id)}
                  className={
                    active
                      ? 'px-2.5 py-1 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer'
                      : 'px-2.5 py-1 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer'
                  }
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Save Failed / Validation Alert Banner */}
        {alertMessage && (
          <div
            role="alert"
            className="rounded-lg bg-surface-card border border-error/60 p-4 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5">
              <span className="material-symbols-outlined text-[20px] text-error" aria-hidden="true">
                error
              </span>
              <p className="font-body text-body-sm text-on-surface">{alertMessage}</p>
            </div>
            <div className="flex items-center gap-2">
              {viewState === 'save-failed' && (
                <button
                  type="button"
                  onClick={() => {
                    setViewState('default');
                    persistDraft(draft, 'Save retried');
                  }}
                  className="px-3 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Retry
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setAlertMessage(null);
                  if (viewState === 'save-failed' || viewState === 'validation') {
                    setViewState('default');
                  }
                }}
                className="px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {/* Assessment Overview & Setup */}
        <section className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-headline text-headline-md text-on-surface">
                Create Your Assessment
              </h1>
              <p className="font-body text-body-sm text-on-surface-muted">
                Build meaningful assessments to evaluate student understanding and learning progress.
              </p>
            </div>
            <span className="px-3 py-1 rounded-full bg-surface border border-outline font-label text-label-md text-secondary tabular-nums whitespace-nowrap shrink-0">
              {isEmptyMode ? 0 : totals.totalQuestions} Questions •{' '}
              {isEmptyMode ? 0 : totals.totalMarks} Marks • {draft.durationMinutes} min
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="flex flex-col gap-1">
              <label
                htmlFor="ab-title-input"
                className="font-label text-label-sm text-on-surface-muted uppercase"
              >
                Assessment Title
              </label>
              <input
                id="ab-title-input"
                type="text"
                value={draft.title}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, title: e.target.value }));
                  setSaveStatusText('Unsaved changes');
                }}
                className="px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="ab-course-select"
                className="font-label text-label-sm text-on-surface-muted uppercase"
              >
                Associated Course
              </label>
              <select
                id="ab-course-select"
                value={draft.courseTitle}
                onChange={(e) => {
                  setDraft((prev) => ({ ...prev, courseTitle: e.target.value }));
                  setSaveStatusText('Unsaved changes');
                }}
                className="px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
              >
                {ASSESSMENT_BUILDER_COURSES.map((course) => (
                  <option key={course} value={course}>
                    {course}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="ab-type-select"
                className="font-label text-label-sm text-on-surface-muted uppercase"
              >
                Assessment Type
              </label>
              <select
                id="ab-type-select"
                value={draft.assessmentType}
                onChange={(e) => {
                  setDraft((prev) => ({
                    ...prev,
                    assessmentType: e.target.value as BuilderAssessmentType,
                  }));
                  setSaveStatusText('Unsaved changes');
                }}
                className="px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
              >
                <option value="Quiz">Quiz</option>
                <option value="Practice Test">Practice Test</option>
                <option value="Graded Assessment">Graded Assessment</option>
                <option value="Final Examination">Final Examination</option>
              </select>
            </div>

            <div className="flex flex-col gap-1">
              <label
                htmlFor="ab-duration-input"
                className="font-label text-label-sm text-on-surface-muted uppercase"
              >
                Estimated Duration (min)
              </label>
              <input
                id="ab-duration-input"
                type="number"
                min={1}
                max={360}
                value={draft.durationMinutes}
                onChange={(e) => {
                  const val = Math.max(1, Math.min(360, Number(e.target.value) || 1));
                  setDraft((prev) => ({ ...prev, durationMinutes: val }));
                  setSaveStatusText('Unsaved changes');
                }}
                className="px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
              />
            </div>
          </div>
        </section>

        {/* Three-Panel Authoring Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Panel: Question Navigator (3 cols) */}
          <aside
            aria-label="Question navigator"
            className="lg:col-span-3 rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-4"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-label text-label-lg text-on-surface">Questions</h2>
              <button
                type="button"
                onClick={handleAddQuestion}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-sm hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  add
                </span>
                <span>Add Question</span>
              </button>
            </div>

            {isEmptyMode ? (
              <div className="rounded-md bg-surface border border-outline-subtle p-6 text-center flex flex-col items-center gap-3">
                <span
                  className="material-symbols-outlined text-[28px] text-on-surface-muted"
                  aria-hidden="true"
                >
                  quiz
                </span>
                <div>
                  <p className="font-label text-label-md text-on-surface">No Questions Yet</p>
                  <p className="font-body text-body-sm text-on-surface-muted mt-1">
                    Add a question or import from Question Bank.
                  </p>
                </div>
                <div className="flex flex-col gap-2 w-full">
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="w-full px-3 py-2 rounded-md bg-primary text-on-primary font-label text-label-sm whitespace-nowrap cursor-pointer"
                  >
                    + Add First Question
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuestionBankOpen(true)}
                    className="w-full px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-sm whitespace-nowrap cursor-pointer"
                  >
                    Browse Question Bank
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {draft.questions.map((q, idx) => {
                  const active = q.id === activeQuestion?.id;
                  return (
                    <div
                      key={q.id}
                      className={`rounded-md border p-3 flex flex-col gap-2 transition-colors ${
                        active
                          ? 'bg-primary/15 border-primary'
                          : 'bg-surface border-outline-subtle hover:border-outline'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveQuestionId(q.id)}
                        className="w-full text-left flex flex-col gap-1 cursor-pointer min-w-0"
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span
                            className={`font-label text-label-sm ${
                              active ? 'text-highlight' : 'text-on-surface-muted'
                            }`}
                          >
                            Q{idx + 1} • {getQuestionTypeLabel(q.type)}
                          </span>
                          <span className="font-label text-label-sm text-on-surface tabular-nums shrink-0">
                            {q.marks}m
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-on-surface truncate w-full">
                          {q.prompt}
                        </p>
                      </button>

                      <div className="flex items-center justify-end gap-1 pt-1 border-t border-outline-subtle/60">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveQuestion(q.id, 'up')}
                          aria-label={`Move question ${idx + 1} up`}
                          className="p-1 rounded-sm text-on-surface-muted hover:text-on-surface disabled:opacity-30 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            arrow_upward
                          </span>
                        </button>
                        <button
                          type="button"
                          disabled={idx === draft.questions.length - 1}
                          onClick={() => handleMoveQuestion(q.id, 'down')}
                          aria-label={`Move question ${idx + 1} down`}
                          className="p-1 rounded-sm text-on-surface-muted hover:text-on-surface disabled:opacity-30 cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            arrow_downward
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveQuestion(q.id)}
                          aria-label={`Delete question ${idx + 1}`}
                          className="p-1 rounded-sm text-on-surface-muted hover:text-error cursor-pointer"
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Center Panel: Question Editor (6 cols) */}
          <main className="lg:col-span-6 rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-5">
            {isEmptyMode || !activeQuestion ? (
              <div className="py-12 px-4 text-center flex flex-col items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-surface border border-outline flex items-center justify-center text-highlight">
                  <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                    edit_note
                  </span>
                </div>
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Select or Add a Question
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                  Create a new question from scratch or import reusable questions from the Question
                  Bank.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleAddQuestion}
                    className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    + Add First Question
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuestionBankOpen(true)}
                    className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Browse Question Bank
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-subtle">
                  <div>
                    <span className="font-label text-label-sm text-highlight uppercase">
                      Question {activeIndex + 1}
                    </span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Question Editor
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <label htmlFor="qe-type-select" className="sr-only">
                      Question type
                    </label>
                    <select
                      id="qe-type-select"
                      value={activeQuestion.type}
                      onChange={(e) => handleTypeChange(e.target.value as BuilderQuestionType)}
                      className="px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface font-label text-label-md"
                    >
                      {BUILDER_QUESTION_TYPES.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Rich Question Toolbar */}
                <div
                  className="flex flex-wrap items-center gap-1 p-1.5 rounded-md bg-surface border border-outline-subtle"
                  role="toolbar"
                  aria-label="Question formatting"
                >
                  <button
                    type="button"
                    aria-label="Bold"
                    onClick={() => handleApplyFormatting('bold')}
                    className="p-1.5 rounded-sm text-on-surface-muted hover:text-on-surface hover:bg-surface-card cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      format_bold
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="Italic"
                    onClick={() => handleApplyFormatting('italic')}
                    className="p-1.5 rounded-sm text-on-surface-muted hover:text-on-surface hover:bg-surface-card cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      format_italic
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="Bulleted list"
                    onClick={() => handleApplyFormatting('bullets')}
                    className="p-1.5 rounded-sm text-on-surface-muted hover:text-on-surface hover:bg-surface-card cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      format_list_bulleted
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="Numbered list"
                    onClick={() => handleApplyFormatting('numbers')}
                    className="p-1.5 rounded-sm text-on-surface-muted hover:text-on-surface hover:bg-surface-card cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      format_list_numbered
                    </span>
                  </button>
                  <button
                    type="button"
                    aria-label="Code block"
                    onClick={() => handleApplyFormatting('code')}
                    className="p-1.5 rounded-sm text-on-surface-muted hover:text-on-surface hover:bg-surface-card cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      code
                    </span>
                  </button>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="qe-prompt" className="font-label text-label-md text-on-surface">
                    Question Prompt
                  </label>
                  <textarea
                    ref={promptTextareaRef}
                    id="qe-prompt"
                    rows={3}
                    value={activeQuestion.prompt}
                    onChange={(e) =>
                      handleUpdateQuestion({ ...activeQuestion, prompt: e.target.value })
                    }
                    className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 font-body text-body-sm"
                  />
                </div>

                {/* Dynamic Answer Configuration */}
                <div className="rounded-lg bg-surface border border-outline-subtle p-4 flex flex-col gap-3">
                  {(activeQuestion.type === 'mcq' || activeQuestion.type === 'multi') && (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-label text-label-md text-on-surface">
                          {activeQuestion.type === 'mcq'
                            ? 'Answer Options (Select 1 Correct)'
                            : 'Answer Options (Select Multiple Correct)'}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            const opts = activeQuestion.options || [];
                            const nextOpt = {
                              id: `opt-${Date.now()}-${opts.length + 1}`,
                              text: `Option ${String.fromCharCode(65 + opts.length)}`,
                              isCorrect: false,
                            };
                            handleUpdateQuestion({
                              ...activeQuestion,
                              options: [...opts, nextOpt],
                            });
                          }}
                          className="text-highlight hover:text-on-surface font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          + Add Option
                        </button>
                      </div>

                      {(activeQuestion.options || []).map((opt, idx) => (
                        <div key={opt.id} className="flex items-center gap-2.5">
                          <input
                            type={activeQuestion.type === 'mcq' ? 'radio' : 'checkbox'}
                            name={`correct-opt-${activeQuestion.id}`}
                            checked={opt.isCorrect}
                            aria-label={`Mark option ${idx + 1} correct`}
                            onChange={() => {
                              const nextOptions = (activeQuestion.options || []).map((o) =>
                                activeQuestion.type === 'mcq'
                                  ? { ...o, isCorrect: o.id === opt.id }
                                  : o.id === opt.id
                                    ? { ...o, isCorrect: !o.isCorrect }
                                    : o
                              );
                              handleUpdateQuestion({
                                ...activeQuestion,
                                options: nextOptions,
                              });
                            }}
                            className="text-primary focus:ring-primary bg-surface-card border-outline"
                          />
                          <input
                            type="text"
                            value={opt.text}
                            aria-label={`Option ${idx + 1} text`}
                            onChange={(e) => {
                              const nextOptions = (activeQuestion.options || []).map((o) =>
                                o.id === opt.id ? { ...o, text: e.target.value } : o
                              );
                              handleUpdateQuestion({
                                ...activeQuestion,
                                options: nextOptions,
                              });
                            }}
                            className="flex-1 px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm"
                          />
                          {(activeQuestion.options?.length || 0) > 2 && (
                            <button
                              type="button"
                              aria-label={`Remove option ${idx + 1}`}
                              onClick={() => {
                                const remaining = (activeQuestion.options || []).filter(
                                  (o) => o.id !== opt.id
                                );
                                if (!remaining.some((o) => o.isCorrect) && remaining[0]) {
                                  remaining[0] = { ...remaining[0], isCorrect: true };
                                }
                                handleUpdateQuestion({
                                  ...activeQuestion,
                                  options: remaining,
                                });
                              }}
                              className="p-1 text-on-surface-muted hover:text-error cursor-pointer"
                            >
                              <span
                                className="material-symbols-outlined text-[18px]"
                                aria-hidden="true"
                              >
                                close
                              </span>
                            </button>
                          )}
                        </div>
                      ))}
                    </>
                  )}

                  {activeQuestion.type === 'tf' && (
                    <>
                      <p className="font-label text-label-md text-on-surface">Correct Answer</p>
                      <div className="flex items-center gap-5">
                        <label className="inline-flex items-center gap-2 font-body text-body-sm text-on-surface cursor-pointer">
                          <input
                            type="radio"
                            name={`tf-ans-${activeQuestion.id}`}
                            checked={(activeQuestion.trueFalseAnswer || 'true') === 'true'}
                            onChange={() =>
                              handleUpdateQuestion({
                                ...activeQuestion,
                                trueFalseAnswer: 'true',
                              })
                            }
                            className="text-primary bg-surface-card border-outline"
                          />
                          True
                        </label>
                        <label className="inline-flex items-center gap-2 font-body text-body-sm text-on-surface cursor-pointer">
                          <input
                            type="radio"
                            name={`tf-ans-${activeQuestion.id}`}
                            checked={activeQuestion.trueFalseAnswer === 'false'}
                            onChange={() =>
                              handleUpdateQuestion({
                                ...activeQuestion,
                                trueFalseAnswer: 'false',
                              })
                            }
                            className="text-primary bg-surface-card border-outline"
                          />
                          False
                        </label>
                      </div>
                    </>
                  )}

                  {activeQuestion.type === 'blank' && (
                    <>
                      <label
                        htmlFor="blank-ans"
                        className="font-label text-label-md text-on-surface"
                      >
                        Accepted Blank Answers (comma-separated)
                      </label>
                      <input
                        id="blank-ans"
                        type="text"
                        value={activeQuestion.blankAnswers || ''}
                        onChange={(e) =>
                          handleUpdateQuestion({
                            ...activeQuestion,
                            blankAnswers: e.target.value,
                          })
                        }
                        className="px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm"
                      />
                    </>
                  )}

                  {activeQuestion.type === 'match' && (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-label text-label-md text-on-surface">Matching Pairs</p>
                        <button
                          type="button"
                          onClick={() => {
                            const pairs = activeQuestion.matchingPairs || [];
                            handleUpdateQuestion({
                              ...activeQuestion,
                              matchingPairs: [
                                ...pairs,
                                {
                                  id: `pair-${Date.now()}-${pairs.length + 1}`,
                                  left: `Concept ${pairs.length + 1}`,
                                  right: `Definition ${pairs.length + 1}`,
                                },
                              ],
                            });
                          }}
                          className="text-highlight hover:text-on-surface font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          + Add Pair
                        </button>
                      </div>
                      <div className="flex flex-col gap-2">
                        {(activeQuestion.matchingPairs || []).map((pair, idx) => (
                          <div key={pair.id} className="grid grid-cols-12 gap-2 items-center">
                            <input
                              type="text"
                              value={pair.left}
                              aria-label={`Left item ${idx + 1}`}
                              onChange={(e) => {
                                const nextPairs = (activeQuestion.matchingPairs || []).map((p) =>
                                  p.id === pair.id ? { ...p, left: e.target.value } : p
                                );
                                handleUpdateQuestion({
                                  ...activeQuestion,
                                  matchingPairs: nextPairs,
                                });
                              }}
                              className="col-span-5 px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm"
                            />
                            <input
                              type="text"
                              value={pair.right}
                              aria-label={`Right match ${idx + 1}`}
                              onChange={(e) => {
                                const nextPairs = (activeQuestion.matchingPairs || []).map((p) =>
                                  p.id === pair.id ? { ...p, right: e.target.value } : p
                                );
                                handleUpdateQuestion({
                                  ...activeQuestion,
                                  matchingPairs: nextPairs,
                                });
                              }}
                              className="col-span-6 px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm"
                            />
                            {(activeQuestion.matchingPairs?.length || 0) > 1 && (
                              <button
                                type="button"
                                aria-label={`Remove pair ${idx + 1}`}
                                onClick={() => {
                                  const nextPairs = (activeQuestion.matchingPairs || []).filter(
                                    (p) => p.id !== pair.id
                                  );
                                  handleUpdateQuestion({
                                    ...activeQuestion,
                                    matchingPairs: nextPairs,
                                  });
                                }}
                                className="col-span-1 flex justify-center p-1 text-on-surface-muted hover:text-error cursor-pointer"
                              >
                                <span
                                  className="material-symbols-outlined text-[18px]"
                                  aria-hidden="true"
                                >
                                  close
                                </span>
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </>
                  )}

                  {(activeQuestion.type === 'short' || activeQuestion.type === 'long') && (
                    <>
                      <label
                        htmlFor="short-guide"
                        className="font-label text-label-md text-on-surface"
                      >
                        Expected Answer / Evaluation Rubric
                      </label>
                      <textarea
                        id="short-guide"
                        rows={activeQuestion.type === 'long' ? 3 : 2}
                        value={activeQuestion.rubricGuide || ''}
                        onChange={(e) =>
                          handleUpdateQuestion({
                            ...activeQuestion,
                            rubricGuide: e.target.value,
                          })
                        }
                        className="px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm"
                      />
                    </>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="qe-marks" className="font-label text-label-md text-on-surface">
                      Marks Allocation
                    </label>
                    <input
                      id="qe-marks"
                      type="number"
                      min={1}
                      max={100}
                      value={activeQuestion.marks}
                      onChange={(e) =>
                        handleUpdateQuestion({
                          ...activeQuestion,
                          marks: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                      className="px-3.5 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label
                      htmlFor="qe-explanation"
                      className="font-label text-label-md text-on-surface"
                    >
                      Answer Explanation
                    </label>
                    <input
                      id="qe-explanation"
                      type="text"
                      value={activeQuestion.explanation}
                      onChange={(e) =>
                        handleUpdateQuestion({
                          ...activeQuestion,
                          explanation: e.target.value,
                        })
                      }
                      placeholder="Shown to students after release..."
                      className="px-3.5 py-2 rounded-md bg-surface border border-outline text-on-surface placeholder:text-on-surface-muted font-body text-body-sm"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-outline-subtle">
                  <button
                    type="button"
                    onClick={handleDuplicateQuestion}
                    className="px-3.5 py-2 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Duplicate Question
                  </button>
                  <button
                    type="button"
                    onClick={handleSaveQuestion}
                    className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Save Question
                  </button>
                </div>
              </>
            )}
          </main>

          {/* Right Panel: Assessment Settings (3 cols) */}
          <aside
            aria-label="Assessment settings"
            className="lg:col-span-3 rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-4"
          >
            <h2 className="font-label text-label-lg text-on-surface pb-2 border-b border-outline-subtle">
              Assessment Settings
            </h2>

            <div className="flex flex-col gap-3 font-body text-body-sm">
              <div className="flex items-center justify-between">
                <span className="text-on-surface-muted">Total Questions</span>
                <span className="font-label text-label-md text-on-surface tabular-nums">
                  {isEmptyMode ? 0 : totals.totalQuestions}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-on-surface-muted">Total Marks</span>
                <span className="font-label text-label-md text-secondary tabular-nums">
                  {isEmptyMode ? 0 : totals.totalMarks}
                </span>
              </div>

              <div className="flex flex-col gap-1 pt-2 border-t border-outline-subtle">
                <label
                  htmlFor="set-passing"
                  className="font-label text-label-sm text-on-surface-muted uppercase"
                >
                  Passing Score (%)
                </label>
                <input
                  id="set-passing"
                  type="number"
                  min={1}
                  max={100}
                  value={draft.passingScorePercent}
                  onChange={(e) => {
                    const val = Math.max(1, Math.min(100, Number(e.target.value) || 1));
                    setDraft((prev) => ({ ...prev, passingScorePercent: val }));
                    setSaveStatusText('Unsaved changes');
                  }}
                  className="px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor="set-attempts"
                  className="font-label text-label-sm text-on-surface-muted uppercase"
                >
                  Maximum Attempts
                </label>
                <select
                  id="set-attempts"
                  value={draft.maxAttemptsLabel}
                  onChange={(e) => {
                    setDraft((prev) => ({
                      ...prev,
                      maxAttemptsLabel: e.target.value as AssessmentBuilderDraft['maxAttemptsLabel'],
                    }));
                    setSaveStatusText('Unsaved changes');
                  }}
                  className="px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                >
                  <option value="2 Attempts">2 Attempts</option>
                  <option value="1 Attempt">1 Attempt</option>
                  <option value="Unlimited">Unlimited</option>
                </select>
              </div>

              <div className="flex items-center justify-between pt-2 border-t border-outline-subtle">
                <span className="font-label text-label-md text-on-surface">Randomize Questions</span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.randomizeQuestions}
                  aria-label="Randomize Questions"
                  onClick={() => {
                    setDraft((prev) => ({
                      ...prev,
                      randomizeQuestions: !prev.randomizeQuestions,
                    }));
                    setSaveStatusText('Unsaved changes');
                  }}
                  className={
                    draft.randomizeQuestions
                      ? 'w-10 h-5 rounded-full bg-primary p-0.5 flex items-center justify-end cursor-pointer transition-colors'
                      : 'w-10 h-5 rounded-full bg-surface-elevated border border-outline p-0.5 flex items-center justify-start cursor-pointer transition-colors'
                  }
                >
                  <span
                    className={
                      draft.randomizeQuestions
                        ? 'w-4 h-4 rounded-full bg-on-primary'
                        : 'w-4 h-4 rounded-full bg-on-surface-muted'
                    }
                  />
                </button>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-label text-label-md text-on-surface">
                  Show Results Immediately
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={draft.showResultsImmediately}
                  aria-label="Show Results Immediately"
                  onClick={() => {
                    setDraft((prev) => ({
                      ...prev,
                      showResultsImmediately: !prev.showResultsImmediately,
                    }));
                    setSaveStatusText('Unsaved changes');
                  }}
                  className={
                    draft.showResultsImmediately
                      ? 'w-10 h-5 rounded-full bg-primary p-0.5 flex items-center justify-end cursor-pointer transition-colors'
                      : 'w-10 h-5 rounded-full bg-surface-elevated border border-outline p-0.5 flex items-center justify-start cursor-pointer transition-colors'
                  }
                >
                  <span
                    className={
                      draft.showResultsImmediately
                        ? 'w-4 h-4 rounded-full bg-on-primary'
                        : 'w-4 h-4 rounded-full bg-on-surface-muted'
                    }
                  />
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>

      {/* Modals */}
      <QuestionBankModal
        open={questionBankOpen}
        existingPrompts={draft.questions.map((q) => q.prompt)}
        onClose={() => setQuestionBankOpen(false)}
        onImportQuestion={handleImportFromBank}
      />

      <AssessmentPreviewModal
        open={previewOpen}
        draft={draft}
        initialQuestionIndex={activeIndex}
        onClose={() => setPreviewOpen(false)}
      />

      <PublishAssessmentModal
        open={publishOpen}
        draft={draft}
        isPublishing={isPublishing}
        onClose={() => setPublishOpen(false)}
        onConfirmPublish={handleConfirmPublish}
      />
    </div>
  );
};
