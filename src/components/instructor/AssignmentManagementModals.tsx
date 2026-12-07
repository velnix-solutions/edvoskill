import React, { useEffect, useState } from 'react';
import { AssignmentSubmissionRecord } from '../../types/edvoskill';

interface StudentAssignmentPreviewModalProps {
  open: boolean;
  title: string;
  dueSummary: string;
  maxMarks: number;
  submissionMode: string;
  instructions: string;
  allowedFormats: string;
  maxUploadSize: string;
  resubmissionPolicy: string;
  onClose: () => void;
}

export const StudentAssignmentPreviewModal: React.FC<StudentAssignmentPreviewModalProps> = ({
  open,
  title,
  dueSummary,
  maxMarks,
  submissionMode,
  instructions,
  allowedFormats,
  maxUploadSize,
  resubmissionPolicy,
  onClose,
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

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="preview-modal-title"
      className="fixed inset-0 z-50 bg-background/80 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-5 max-h-[90vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 border-b border-outline-subtle pb-3">
          <div>
            <span className="font-label text-label-sm px-2 py-0.5 rounded-sm bg-secondary/15 text-secondary">
              Student View Preview
            </span>
            <h2 id="preview-modal-title" className="font-headline text-headline-sm text-on-surface mt-2">
              {title || 'Untitled Assignment'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close student preview"
            className="w-8 h-8 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface inline-flex items-center justify-center cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="flex flex-col gap-3">
          <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
            Due {dueSummary} · {maxMarks} Marks · {submissionMode}
          </p>
          <div className="p-4 rounded-md bg-surface border border-outline-subtle">
            <p className="font-label text-label-md text-on-surface mb-1">Instructions</p>
            <p className="font-body text-body-sm text-on-surface-muted whitespace-pre-wrap">
              {instructions || 'No detailed instructions provided yet.'}
            </p>
          </div>
          <div className="p-4 rounded-md bg-surface border border-outline-subtle flex flex-wrap items-center justify-between gap-2">
            <span className="font-body text-body-sm text-on-surface-muted">
              Allowed Formats: {allowedFormats} ({maxUploadSize})
            </span>
            <span className="font-label text-label-sm text-highlight">{resubmissionPolicy}</span>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            Close Preview
          </button>
        </div>
      </div>
    </div>
  );
};

export type PendingAssignmentConfirmAction = {
  action: 'publish' | 'close' | 'archive' | 'delete';
  assignmentId?: string;
  title: string;
  description: string;
  confirmLabel: string;
};

interface AssignmentConfirmModalProps {
  pending: PendingAssignmentConfirmAction | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export const AssignmentConfirmModal: React.FC<AssignmentConfirmModalProps> = ({
  pending,
  onCancel,
  onConfirm,
}) => {
  useEffect(() => {
    if (!pending) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [pending, onCancel]);

  if (!pending) return null;

  const iconName =
    pending.action === 'publish'
      ? 'publish'
      : pending.action === 'close'
        ? 'lock_clock'
        : pending.action === 'archive'
          ? 'inventory_2'
          : 'delete';

  const iconTone =
    pending.action === 'delete'
      ? 'text-error'
      : pending.action === 'close'
        ? 'text-warning'
        : 'text-primary';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 bg-background/80 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <span
            className={`material-symbols-outlined text-[24px] shrink-0 mt-0.5 ${iconTone}`}
            aria-hidden="true"
          >
            {iconName}
          </span>
          <div>
            <h2 id="confirm-modal-title" className="font-headline text-headline-sm text-on-surface">
              {pending.title}
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted mt-1">
              {pending.description}
            </p>
          </div>
        </div>
        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-md font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer ${
              pending.action === 'delete'
                ? 'bg-error text-on-error'
                : 'bg-primary text-on-primary'
            }`}
          >
            {pending.confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

interface SubmissionEvaluationModalProps {
  submission: AssignmentSubmissionRecord | null;
  assignmentTitle: string;
  maxMarks: number;
  onClose: () => void;
  onSubmitGrade: (studentId: string, score: number, feedback: string) => void;
}

export const SubmissionEvaluationModal: React.FC<SubmissionEvaluationModalProps> = ({
  submission,
  assignmentTitle,
  maxMarks,
  onClose,
  onSubmitGrade,
}) => {
  const [score, setScore] = useState<string>('92');
  const [feedback, setFeedback] = useState<string>('');

  useEffect(() => {
    if (!submission) return;
    setScore(String(submission.score ?? Math.round(maxMarks * 0.9)));
    setFeedback(
      submission.feedback ??
        'Well-structured architecture and clear handling of edge cases.'
    );
  }, [submission, maxMarks]);

  useEffect(() => {
    if (!submission) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [submission, onClose]);

  if (!submission) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="eval-modal-title"
      className="fixed inset-0 z-50 bg-background/80 flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3 border-b border-outline-subtle pb-3">
          <div>
            <span className="font-label text-label-sm text-secondary uppercase">
              Evaluation Workspace
            </span>
            <h2 id="eval-modal-title" className="font-headline text-headline-sm text-on-surface mt-1">
              {submission.studentName} ({submission.id})
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted">{assignmentTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close evaluation dialog"
            className="w-8 h-8 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface inline-flex items-center justify-center cursor-pointer"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="rounded-md bg-surface border border-outline-subtle p-3.5 flex flex-col gap-1">
          <span className="font-label text-label-sm text-on-surface-muted uppercase">
            Submitted Artifact
          </span>
          <p className="font-body text-body-sm text-on-surface">{submission.artifactSummary}</p>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmitGrade(submission.id, Number(score) || 0, feedback);
          }}
          className="flex flex-col gap-3"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="eval-score-input" className="font-label text-label-md text-on-surface">
              Awarded Score (out of {maxMarks})
            </label>
            <input
              id="eval-score-input"
              type="number"
              min={0}
              max={maxMarks}
              value={score}
              onChange={(e) => setScore(e.target.value)}
              className="px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="eval-feedback-input" className="font-label text-label-md text-on-surface">
              Instructor Feedback
            </label>
            <textarea
              id="eval-feedback-input"
              rows={3}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              className="px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              Save Grade &amp; Feedback
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
