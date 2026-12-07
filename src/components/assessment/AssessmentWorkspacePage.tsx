import React, { useEffect, useMemo, useState } from 'react';
import {
  ASSESSMENT_QUIZ_LIST,
  computeAssessmentStats,
  formatCountdownMMSS,
  gradeAssessmentAttempt,
  resolveAssessmentQuiz,
} from '../../data/assessmentData';
import {
  AppRoute,
  AssessmentAnswerValue,
  AssessmentQuestionFormat,
  AssessmentViewState,
  UserSession,
} from '../../types/edvoskill';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import { AssessmentReviewView } from './AssessmentReviewView';
import { AssessmentSubmittedView } from './AssessmentSubmittedView';
import { QuestionCard } from './QuestionCard';
import { QuestionNavigator } from './QuestionNavigator';

interface AssessmentWorkspacePageProps {
  quizId: string;
  session: UserSession | null;
  authToken: string | null;
  onSelectQuizId: (quizId: string) => void;
  onOpenCourseWorkspace: (courseId: string) => void;
  onNavigate: (route: AppRoute) => void;
}

const STATE_OPTIONS: { id: AssessmentViewState; label: string }[] = [
  { id: 'in-progress', label: 'In Progress' },
  { id: 'instructions', label: 'Instructions' },
  { id: 'review', label: 'Review & Submit' },
  { id: 'submitted', label: 'Submitted' },
  { id: 'network-error', label: 'Network Error' },
  { id: 'unavailable', label: 'Unavailable' },
];

const FORMAT_QUICK_FILTERS: { format: AssessmentQuestionFormat; label: string }[] = [
  { format: 'mcq', label: 'Multiple Choice' },
  { format: 'multi', label: 'Multiple Select' },
  { format: 'tf', label: 'True / False' },
  { format: 'short', label: 'Short Answer' },
  { format: 'fill', label: 'Fill in Blanks' },
];

export const AssessmentWorkspacePage: React.FC<AssessmentWorkspacePageProps> = ({
  quizId,
  authToken,
  onSelectQuizId,
  onOpenCourseWorkspace,
  onNavigate,
}) => {
  const quiz = useMemo(() => resolveAssessmentQuiz(quizId), [quizId]);

  const [viewState, setViewState] = useState<AssessmentViewState>('in-progress');
  const [currentQuestionNumber, setCurrentQuestionNumber] = useState<number>(
    quiz.defaultQuestionNumber
  );
  const [answers, setAnswers] = useState<Record<string, AssessmentAnswerValue>>(
    quiz.initialAnswers
  );
  const [flaggedIds, setFlaggedIds] = useState<string[]>(quiz.initialFlaggedIds);
  const [remainingSeconds, setRemainingSeconds] = useState<number>(quiz.initialRemainingSeconds);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'error'>('saved');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedAtLabel, setSubmittedAtLabel] = useState('Dec 6, 2026 · 01:49');
  const [announcerMsg, setAnnouncerMsg] = useState('');

  // Reset workspace state cleanly when switching quizzes
  useEffect(() => {
    setViewState('in-progress');
    setCurrentQuestionNumber(quiz.defaultQuestionNumber);
    setAnswers(quiz.initialAnswers);
    setFlaggedIds(quiz.initialFlaggedIds);
    setRemainingSeconds(quiz.initialRemainingSeconds);
    setSaveStatus('saved');
    setMobileNavOpen(false);
  }, [quiz]);

  // Countdown timer when assessment is active
  useEffect(() => {
    if (viewState !== 'in-progress' && viewState !== 'review' && viewState !== 'network-error') {
      return;
    }
    const timer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [viewState]);

  // Close mobile navigator drawer with Escape
  useEffect(() => {
    if (!mobileNavOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileNavOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileNavOpen]);

  const activeQuestion = useMemo(() => {
    return (
      quiz.questions.find((q) => q.number === currentQuestionNumber) || quiz.questions[0]
    );
  }, [quiz.questions, currentQuestionNumber]);

  const stats = useMemo(
    () => computeAssessmentStats(quiz, answers, flaggedIds),
    [quiz, answers, flaggedIds]
  );

  const gradingSummary = useMemo(
    () => gradeAssessmentAttempt(quiz, answers),
    [quiz, answers]
  );

  const handleStateSwitch = (nextState: AssessmentViewState) => {
    setViewState(nextState);
    if (nextState === 'network-error') {
      setSaveStatus('error');
    } else {
      setSaveStatus('saved');
    }
    setAnnouncerMsg(`Assessment state: ${nextState}`);
  };

  const triggerAutoSave = () => {
    if (viewState === 'network-error') return;
    setSaveStatus('saving');
    window.setTimeout(() => {
      setSaveStatus('saved');
    }, 180);
  };

  const handleChangeAnswer = (questionId: string, value: AssessmentAnswerValue) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
    triggerAutoSave();
  };

  const handleClearAnswer = (questionId: string) => {
    setAnswers((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });
    triggerAutoSave();
    setAnnouncerMsg('Selected answer cleared.');
  };

  const handleToggleFlag = (questionId: string) => {
    setFlaggedIds((prev) => {
      const exists = prev.includes(questionId);
      const next = exists ? prev.filter((id) => id !== questionId) : [...prev, questionId];
      setAnnouncerMsg(exists ? 'Review flag removed.' : 'Question marked for review.');
      return next;
    });
  };

  const handleJumpToQuestion = (num: number) => {
    const clamped = Math.max(1, Math.min(quiz.questions.length, num));
    setCurrentQuestionNumber(clamped);
    setViewState('in-progress');
    setAnnouncerMsg(`Navigated to Question ${String(clamped).padStart(2, '0')}`);
  };

  const handleJumpToFormat = (format: AssessmentQuestionFormat) => {
    // Prefer a question of this format in the current quiz
    const match = quiz.questions.find((q) => q.format === format);
    if (match) {
      handleJumpToQuestion(match.number);
    }
  };

  const handleFinalSubmit = async () => {
    setIsSubmitting(true);
    try {
      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      setSubmittedAtLabel(`Dec 6, 2026 · ${hh}:${mm}`);

      if (authToken) {
        try {
          await fetch(`/api/assessments/${encodeURIComponent(quiz.id)}/submit`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              earnedMarks: gradingSummary.earnedMarks,
              totalMarks: gradingSummary.totalMarks,
              answeredCount: gradingSummary.answeredCount,
            }),
          });
        } catch {
          // Local submission confirmation remains resilient
        }
      }

      setViewState('submitted');
      setSaveStatus('saved');
      setAnnouncerMsg('Assessment submitted successfully.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetake = () => {
    setAnswers({});
    setFlaggedIds([]);
    setCurrentQuestionNumber(1);
    setRemainingSeconds(quiz.timeLimitMinutes * 60);
    setViewState('in-progress');
    setSaveStatus('saved');
    setAnnouncerMsg('Started a fresh attempt.');
  };

  const paddedCurrent = String(activeQuestion.number).padStart(2, '0');
  const paddedTotal = String(quiz.questions.length).padStart(2, '0');
  const timerLow = remainingSeconds < 180;

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden bg-background text-on-background">
      {/* A. Top Assessment Header */}
      <header className="sticky top-0 z-30 bg-surface border-b border-outline px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('/dashboard')}
            aria-label="EdvoSkill Home"
            className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md cursor-pointer"
          >
            <AuthBrandLogo />
          </button>
          <div className="min-w-0">
            <p className="font-label text-label-md text-on-surface-muted truncate">
              {quiz.courseTitle}
            </p>
            <h1 className="font-headline text-headline-sm text-on-surface truncate">
              {quiz.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          {/* Question Progress */}
          <span
            id="header-q-progress"
            className="font-label text-label-md text-on-surface tabular-nums whitespace-nowrap"
          >
            Question {paddedCurrent} of {paddedTotal}
          </span>

          {/* Countdown Timer */}
          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md font-label text-label-md tabular-nums whitespace-nowrap ${
              timerLow
                ? 'bg-warning/20 text-warning border border-warning/40'
                : 'bg-secondary-container text-on-secondary-container'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              timer
            </span>
            <span>{formatCountdownMMSS(remainingSeconds)}</span>
          </div>

          {/* Save Status */}
          <span
            className={`hidden md:inline-flex items-center gap-1.5 font-label text-label-md whitespace-nowrap ${
              saveStatus === 'error'
                ? 'text-error'
                : saveStatus === 'saving'
                ? 'text-highlight'
                : 'text-secondary'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {saveStatus === 'error' ? 'cloud_off' : 'cloud_done'}
            </span>
            <span>
              {saveStatus === 'error' ? 'Sync paused' : saveStatus === 'saving' ? 'Saving...' : 'Saved'}
            </span>
          </span>

          {/* Instructions Shortcut */}
          <button
            type="button"
            onClick={() => handleStateSwitch('instructions')}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-card border border-outline hover:border-primary text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              info
            </span>
            <span>Instructions</span>
          </button>

          {/* Mobile Navigator Toggle */}
          <button
            type="button"
            aria-controls="question-navigator"
            aria-expanded={mobileNavOpen}
            onClick={() => setMobileNavOpen(true)}
            className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              apps
            </span>
            <span>Navigator</span>
          </button>

          {/* Exit Assessment */}
          <button
            type="button"
            onClick={() => onOpenCourseWorkspace(quiz.courseId)}
            className="px-3 py-1.5 rounded-md bg-surface-card border border-outline hover:border-error text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
          >
            Exit
          </button>
        </div>
      </header>

      {/* Main Body */}
      <div className="flex-1 flex flex-col lg:flex-row relative">
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-5xl mx-auto w-full">
          <div aria-live="polite" className="sr-only">
            {announcerMsg}
          </div>

          {/* Quiz & State Toolbar */}
          <div className="rounded-md bg-surface border border-outline-subtle px-3 py-2 flex flex-col xl:flex-row xl:items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Assessment states">
              <span className="font-label text-xs font-medium text-on-surface-muted mr-0.5 whitespace-nowrap">
                Assessment State:
              </span>
              {STATE_OPTIONS.map((opt) => {
                const active = viewState === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleStateSwitch(opt.id)}
                    className={`px-2 py-1 rounded-md font-label text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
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

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="quiz-switcher" className="sr-only">
                Select assessment
              </label>
              <select
                id="quiz-switcher"
                value={quiz.id}
                onChange={(e) => onSelectQuizId(e.target.value)}
                className="px-2.5 py-1 rounded-md bg-surface-card border border-outline text-on-surface font-label text-xs font-medium focus:border-primary focus:outline-none cursor-pointer max-w-[205px] truncate"
              >
                {ASSESSMENT_QUIZ_LIST.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Network Error Banner */}
          {viewState === 'network-error' && (
            <div
              role="alert"
              className="rounded-lg bg-surface-card border border-error p-5 flex flex-wrap items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-[24px] text-error shrink-0" aria-hidden="true">
                  wifi_off
                </span>
                <div>
                  <p className="font-label text-label-lg text-on-surface">Connection interrupted</p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Your last answer could not be synced. Do not close this tab while reconnecting.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleStateSwitch('in-progress')}
                className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md cursor-pointer whitespace-nowrap"
              >
                Retry Sync
              </button>
            </div>
          )}

          {/* Unavailable State */}
          {viewState === 'unavailable' && (
            <section className="rounded-lg bg-surface-card border border-outline p-10 text-center flex flex-col items-center gap-4">
              <span className="material-symbols-outlined text-[40px] text-highlight" aria-hidden="true">
                lock_clock
              </span>
              <h2 className="font-headline text-headline-md text-on-surface">Assessment Unavailable</h2>
              <p className="font-body text-body-md text-on-surface-muted max-w-md text-pretty">
                This assessment window has closed or your maximum number of attempts has been reached.
              </p>
              <button
                type="button"
                onClick={() => onOpenCourseWorkspace(quiz.courseId)}
                className="px-5 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-lg cursor-pointer whitespace-nowrap"
              >
                Return to Course
              </button>
            </section>
          )}

          {/* Instructions State */}
          {viewState === 'instructions' && (
            <section
              aria-labelledby="instructions-heading"
              className="rounded-lg bg-surface-card border border-outline p-6 sm:p-8 flex flex-col gap-6"
            >
              <div className="flex flex-col gap-2">
                <span className="font-label text-label-md text-highlight">Assessment Instructions</span>
                <h2 id="instructions-heading" className="font-headline text-headline-md text-on-surface">
                  {quiz.title}
                </h2>
                <p className="font-body text-body-md text-on-surface-muted">
                  Review the configured assessment rules before continuing your attempt.
                </p>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-4 rounded-md bg-surface-elevated border border-outline-subtle">
                  <p className="font-label text-label-md text-on-surface-muted">Questions</p>
                  <p className="font-headline text-headline-sm text-on-surface tabular-nums">
                    {stats.totalQuestions}
                  </p>
                </div>
                <div className="p-4 rounded-md bg-surface-elevated border border-outline-subtle">
                  <p className="font-label text-label-md text-on-surface-muted">Total Marks</p>
                  <p className="font-headline text-headline-sm text-on-surface tabular-nums">
                    {stats.totalMarks}
                  </p>
                </div>
                <div className="p-4 rounded-md bg-surface-elevated border border-outline-subtle">
                  <p className="font-label text-label-md text-on-surface-muted">Time Limit</p>
                  <p className="font-headline text-headline-sm text-secondary tabular-nums">
                    {quiz.timeLimitMinutes} mins
                  </p>
                </div>
                <div className="p-4 rounded-md bg-surface-elevated border border-outline-subtle">
                  <p className="font-label text-label-md text-on-surface-muted">Attempt</p>
                  <p className="font-headline text-headline-sm text-on-surface tabular-nums">
                    {quiz.attemptLabel}
                  </p>
                </div>
              </div>

              <ul className="flex flex-col gap-2.5 font-body text-body-sm text-on-surface-muted">
                {quiz.rules.map((rule) => (
                  <li key={rule} className="flex items-start gap-2">
                    <span
                      className="material-symbols-outlined text-[18px] text-secondary shrink-0 mt-0.5"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <span>{rule}</span>
                  </li>
                ))}
              </ul>

              <div className="flex justify-end pt-2 border-t border-outline-subtle">
                <button
                  type="button"
                  onClick={() => handleStateSwitch('in-progress')}
                  className="px-5 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-lg cursor-pointer whitespace-nowrap transition-colors"
                >
                  Resume Assessment
                </button>
              </div>
            </section>
          )}

          {/* Active Assessment Question View */}
          {(viewState === 'in-progress' || viewState === 'network-error') && (
            <section className="flex flex-col gap-5">
              {/* Question Format Jump Bar */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-label text-label-md text-on-surface-muted whitespace-nowrap">
                  Question Format:
                </span>
                {FORMAT_QUICK_FILTERS.map((item) => {
                  const isActiveFormat = activeQuestion.format === item.format;
                  const targetQ = quiz.questions.find((q) => q.format === item.format);
                  return (
                    <button
                      key={item.format}
                      type="button"
                      disabled={!targetQ}
                      aria-pressed={isActiveFormat}
                      title={
                        targetQ
                          ? `Jump to ${item.label} (Question ${String(targetQ.number).padStart(2, '0')})`
                          : undefined
                      }
                      onClick={() => handleJumpToFormat(item.format)}
                      className={`px-3 py-1 rounded-md font-label text-label-md cursor-pointer whitespace-nowrap transition-colors ${
                        isActiveFormat
                          ? 'bg-secondary-container text-on-secondary-container border border-secondary/40'
                          : 'bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <QuestionCard
                question={activeQuestion}
                totalQuestions={quiz.questions.length}
                answer={answers[activeQuestion.id]}
                isFlagged={flaggedIds.includes(activeQuestion.id)}
                onChangeAnswer={handleChangeAnswer}
                onClearAnswer={handleClearAnswer}
                onToggleFlag={handleToggleFlag}
                onPrevious={() => handleJumpToQuestion(activeQuestion.number - 1)}
                onNext={() => {
                  if (activeQuestion.number >= quiz.questions.length) {
                    handleStateSwitch('review');
                  } else {
                    handleJumpToQuestion(activeQuestion.number + 1);
                  }
                }}
              />
            </section>
          )}

          {/* Review Before Submission View */}
          {viewState === 'review' && (
            <AssessmentReviewView
              quiz={quiz}
              stats={stats}
              answers={answers}
              flaggedIds={flaggedIds}
              isSubmitting={isSubmitting}
              onJumpToQuestion={handleJumpToQuestion}
              onReturnToAssessment={() => handleStateSwitch('in-progress')}
              onSubmitAssessment={() => void handleFinalSubmit()}
            />
          )}

          {/* Submission Confirmation View */}
          {viewState === 'submitted' && (
            <AssessmentSubmittedView
              quiz={quiz}
              submittedAtLabel={submittedAtLabel}
              grading={gradingSummary}
              onRetake={handleRetake}
              onReturnToCourse={() => onOpenCourseWorkspace(quiz.courseId)}
              onBackToDashboard={() => onNavigate('/dashboard')}
            />
          )}
        </main>

        {/* Right-Side Question Navigator Panel */}
        <QuestionNavigator
          quiz={quiz}
          currentQuestionNumber={activeQuestion.number}
          answers={answers}
          flaggedIds={flaggedIds}
          mobileOpen={mobileNavOpen}
          onSelectQuestion={handleJumpToQuestion}
          onOpenReview={() => handleStateSwitch('review')}
          onCloseMobile={() => setMobileNavOpen(false)}
        />
      </div>
    </div>
  );
};
