import React from 'react';
import { isQuestionAnswered } from '../../data/assessmentData';
import { AssessmentAnswerValue, AssessmentQuiz } from '../../types/edvoskill';

interface QuestionNavigatorProps {
  quiz: AssessmentQuiz;
  currentQuestionNumber: number;
  answers: Record<string, AssessmentAnswerValue>;
  flaggedIds: string[];
  mobileOpen: boolean;
  onSelectQuestion: (questionNumber: number) => void;
  onOpenReview: () => void;
  onCloseMobile: () => void;
}

export const QuestionNavigator: React.FC<QuestionNavigatorProps> = ({
  quiz,
  currentQuestionNumber,
  answers,
  flaggedIds,
  mobileOpen,
  onSelectQuestion,
  onOpenReview,
  onCloseMobile,
}) => {
  const totalMarks = quiz.questions.reduce((sum, q) => sum + q.marks, 0);

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        id="question-navigator"
        aria-label="Question navigator"
        className={`fixed inset-y-0 right-0 z-50 lg:static w-80 lg:min-h-[calc(100vh-65px)] bg-surface border-l border-outline flex flex-col justify-between p-5 shrink-0 transition-transform duration-200 ${
          mobileOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-subtle">
            <div>
              <h2 className="font-headline text-headline-sm text-on-surface">Question Navigator</h2>
              <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                {quiz.questions.length} Questions · {totalMarks} Marks
              </p>
            </div>
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigator"
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          {/* Numbered Question Grid */}
          <div className="grid grid-cols-5 gap-2" id="nav-grid">
            {quiz.questions.map((q) => {
              const isCurrent = q.number === currentQuestionNumber;
              const isFlagged = flaggedIds.includes(q.id);
              const isAnswered = isQuestionAnswered(q, answers[q.id]);
              const pad = String(q.number).padStart(2, '0');

              let stateClasses =
                'bg-surface-elevated border border-outline text-on-surface-muted hover:border-primary hover:text-on-surface';
              let statusText = 'Unanswered';

              if (isCurrent) {
                stateClasses = 'bg-primary text-on-primary ring-2 ring-highlight border border-primary';
                statusText = isAnswered ? 'Current, Answered' : 'Current';
              } else if (isFlagged) {
                stateClasses = 'bg-surface-elevated border border-warning text-warning hover:bg-warning/10';
                statusText = 'Flagged for review';
              } else if (isAnswered) {
                stateClasses =
                  'bg-secondary-container border border-secondary text-on-secondary-container hover:brightness-110';
                statusText = 'Answered';
              }

              return (
                <button
                  key={q.id}
                  type="button"
                  aria-current={isCurrent ? 'step' : undefined}
                  aria-label={`Question ${pad}, ${statusText}`}
                  onClick={() => {
                    onSelectQuestion(q.number);
                    onCloseMobile();
                  }}
                  className={`h-10 rounded-md font-label text-label-md tabular-nums cursor-pointer transition-colors ${stateClasses}`}
                >
                  {pad}
                  {isFlagged ? '*' : ''}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="p-4 rounded-md bg-surface-card border border-outline-subtle flex flex-col gap-2.5">
            <p className="font-label text-label-md text-on-surface">Legend</p>
            <div className="grid grid-cols-2 gap-2 font-body text-body-sm text-on-surface-muted">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-sm bg-primary ring-1 ring-highlight shrink-0" aria-hidden="true" />
                <span>Current</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-sm bg-secondary-container border border-secondary shrink-0"
                  aria-hidden="true"
                />
                <span>Answered</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-sm bg-surface-elevated border border-warning shrink-0"
                  aria-hidden="true"
                />
                <span>Flagged (*)</span>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="w-3 h-3 rounded-sm bg-surface-elevated border border-outline shrink-0"
                  aria-hidden="true"
                />
                <span>Unanswered</span>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            onOpenReview();
            onCloseMobile();
          }}
          className="mt-6 w-full px-4 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-lg cursor-pointer transition-colors whitespace-nowrap"
        >
          Review &amp; Submit
        </button>
      </aside>
    </>
  );
};
