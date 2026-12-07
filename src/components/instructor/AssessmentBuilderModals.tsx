import React, { useEffect, useState } from 'react';
import {
  QUESTION_BANK_ITEMS,
  getQuestionTypeLabel,
  validateAssessmentDraft,
} from '../../data/assessmentBuilderData';
import {
  AssessmentBuilderDraft,
  AssessmentQuestionBankItem,
} from '../../types/edvoskill';

interface QuestionBankModalProps {
  open: boolean;
  existingPrompts: string[];
  onClose: () => void;
  onImportQuestion: (item: AssessmentQuestionBankItem) => void;
}

export const QuestionBankModal: React.FC<QuestionBankModalProps> = ({
  open,
  existingPrompts,
  onClose,
  onImportQuestion,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [recentlyAddedIds, setRecentlyAddedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      setSearchTerm('');
      setRecentlyAddedIds([]);
    }
  }, [open]);

  if (!open) return null;

  const query = searchTerm.trim().toLowerCase();
  const filteredItems = QUESTION_BANK_ITEMS.filter(
    (item) =>
      !query ||
      item.title.toLowerCase().includes(query) ||
      item.topic.toLowerCase().includes(query) ||
      item.typeLabel.toLowerCase().includes(query)
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="qbank-title"
      className="fixed inset-0 z-50 bg-background/85 flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-xl bg-surface border border-outline shadow-2xl overflow-hidden my-auto flex flex-col">
        <div className="px-6 py-4 bg-surface-card border-b border-outline flex items-center justify-between gap-3">
          <div>
            <h2 id="qbank-title" className="font-headline text-headline-sm text-on-surface">
              Question Bank
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
              Import vetted assessment questions directly into your active quiz.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close question bank"
            className="text-on-surface-muted hover:text-on-surface p-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4 max-h-[75vh] overflow-y-auto">
          <div className="relative">
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter by topic, keyword, or question type..."
              aria-label="Search question bank"
              className="w-full pl-9 pr-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted font-body text-body-sm"
            />
          </div>

          {filteredItems.length === 0 ? (
            <div className="rounded-lg bg-surface-card border border-outline p-6 text-center">
              <p className="font-body text-body-sm text-on-surface-muted">
                No question bank entries match your filter.
              </p>
            </div>
          ) : (
            filteredItems.map((item) => {
              const alreadyImported =
                recentlyAddedIds.includes(item.id) ||
                existingPrompts.some((p) => p.trim() === item.title.trim());

              return (
                <div
                  key={item.id}
                  className="rounded-lg bg-surface-card border border-outline p-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="font-label text-label-lg text-on-surface">{item.title}</p>
                    <p className="font-body text-body-sm text-on-surface-muted mt-0.5 tabular-nums">
                      {item.typeLabel} • {item.topic} • {item.marks} Marks
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onImportQuestion(item);
                      setRecentlyAddedIds((prev) =>
                        prev.includes(item.id) ? prev : [...prev, item.id]
                      );
                    }}
                    className={`px-3.5 py-2 rounded-md font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer ${
                      alreadyImported
                        ? 'bg-success/15 border border-success/40 text-success hover:bg-success/20'
                        : 'bg-primary text-on-primary hover:opacity-90'
                    }`}
                  >
                    {alreadyImported ? 'Add Again' : 'Add'}
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

interface AssessmentPreviewModalProps {
  open: boolean;
  draft: AssessmentBuilderDraft;
  initialQuestionIndex?: number;
  onClose: () => void;
}

export const AssessmentPreviewModal: React.FC<AssessmentPreviewModalProps> = ({
  open,
  draft,
  initialQuestionIndex = 0,
  onClose,
}) => {
  const [questionIndex, setQuestionIndex] = useState(initialQuestionIndex);
  const [selectedChoiceMap, setSelectedChoiceMap] = useState<Record<string, string[]>>({});
  const [textPreviewMap, setTextPreviewMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (open) {
      const safeIndex =
        draft.questions.length > 0
          ? Math.max(0, Math.min(initialQuestionIndex, draft.questions.length - 1))
          : 0;
      setQuestionIndex(safeIndex);
      setSelectedChoiceMap({});
      setTextPreviewMap({});
    }
  }, [open, initialQuestionIndex, draft.questions.length]);

  if (!open) return null;

  const currentQuestion = draft.questions[questionIndex];
  const selectedIds = currentQuestion ? selectedChoiceMap[currentQuestion.id] || [] : [];

  const toggleOption = (optionId: string, multi: boolean) => {
    if (!currentQuestion) return;
    setSelectedChoiceMap((prev) => {
      const current = prev[currentQuestion.id] || [];
      if (!multi) {
        return { ...prev, [currentQuestion.id]: [optionId] };
      }
      const exists = current.includes(optionId);
      return {
        ...prev,
        [currentQuestion.id]: exists
          ? current.filter((id) => id !== optionId)
          : [...current, optionId],
      };
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sp-title"
      className="fixed inset-0 z-50 bg-background/85 flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-xl bg-surface border border-outline shadow-2xl overflow-hidden my-auto flex flex-col">
        <div className="px-6 py-4 bg-surface-card border-b border-outline flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="font-label text-label-sm text-secondary uppercase">
              Student Preview (Non-Submitting)
            </span>
            <h2 id="sp-title" className="font-headline text-headline-sm text-on-surface truncate">
              {draft.title || 'Untitled Assessment'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close student preview"
            className="text-on-surface-muted hover:text-on-surface p-1 shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4">
          {!currentQuestion ? (
            <div className="rounded-lg bg-surface-card border border-outline p-6 text-center flex flex-col gap-2">
              <p className="font-label text-label-lg text-on-surface">No Questions Configured</p>
              <p className="font-body text-body-sm text-on-surface-muted">
                Add at least one question in the Question Navigator to preview the student view.
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-label text-label-md text-on-surface-muted tabular-nums">
                  Question {questionIndex + 1} of {draft.questions.length} • {currentQuestion.marks}{' '}
                  Marks • {draft.durationMinutes}:00 Time Limit
                </p>
                <span className="px-2.5 py-0.5 rounded-full bg-surface-card border border-outline font-label text-label-sm text-highlight">
                  {getQuestionTypeLabel(currentQuestion.type)}
                </span>
              </div>

              <p className="font-body text-body-md text-on-surface whitespace-pre-wrap">
                {currentQuestion.prompt}
              </p>

              {(currentQuestion.type === 'mcq' || currentQuestion.type === 'multi') && (
                <div className="flex flex-col gap-2">
                  {(currentQuestion.options || []).map((opt, idx) => {
                    const checked = selectedIds.includes(opt.id);
                    const prefix = String.fromCharCode(65 + idx);
                    return (
                      <label
                        key={opt.id}
                        className={`p-3 rounded-md border font-body text-body-sm text-on-surface flex items-center gap-3 cursor-pointer ${
                          checked
                            ? 'bg-primary/15 border-primary'
                            : 'bg-surface-card border-outline hover:border-highlight/50'
                        }`}
                      >
                        <input
                          type={currentQuestion.type === 'mcq' ? 'radio' : 'checkbox'}
                          name={`preview-${currentQuestion.id}`}
                          checked={checked}
                          onChange={() => toggleOption(opt.id, currentQuestion.type === 'multi')}
                          className="text-primary focus:ring-primary bg-surface border-outline"
                        />
                        <span>
                          {prefix}. {opt.text}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}

              {currentQuestion.type === 'tf' && (
                <div className="flex flex-col gap-2">
                  {(['true', 'false'] as const).map((val) => {
                    const checked = selectedIds.includes(val);
                    return (
                      <label
                        key={val}
                        className={`p-3 rounded-md border font-body text-body-sm text-on-surface flex items-center gap-3 cursor-pointer ${
                          checked
                            ? 'bg-primary/15 border-primary'
                            : 'bg-surface-card border-outline hover:border-highlight/50'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`preview-tf-${currentQuestion.id}`}
                          checked={checked}
                          onChange={() => toggleOption(val, false)}
                          className="text-primary focus:ring-primary bg-surface border-outline"
                        />
                        <span>{val === 'true' ? 'True' : 'False'}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {currentQuestion.type === 'blank' && (
                <input
                  type="text"
                  value={textPreviewMap[currentQuestion.id] || ''}
                  onChange={(e) =>
                    setTextPreviewMap((prev) => ({
                      ...prev,
                      [currentQuestion.id]: e.target.value,
                    }))
                  }
                  placeholder="Type your blank answer..."
                  className="px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm"
                />
              )}

              {currentQuestion.type === 'match' && (
                <div className="flex flex-col gap-2">
                  {(currentQuestion.matchingPairs || []).map((pair) => (
                    <div
                      key={pair.id}
                      className="grid grid-cols-1 sm:grid-cols-2 gap-2 p-3 rounded-md bg-surface-card border border-outline font-body text-body-sm"
                    >
                      <span className="text-on-surface font-medium">{pair.left}</span>
                      <span className="text-secondary">{pair.right}</span>
                    </div>
                  ))}
                </div>
              )}

              {(currentQuestion.type === 'short' || currentQuestion.type === 'long') && (
                <textarea
                  rows={currentQuestion.type === 'long' ? 4 : 3}
                  value={textPreviewMap[currentQuestion.id] || ''}
                  onChange={(e) =>
                    setTextPreviewMap((prev) => ({
                      ...prev,
                      [currentQuestion.id]: e.target.value,
                    }))
                  }
                  placeholder="Student response box preview..."
                  className="px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm"
                />
              )}

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-outline-subtle">
                <button
                  type="button"
                  disabled={questionIndex === 0}
                  onClick={() => setQuestionIndex((i) => Math.max(0, i - 1))}
                  className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Previous
                </button>
                <div className="flex items-center gap-2">
                  {questionIndex < draft.questions.length - 1 ? (
                    <button
                      type="button"
                      onClick={() =>
                        setQuestionIndex((i) => Math.min(draft.questions.length - 1, i + 1))
                      }
                      className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Next Question
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Done Previewing
                    </button>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

interface PublishAssessmentModalProps {
  open: boolean;
  draft: AssessmentBuilderDraft;
  isPublishing: boolean;
  onClose: () => void;
  onConfirmPublish: () => void;
}

export const PublishAssessmentModal: React.FC<PublishAssessmentModalProps> = ({
  open,
  draft,
  isPublishing,
  onClose,
  onConfirmPublish,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const validation = validateAssessmentDraft(draft);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pub-title"
      className="fixed inset-0 z-50 bg-background/85 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-xl bg-surface border border-outline shadow-2xl overflow-hidden flex flex-col">
        <div className="px-6 py-4 bg-surface-card border-b border-outline flex items-center justify-between">
          <h2 id="pub-title" className="font-headline text-headline-sm text-on-surface">
            Publish Assessment
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close publish dialog"
            className="text-on-surface-muted hover:text-on-surface p-1 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="p-6 flex flex-col gap-4">
          <div className="rounded-md bg-surface-card border border-outline p-3.5 flex flex-col gap-2 font-body text-body-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="text-on-surface">Title &amp; Course</span>
              <span
                className={`font-label text-label-sm ${
                  validation.titleAndCourseComplete ? 'text-success' : 'text-warning'
                }`}
              >
                {validation.titleAndCourseComplete ? 'Completed' : 'Incomplete'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-on-surface">Questions &amp; Marks</span>
              <span
                className={`font-label text-label-sm ${
                  validation.questionsAndMarksComplete ? 'text-success' : 'text-warning'
                }`}
              >
                {validation.questionsAndMarksComplete ? 'Completed' : 'Incomplete'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-on-surface">Timing &amp; Attempts</span>
              <span
                className={`font-label text-label-sm ${
                  validation.timingAndAttemptsComplete ? 'text-success' : 'text-warning'
                }`}
              >
                {validation.timingAndAttemptsComplete ? 'Completed' : 'Incomplete'}
              </span>
            </div>
          </div>

          {!validation.valid && (
            <div className="rounded-md bg-error/10 border border-error/40 p-3 flex flex-col gap-1">
              {validation.errors.map((err) => (
                <p key={err} className="font-body text-body-sm text-on-surface">
                  {err}
                </p>
              ))}
            </div>
          )}

          <div className="flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!validation.valid || isPublishing}
              onClick={onConfirmPublish}
              className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isPublishing ? 'Publishing...' : 'Confirm Publish'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
