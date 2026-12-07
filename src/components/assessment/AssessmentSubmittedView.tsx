import React, { useState } from 'react';
import { AssessmentGradingSummary, AssessmentQuiz } from '../../types/edvoskill';

interface AssessmentSubmittedViewProps {
  quiz: AssessmentQuiz;
  submittedAtLabel: string;
  grading: AssessmentGradingSummary;
  onRetake: () => void;
  onReturnToCourse: () => void;
  onBackToDashboard: () => void;
}

export const AssessmentSubmittedView: React.FC<AssessmentSubmittedViewProps> = ({
  quiz,
  submittedAtLabel,
  grading,
  onRetake,
  onReturnToCourse,
  onBackToDashboard,
}) => {
  const [showBreakdown, setShowBreakdown] = useState(true);

  return (
    <section
      aria-labelledby="submitted-heading"
      className="rounded-lg bg-surface-card border border-success/60 p-6 sm:p-8 flex flex-col gap-6"
    >
      <div className="text-center flex flex-col items-center gap-4">
        <div className="w-14 h-14 rounded-full bg-success text-on-success flex items-center justify-center">
          <span className="material-symbols-outlined text-[30px]" aria-hidden="true">
            check_circle
          </span>
        </div>
        <div className="flex flex-col gap-1.5 max-w-lg">
          <h2 id="submitted-heading" className="font-headline text-headline-md text-on-surface">
            Assessment Submitted Successfully
          </h2>
          <p className="font-body text-body-sm text-on-surface-muted text-pretty">
            Your responses for {quiz.title} have been recorded and evaluated.
          </p>
        </div>

        {/* Submission Metadata Grid */}
        <div className="w-full max-w-2xl rounded-md bg-surface-elevated border border-outline-subtle p-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-left">
          <div>
            <p className="font-label text-label-md text-on-surface-muted">Assessment</p>
            <p className="font-label text-label-lg text-on-surface truncate">
              {quiz.title.split('—').pop()?.trim() || quiz.title}
            </p>
          </div>
          <div>
            <p className="font-label text-label-md text-on-surface-muted">Status</p>
            <p className="font-label text-label-lg text-secondary">Submitted</p>
          </div>
          <div>
            <p className="font-label text-label-md text-on-surface-muted">Submitted At</p>
            <p className="font-body text-body-sm text-on-surface tabular-nums whitespace-nowrap">
              {submittedAtLabel}
            </p>
          </div>
          <div>
            <p className="font-label text-label-md text-on-surface-muted">Auto-Graded Score</p>
            <p className="font-label text-label-lg text-highlight tabular-nums whitespace-nowrap">
              {grading.earnedMarks}/{grading.totalMarks} ({grading.accuracyPercent}%)
            </p>
          </div>
        </div>
      </div>

      {/* Diagnostic Answer Review */}
      <div className="pt-4 border-t border-outline-subtle flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-title text-title-md text-on-surface">Question-by-Question Feedback</h3>
          <button
            type="button"
            onClick={() => setShowBreakdown((prev) => !prev)}
            className="font-label text-label-md text-highlight hover:text-secondary cursor-pointer"
          >
            {showBreakdown ? 'Hide Feedback' : 'Show Feedback'}
          </button>
        </div>

        {showBreakdown && (
          <div className="flex flex-col gap-2.5">
            {grading.results.map((item) => {
              const pad = String(item.number).padStart(2, '0');
              const statusLabel =
                item.status === 'correct'
                  ? 'Correct'
                  : item.status === 'incorrect'
                  ? 'Needs Review'
                  : item.status === 'pending-review'
                  ? 'Instructor Review'
                  : 'Unanswered';
              const statusTone =
                item.status === 'correct'
                  ? 'text-secondary'
                  : item.status === 'incorrect'
                  ? 'text-error'
                  : item.status === 'pending-review'
                  ? 'text-warning'
                  : 'text-on-surface-muted';

              return (
                <div
                  key={item.questionId}
                  className="p-4 rounded-md bg-surface-elevated border border-outline-subtle flex flex-col gap-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-label text-label-lg text-on-surface tabular-nums">
                      Q{pad} · {item.earnedMarks}/{item.marks} marks
                    </span>
                    <span className={`font-label text-label-md ${statusTone}`}>{statusLabel}</span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface">{item.prompt}</p>
                  <p className="font-body text-body-sm text-on-surface-muted">{item.explanation}</p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2 border-t border-outline-subtle">
        <button
          type="button"
          onClick={onRetake}
          className="px-4 py-2.5 rounded-md bg-surface-elevated border border-outline hover:border-primary text-on-surface font-label text-label-lg cursor-pointer whitespace-nowrap"
        >
          Retake Assessment
        </button>
        <button
          type="button"
          onClick={onBackToDashboard}
          className="px-4 py-2.5 rounded-md bg-surface-elevated border border-outline hover:border-primary text-on-surface font-label text-label-lg cursor-pointer whitespace-nowrap"
        >
          Back to Dashboard
        </button>
        <button
          type="button"
          onClick={onReturnToCourse}
          className="px-5 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-lg cursor-pointer whitespace-nowrap transition-colors"
        >
          Return to Course
        </button>
      </div>
    </section>
  );
};
