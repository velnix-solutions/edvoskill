import React from 'react';
import { AssessmentAnswerValue, AssessmentQuestion, AssessmentQuestionFormat } from '../../types/edvoskill';

interface QuestionCardProps {
  question: AssessmentQuestion;
  totalQuestions: number;
  answer: AssessmentAnswerValue | undefined;
  isFlagged: boolean;
  onChangeAnswer: (questionId: string, value: AssessmentAnswerValue) => void;
  onClearAnswer: (questionId: string) => void;
  onToggleFlag: (questionId: string) => void;
  onPrevious: () => void;
  onNext: () => void;
}

const FORMAT_LABELS: Record<AssessmentQuestionFormat, string> = {
  mcq: 'Multiple Choice',
  multi: 'Multiple Select',
  tf: 'True / False',
  short: 'Short Answer',
  fill: 'Fill in the Blanks',
};

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  totalQuestions,
  answer,
  isFlagged,
  onChangeAnswer,
  onClearAnswer,
  onToggleFlag,
  onPrevious,
  onNext,
}) => {
  const paddedNumber = String(question.number).padStart(2, '0');
  const isFirst = question.number <= 1;
  const isLast = question.number >= totalQuestions;

  const selectedMcq = answer?.kind === 'mcq' ? answer.selectedOption : '';
  const selectedMulti = answer?.kind === 'multi' ? answer.selectedOptions : [];
  const selectedTf = answer?.kind === 'tf' ? answer.value : null;
  const shortText = answer?.kind === 'short' ? answer.text : '';
  const fillBlank1 = answer?.kind === 'fill' ? answer.blank1 : '';
  const fillBlank2 = answer?.kind === 'fill' ? answer.blank2 : '';

  const maxChars = question.maxChars || 300;

  const handleToggleMulti = (option: string) => {
    const exists = selectedMulti.includes(option);
    const next = exists ? selectedMulti.filter((item) => item !== option) : [...selectedMulti, option];
    onChangeAnswer(question.id, { kind: 'multi', selectedOptions: next });
  };

  return (
    <article
      aria-labelledby="question-stem"
      className="rounded-lg bg-surface-card border border-outline p-5 sm:p-8 flex flex-col gap-6"
    >
      {/* Question Header Metadata */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-outline-subtle">
        <div className="flex flex-wrap items-center gap-2.5 font-label text-label-md">
          <span className="text-highlight tabular-nums">Question {paddedNumber}</span>
          <span className="text-outline" aria-hidden="true">
            ·
          </span>
          <span className="text-on-surface-muted">{FORMAT_LABELS[question.format]}</span>
          <span className="text-outline" aria-hidden="true">
            ·
          </span>
          <span className="text-secondary tabular-nums">{question.marks} Marks</span>
        </div>

        {isFlagged && (
          <span className="inline-flex items-center gap-1.5 font-label text-label-md text-warning">
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              flag
            </span>
            <span>Marked for Review</span>
          </span>
        )}
      </div>

      {/* Format 1: Multiple Choice */}
      {question.format === 'mcq' && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 id="question-stem" className="font-headline text-headline-sm text-on-surface text-pretty">
              {question.prompt}
            </h2>
            {question.instruction && (
              <p className="font-body text-body-sm text-on-surface-muted">{question.instruction}</p>
            )}
          </div>

          <fieldset className="flex flex-col gap-3">
            <legend className="sr-only">Answer choices for Question {paddedNumber}</legend>
            {(question.options || []).map((opt) => {
              const checked = selectedMcq === opt.key;
              return (
                <label
                  key={opt.key}
                  className={`p-4 rounded-md border flex items-center gap-3.5 cursor-pointer transition-colors ${
                    checked
                      ? 'bg-primary-container/50 border-primary'
                      : 'bg-surface-elevated border-outline hover:border-primary/60'
                  }`}
                >
                  <input
                    type="radio"
                    name={`question-${question.id}`}
                    value={opt.key}
                    checked={checked}
                    onChange={() =>
                      onChangeAnswer(question.id, { kind: 'mcq', selectedOption: opt.key })
                    }
                    className="w-4 h-4 accent-primary text-primary bg-surface-elevated border-outline focus:ring-primary shrink-0"
                  />
                  <span className="font-label text-label-lg text-on-surface">{opt.label}</span>
                </label>
              );
            })}
          </fieldset>
        </div>
      )}

      {/* Format 2: Multiple Select */}
      {question.format === 'multi' && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 id="question-stem" className="font-headline text-headline-sm text-on-surface text-pretty">
              {question.prompt}
            </h2>
            {question.instruction && (
              <p className="font-body text-body-sm text-on-surface-muted">{question.instruction}</p>
            )}
          </div>

          <fieldset className="flex flex-col gap-3">
            <legend className="sr-only">Multiple select options for Question {paddedNumber}</legend>
            {(question.multiOptions || []).map((opt) => {
              const checked = selectedMulti.includes(opt);
              return (
                <label
                  key={opt}
                  className={`p-4 rounded-md border flex items-center gap-3.5 cursor-pointer transition-colors ${
                    checked
                      ? 'bg-primary-container/50 border-primary'
                      : 'bg-surface-elevated border-outline hover:border-primary/60'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => handleToggleMulti(opt)}
                    className="w-4 h-4 accent-primary rounded-sm text-primary bg-surface-card border-outline focus:ring-primary shrink-0"
                  />
                  <span className="font-label text-label-lg text-on-surface">{opt}</span>
                </label>
              );
            })}
          </fieldset>
        </div>
      )}

      {/* Format 3: True / False */}
      {question.format === 'tf' && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-1.5">
            <h2 id="question-stem" className="font-headline text-headline-sm text-on-surface text-pretty">
              {question.prompt}
            </h2>
            {question.instruction && (
              <p className="font-body text-body-sm text-on-surface-muted">{question.instruction}</p>
            )}
          </div>

          <fieldset className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <legend className="sr-only">True or False selection for Question {paddedNumber}</legend>
            {[
              { label: 'True', val: true },
              { label: 'False', val: false },
            ].map((choice) => {
              const checked = selectedTf === choice.val;
              return (
                <label
                  key={choice.label}
                  className={`p-5 rounded-md border flex items-center gap-3 cursor-pointer transition-colors ${
                    checked
                      ? 'bg-primary-container/50 border-primary'
                      : 'bg-surface-elevated border-outline hover:border-primary/60'
                  }`}
                >
                  <input
                    type="radio"
                    name={`tf-${question.id}`}
                    value={String(choice.val)}
                    checked={checked}
                    onChange={() => onChangeAnswer(question.id, { kind: 'tf', value: choice.val })}
                    className="w-4 h-4 accent-primary text-primary bg-surface-elevated border-outline focus:ring-primary"
                  />
                  <span className="font-label text-label-lg text-on-surface">{choice.label}</span>
                </label>
              );
            })}
          </fieldset>
        </div>
      )}

      {/* Format 4: Short Answer */}
      {question.format === 'short' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <h2 id="question-stem" className="font-headline text-headline-sm text-on-surface text-pretty">
              {question.prompt}
            </h2>
            {question.instruction && (
              <p className="font-body text-body-sm text-on-surface-muted">{question.instruction}</p>
            )}
          </div>
          <div>
            <label htmlFor={`short-answer-${question.id}`} className="sr-only">
              Short answer response for Question {paddedNumber}
            </label>
            <textarea
              id={`short-answer-${question.id}`}
              rows={4}
              maxLength={maxChars}
              value={shortText}
              onChange={(e) =>
                onChangeAnswer(question.id, { kind: 'short', text: e.target.value })
              }
              placeholder={question.placeholder || 'Type your concise explanation here...'}
              className="w-full rounded-md bg-surface-elevated border border-outline p-3.5 text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
            />
            <p className="font-label text-label-md text-on-surface-muted mt-1.5 text-right tabular-nums">
              {shortText.length} / {maxChars} characters
            </p>
          </div>
        </div>
      )}

      {/* Format 5: Fill in the Blanks */}
      {question.format === 'fill' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <h2 id="question-stem" className="font-headline text-headline-sm text-on-surface text-pretty">
              {question.prompt}
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              Complete both blanks with the exact technical terms.
            </p>
          </div>
          <div className="p-5 rounded-md bg-surface-elevated border border-outline-subtle font-body text-body-md text-on-surface leading-relaxed">
            <span>{question.fillBefore}</span>
            <label htmlFor={`blank-1-${question.id}`} className="sr-only">
              First blank for Question {paddedNumber}
            </label>
            <input
              id={`blank-1-${question.id}`}
              type="text"
              value={fillBlank1}
              onChange={(e) =>
                onChangeAnswer(question.id, {
                  kind: 'fill',
                  blank1: e.target.value,
                  blank2: fillBlank2,
                })
              }
              placeholder={question.blank1Placeholder || 'first term'}
              className="mx-1.5 my-1 px-2.5 py-1 w-40 rounded-md bg-surface-card border border-outline text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary font-label text-label-md"
            />
            <span>{question.fillMiddle}</span>
            <label htmlFor={`blank-2-${question.id}`} className="sr-only">
              Second blank for Question {paddedNumber}
            </label>
            <input
              id={`blank-2-${question.id}`}
              type="text"
              value={fillBlank2}
              onChange={(e) =>
                onChangeAnswer(question.id, {
                  kind: 'fill',
                  blank1: fillBlank1,
                  blank2: e.target.value,
                })
              }
              placeholder={question.blank2Placeholder || 'second term'}
              className="mx-1.5 my-1 px-2.5 py-1 w-40 rounded-md bg-surface-card border border-outline text-on-surface focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary font-label text-label-md"
            />
            <span>{question.fillAfter}</span>
          </div>
        </div>
      )}

      {/* Question Controls Footer */}
      <div className="pt-4 border-t border-outline-subtle flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isFirst}
            onClick={onPrevious}
            className="px-3.5 py-2 rounded-md bg-surface-elevated border border-outline hover:border-primary disabled:opacity-45 disabled:cursor-not-allowed text-on-surface font-label text-label-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              arrow_back
            </span>
            <span>Previous</span>
          </button>

          <button
            type="button"
            aria-pressed={isFlagged}
            onClick={() => onToggleFlag(question.id)}
            className={`px-3.5 py-2 rounded-md border font-label text-label-md inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors ${
              isFlagged
                ? 'bg-warning/15 border-warning text-warning'
                : 'bg-surface-elevated border-outline hover:border-warning text-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              flag
            </span>
            <span>{isFlagged ? 'Flagged for Review' : 'Mark for Review'}</span>
          </button>

          <button
            type="button"
            onClick={() => onClearAnswer(question.id)}
            className="px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
          >
            Clear Answer
          </button>
        </div>

        <button
          type="button"
          onClick={onNext}
          className="px-5 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-lg inline-flex items-center gap-1.5 cursor-pointer transition-colors whitespace-nowrap"
        >
          <span>{isLast ? 'Review & Submit' : 'Next Question'}</span>
          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </div>
    </article>
  );
};
