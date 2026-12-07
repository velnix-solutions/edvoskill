import React from 'react';
import { isQuestionAnswered } from '../../data/assessmentData';
import { AssessmentAnswerValue, AssessmentQuiz, AssessmentStats } from '../../types/edvoskill';

interface AssessmentReviewViewProps {
  quiz: AssessmentQuiz;
  stats: AssessmentStats;
  answers: Record<string, AssessmentAnswerValue>;
  flaggedIds: string[];
  isSubmitting: boolean;
  onJumpToQuestion: (questionNumber: number) => void;
  onReturnToAssessment: () => void;
  onSubmitAssessment: () => void;
}

export const AssessmentReviewView: React.FC<AssessmentReviewViewProps> = ({
  quiz,
  stats,
  answers,
  flaggedIds,
  isSubmitting,
  onJumpToQuestion,
  onReturnToAssessment,
  onSubmitAssessment,
}) => {
  const attentionQuestions = quiz.questions.filter((q) => {
    const answered = isQuestionAnswered(q, answers[q.id]);
    const flagged = flaggedIds.includes(q.id);
    return !answered || flagged;
  });

  return (
    <section
      aria-labelledby="review-heading"
      className="rounded-lg bg-surface-card border border-outline p-6 sm:p-8 flex flex-col gap-6"
    >
      <div className="flex flex-col gap-1">
        <h2 id="review-heading" className="font-headline text-headline-md text-on-surface">
          Review Your Assessment
        </h2>
        <p className="font-body text-body-sm text-on-surface-muted">
          Verify your responses before final submission.
        </p>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="p-4 rounded-md bg-surface-elevated border border-outline-subtle">
          <p className="font-label text-label-md text-on-surface-muted">Total Questions</p>
          <p className="font-headline text-headline-sm text-on-surface tabular-nums">
            {stats.totalQuestions}
          </p>
        </div>
        <div className="p-4 rounded-md bg-surface-elevated border border-outline-subtle">
          <p className="font-label text-label-md text-secondary">Answered</p>
          <p className="font-headline text-headline-sm text-secondary tabular-nums">
            {stats.answeredCount}
          </p>
        </div>
        <div className="p-4 rounded-md bg-surface-elevated border border-outline-subtle">
          <p className="font-label text-label-md text-on-surface-muted">Unanswered</p>
          <p className="font-headline text-headline-sm text-on-surface tabular-nums">
            {stats.unansweredCount}
          </p>
        </div>
        <div className="p-4 rounded-md bg-surface-elevated border border-warning/50">
          <p className="font-label text-label-md text-warning">Flagged</p>
          <p className="font-headline text-headline-sm text-warning tabular-nums">
            {stats.flaggedCount}
          </p>
        </div>
      </div>

      {/* Unanswered / Ready Notice */}
      {stats.unansweredCount > 0 ? (
        <div className="rounded-md bg-surface-elevated border border-warning/60 p-4 flex items-start gap-3">
          <span className="material-symbols-outlined text-[20px] text-warning shrink-0 mt-0.5" aria-hidden="true">
            warning
          </span>
          <div>
            <p className="font-label text-label-lg text-on-surface">
              You have {stats.unansweredCount} unanswered{' '}
              {stats.unansweredCount === 1 ? 'question' : 'questions'}
            </p>
            <p className="font-body text-body-sm text-on-surface-muted">
              Submitting now will record unanswered items as blank. You can return to complete them before submitting.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-md bg-surface-elevated border border-secondary/50 p-4 flex items-start gap-3">
          <span className="material-symbols-outlined text-[20px] text-secondary shrink-0 mt-0.5" aria-hidden="true">
            check_circle
          </span>
          <div>
            <p className="font-label text-label-lg text-on-surface">All questions answered</p>
            <p className="font-body text-body-sm text-on-surface-muted">
              Every question has a recorded response. Review flagged items below or submit your attempt.
            </p>
          </div>
        </div>
      )}

      {/* Quick Jump Items Needing Attention */}
      {attentionQuestions.length > 0 && (
        <div className="flex flex-col gap-3">
          <h3 className="font-label text-label-lg text-on-surface">Items Flagged or Unanswered</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {attentionQuestions.map((q) => {
              const flagged = flaggedIds.includes(q.id);
              const answered = isQuestionAnswered(q, answers[q.id]);
              const pad = String(q.number).padStart(2, '0');
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onJumpToQuestion(q.number)}
                  className="text-left p-3 rounded-md bg-surface-elevated border border-outline hover:border-primary flex items-center justify-between gap-3 cursor-pointer transition-colors"
                >
                  <div className="min-w-0">
                    <p className="font-label text-label-md text-on-surface truncate">
                      Question {pad} · {q.prompt}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      {flagged && !answered
                        ? 'Flagged · Unanswered'
                        : flagged
                        ? 'Flagged for Review'
                        : 'Unanswered'}
                    </p>
                  </div>
                  <span className="font-label text-label-md text-highlight shrink-0 whitespace-nowrap">
                    Open
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline-subtle">
        <button
          type="button"
          onClick={onReturnToAssessment}
          className="px-4 py-2.5 rounded-md bg-surface-elevated border border-outline hover:border-primary text-on-surface font-label text-label-lg cursor-pointer whitespace-nowrap"
        >
          Return to Assessment
        </button>
        <button
          type="button"
          disabled={isSubmitting}
          onClick={onSubmitAssessment}
          className="px-5 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight disabled:opacity-60 font-label text-label-lg cursor-pointer whitespace-nowrap transition-colors"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Assessment'}
        </button>
      </div>
    </section>
  );
};
