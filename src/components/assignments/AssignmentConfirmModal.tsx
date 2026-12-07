import React, { useEffect } from 'react';
import { AssignmentAttachment } from '../../types/edvoskill';

interface AssignmentConfirmModalProps {
  open: boolean;
  assignmentTitle: string;
  attachments: AssignmentAttachment[];
  responseText: string;
  isSubmitting: boolean;
  canConfirm: boolean;
  blockReason: string | null;
  onClose: () => void;
  onConfirmSubmit: () => void;
}

export const AssignmentConfirmModal: React.FC<AssignmentConfirmModalProps> = ({
  open,
  assignmentTitle,
  attachments,
  responseText,
  isSubmitting,
  canConfirm,
  blockReason,
  onClose,
  onConfirmSubmit,
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isSubmitting, onClose]);

  if (!open) return null;

  const attachedSummary =
    attachments.length > 0
      ? attachments.map((f) => `${f.name} (${f.sizeLabel})`).join(', ')
      : 'No files attached';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
      className="fixed inset-0 z-50 bg-background/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-lg bg-surface-card border border-outline p-6 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <p className="font-label text-label-md text-highlight truncate">{assignmentTitle}</p>
            <h2 id="confirm-modal-title" className="font-headline text-headline-sm text-on-surface">
              Confirm Final Submission
            </h2>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Close submission preview dialog"
            className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer disabled:opacity-60"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-sm text-on-surface-muted">
          Review your attached file and written summary below. Once submitted, this attempt will be sent for grading.
        </p>

        <div className="p-4 rounded-md bg-surface-elevated border border-outline-subtle flex flex-col gap-2 font-body text-body-sm">
          <p className="font-label text-label-md text-on-surface">
            Attached: <span className="text-secondary">{attachedSummary}</span>
          </p>
          <p className="text-on-surface-muted line-clamp-3">
            {responseText.trim() || 'No written summary provided.'}
          </p>
        </div>

        {!canConfirm && blockReason && (
          <p role="alert" className="font-body text-body-sm text-error">
            {blockReason}
          </p>
        )}

        <div className="flex justify-end gap-2.5 pt-2">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-highlight font-label text-label-md cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!canConfirm || isSubmitting}
            onClick={onConfirmSubmit}
            className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md cursor-pointer disabled:opacity-60 whitespace-nowrap transition-colors"
          >
            {isSubmitting ? 'Submitting...' : 'Confirm & Submit'}
          </button>
        </div>
      </div>
    </div>
  );
};
