import React, { useEffect, useState } from 'react';

interface FinalizeEvaluationModalProps {
  open: boolean;
  studentName: string;
  assignmentTitle: string;
  totalScore: number;
  maxTotal: number;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const FinalizeEvaluationModal: React.FC<FinalizeEvaluationModalProps> = ({
  open,
  studentName,
  assignmentTitle,
  totalScore,
  maxTotal,
  isSubmitting = false,
  onCancel,
  onConfirm,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="finalize-modal-title"
      className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4 shadow-2xl">
        <div className="flex items-start gap-3">
          <span className="material-symbols-outlined text-[24px] text-primary shrink-0 mt-0.5" aria-hidden="true">
            verified
          </span>
          <div>
            <h2 id="finalize-modal-title" className="font-headline text-headline-sm text-on-surface">
              Finalize Evaluation?
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted mt-1">
              Once finalized, marks and student-visible feedback will be released. Subsequent changes require a revision workflow.
            </p>
          </div>
        </div>

        <dl className="p-3.5 rounded-md bg-surface border border-outline-subtle flex flex-col gap-2 text-body-sm">
          <div className="flex justify-between gap-2">
            <dt className="text-on-surface-muted">Student</dt>
            <dd className="text-on-surface font-label text-label-md">{studentName}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-on-surface-muted">Assignment</dt>
            <dd className="text-on-surface text-right">{assignmentTitle}</dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-on-surface-muted">Awarded Marks</dt>
            <dd className="text-secondary font-label text-label-md tabular-nums">
              {totalScore} / {maxTotal}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-on-surface-muted">Visibility</dt>
            <dd className="text-success font-label text-label-sm">Released to student</dd>
          </div>
        </dl>

        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirm}
            className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? 'Finalizing...' : 'Confirm Evaluation'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface ReturnRevisionModalProps {
  open: boolean;
  studentName: string;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: (reason: string) => void;
}

export const ReturnRevisionModal: React.FC<ReturnRevisionModalProps> = ({
  open,
  studentName,
  isSubmitting = false,
  onCancel,
  onConfirm,
}) => {
  const [reason, setReason] = useState(
    'Please include stale-term rejection logs and re-upload your test output.'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setErrorMsg(null);
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onCancel]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="rev-modal-title"
      className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="w-full max-w-md rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4 shadow-2xl">
        <div>
          <h2 id="rev-modal-title" className="font-headline text-headline-sm text-on-surface">
            Return for Revision?
          </h2>
          <p className="font-body text-body-sm text-on-surface-muted mt-1">
            Provide clear instructions explaining what {studentName} must update before resubmitting.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="rev-reason-input" className="sr-only">
            Revision instructions
          </label>
          <textarea
            id="rev-reason-input"
            rows={3}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder="Enter required revision details..."
            className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-warning focus:ring-2 focus:ring-warning/30 focus:outline-none"
          />
          {errorMsg && (
            <p role="alert" className="font-body text-body-sm text-error">
              {errorMsg}
            </p>
          )}
        </div>

        <div className="flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              const trimmed = reason.trim();
              if (trimmed.length < 5) {
                setErrorMsg('Please enter brief revision instructions for the student.');
                return;
              }
              onConfirm(trimmed);
            }}
            className="px-4 py-2 rounded-md bg-warning text-on-warning hover:opacity-90 font-label text-label-md cursor-pointer disabled:opacity-60"
          >
            {isSubmitting ? 'Sending...' : 'Send Revision Request'}
          </button>
        </div>
      </div>
    </div>
  );
};
