import React, { useEffect, useState } from 'react';
import { EnrollmentActionKind, ManagedStudentRecord } from '../../types/edvoskill';

interface StudentDetailModalProps {
  student: ManagedStudentRecord | null;
  onClose: () => void;
  onRequestEnrollmentAction: (student: ManagedStudentRecord, action: EnrollmentActionKind) => void;
  onSendMessage: (studentId: string, message: string) => Promise<void> | void;
}

const STATUS_BADGE_MAP: Record<
  ManagedStudentRecord['status'],
  { label: string; className: string }
> = {
  active: {
    label: 'Active',
    className: 'bg-success/15 border border-success/40 text-success',
  },
  pending: {
    label: 'Pending',
    className: 'bg-warning/15 border border-warning/40 text-warning',
  },
  completed: {
    label: 'Completed',
    className: 'bg-secondary-container border border-secondary/30 text-on-secondary-container',
  },
  suspended: {
    label: 'Suspended',
    className: 'bg-surface border border-error/60 text-error',
  },
};

export const StudentDetailModal: React.FC<StudentDetailModalProps> = ({
  student,
  onClose,
  onRequestEnrollmentAction,
  onSendMessage,
}) => {
  const [composerOpen, setComposerOpen] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [messageError, setMessageError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    setComposerOpen(false);
    setMessageText('');
    setMessageError(null);
  }, [student?.id]);

  if (!student) return null;

  const badge = STATUS_BADGE_MAP[student.status];

  const handleSubmitMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = messageText.trim();
    if (trimmed.length < 2) {
      setMessageError('Please enter a message of at least 2 characters.');
      return;
    }
    setMessageError(null);
    setIsSending(true);
    try {
      await onSendMessage(student.id, trimmed);
      setMessageText('');
      setComposerOpen(false);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sd-modal-title"
      className="fixed inset-0 z-50 bg-background/85 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-xl bg-surface border border-outline shadow-2xl overflow-hidden my-auto flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-surface-card border-b border-outline flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-full bg-primary-container border border-primary/40 text-on-primary-container font-label text-label-lg flex items-center justify-center shrink-0">
              {student.initials}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 id="sd-modal-title" className="font-headline text-headline-sm text-on-surface truncate">
                  {student.name}
                </h2>
                <span className={`px-2 py-0.5 rounded-md font-label text-label-sm ${badge.className}`}>
                  {badge.label}
                </span>
              </div>
              <p className="font-body text-body-sm text-on-surface-muted tabular-nums truncate mt-0.5">
                {student.id} · {student.email}
              </p>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close student profile"
            onClick={onClose}
            className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer shrink-0"
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 flex flex-col gap-6 max-h-[78vh] overflow-y-auto">
          {/* Course Progress Breakdown */}
          <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-label text-label-lg text-on-surface">{student.course}</h3>
              <span className="font-headline text-headline-sm text-secondary tabular-nums">
                {student.progress}%
              </span>
            </div>
            <div
              className="w-full h-2 rounded-full bg-surface-elevated overflow-hidden"
              role="progressbar"
              aria-valuenow={student.progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Course progress"
            >
              <div
                className="h-full bg-secondary rounded-full transition-all duration-300"
                style={{ width: `${student.progress}%` }}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 font-body text-body-sm">
              <div>
                <p className="text-on-surface-muted">Lessons</p>
                <p className="font-label text-label-md text-on-surface tabular-nums mt-0.5">
                  {student.lessonsCompleted} / {student.totalLessons} completed
                </p>
              </div>
              <div>
                <p className="text-on-surface-muted">Assessments</p>
                <p className="font-label text-label-md text-on-surface tabular-nums mt-0.5">
                  {student.assessmentsPassed} / {student.totalAssessments} passed
                </p>
              </div>
              <div>
                <p className="text-on-surface-muted">Assignments</p>
                <p className="font-label text-label-md text-on-surface tabular-nums mt-0.5">
                  {student.pendingAssignments > 0
                    ? `${student.pendingAssignments} pending review`
                    : 'All caught up'}
                </p>
              </div>
            </div>
          </div>

          {/* Activity Timeline */}
          <div className="flex flex-col gap-3">
            <h3 className="font-label text-label-lg text-on-surface">Recent Activity Timeline</h3>
            <div className="rounded-lg bg-surface-card border border-outline divide-y divide-outline-subtle font-body text-body-sm">
              {student.timeline.map((entry) => (
                <div key={entry.id} className="p-3.5 flex items-center justify-between gap-3">
                  <span className="text-on-surface">{entry.text}</span>
                  <span className="font-label text-label-sm text-on-surface-muted tabular-nums whitespace-nowrap shrink-0">
                    {entry.timeLabel}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Direct Message Composer */}
          {composerOpen && (
            <form
              onSubmit={handleSubmitMessage}
              className="rounded-lg bg-surface-card border border-primary/50 p-4 flex flex-col gap-3"
            >
              <label htmlFor="sd-message-input" className="font-label text-label-md text-on-surface">
                Direct Message to {student.name}
              </label>
              <textarea
                id="sd-message-input"
                rows={3}
                value={messageText}
                onChange={(e) => {
                  setMessageText(e.target.value);
                  if (messageError) setMessageError(null);
                }}
                placeholder={`Share feedback or cohort check-in with ${student.name}...`}
                className="w-full px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface placeholder:text-on-surface-muted/60 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
              />
              {messageError && (
                <p role="alert" className="font-body text-body-sm text-error">
                  {messageError}
                </p>
              )}
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setComposerOpen(false);
                    setMessageError(null);
                  }}
                  className="px-3.5 py-1.5 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSending}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    send
                  </span>
                  <span>{isSending ? 'Sending...' : 'Send Message'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Enrollment Management Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-outline-subtle">
            <div className="flex flex-wrap items-center gap-2">
              {student.status === 'pending' && (
                <button
                  type="button"
                  onClick={() => onRequestEnrollmentAction(student, 'approve')}
                  className="px-3.5 py-2 rounded-md bg-success/15 border border-success/40 text-success hover:bg-success/25 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Approve Enrollment
                </button>
              )}
              {student.status === 'suspended' ? (
                <button
                  type="button"
                  onClick={() => onRequestEnrollmentAction(student, 'reinstate')}
                  className="px-3.5 py-2 rounded-md bg-surface-card border border-secondary/50 text-secondary hover:bg-secondary/10 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Reinstate Enrollment
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onRequestEnrollmentAction(student, 'suspend')}
                  className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-warning hover:border-warning font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Suspend Enrollment
                </button>
              )}
              <button
                type="button"
                onClick={() => onRequestEnrollmentAction(student, 'remove')}
                className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-error hover:border-error font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Remove from Course
              </button>
            </div>
            {!composerOpen && (
              <button
                type="button"
                onClick={() => setComposerOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  mail
                </span>
                <span>Send Message</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface EnrollmentConfirmModalProps {
  pendingAction: { student: ManagedStudentRecord; action: EnrollmentActionKind } | null;
  onClose: () => void;
  onConfirm: () => void;
}

export const EnrollmentConfirmModal: React.FC<EnrollmentConfirmModalProps> = ({
  pendingAction,
  onClose,
  onConfirm,
}) => {
  if (!pendingAction) return null;

  const { student, action } = pendingAction;
  const copyMap: Record<
    EnrollmentActionKind,
    { title: string; description: string; confirmLabel: string; toneClass: string }
  > = {
    approve: {
      title: 'Approve Enrollment',
      description: `Approve enrollment for ${student.name} in ${student.course}?`,
      confirmLabel: 'Approve',
      toneClass: 'bg-primary text-on-primary',
    },
    suspend: {
      title: 'Suspend Enrollment',
      description: `Suspend ${student.name} from ${student.course}? They will temporarily lose lesson access until reinstated.`,
      confirmLabel: 'Suspend Enrollment',
      toneClass: 'bg-warning text-on-warning',
    },
    reinstate: {
      title: 'Reinstate Enrollment',
      description: `Reinstate ${student.name}'s active access to ${student.course}?`,
      confirmLabel: 'Reinstate',
      toneClass: 'bg-primary text-on-primary',
    },
    remove: {
      title: 'Remove Student from Course',
      description: `Remove ${student.name} from ${student.course}? This removes their record from your active course roster.`,
      confirmLabel: 'Remove Student',
      toneClass: 'bg-error text-on-error',
    },
  };

  const copy = copyMap[action];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ec-title"
      className="fixed inset-0 z-50 bg-background/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-surface border border-outline shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-surface-card border-b border-outline flex items-center justify-between gap-3">
          <h2 id="ec-title" className="font-headline text-headline-sm text-on-surface">
            {copy.title}
          </h2>
          <button
            type="button"
            aria-label="Close confirmation dialog"
            onClick={onClose}
            className="text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
        <div className="p-6 flex flex-col gap-5">
          <p className="font-body text-body-sm text-on-surface-muted text-pretty">
            {copy.description}
          </p>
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
              onClick={onConfirm}
              className={`px-4 py-2 rounded-md font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer ${copy.toneClass}`}
            >
              {copy.confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface ExportStudentsModalProps {
  open: boolean;
  studentCount: number;
  onClose: () => void;
  onStartExport: (format: 'csv' | 'json') => void;
}

export const ExportStudentsModal: React.FC<ExportStudentsModalProps> = ({
  open,
  studentCount,
  onClose,
  onStartExport,
}) => {
  const [format, setFormat] = useState<'csv' | 'json'>('csv');
  const [exportedMessage, setExportedMessage] = useState<string | null>(null);

  useEffect(() => {
    if (open) setExportedMessage(null);
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-title"
      className="fixed inset-0 z-50 bg-background/85 backdrop-blur-sm flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl bg-surface border border-outline shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-surface-card border-b border-outline flex items-center justify-between gap-3">
          <h2 id="export-title" className="font-headline text-headline-sm text-on-surface">
            Export Students
          </h2>
          <button
            type="button"
            aria-label="Close export dialog"
            onClick={onClose}
            className="text-on-surface-muted hover:text-on-surface cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
        <div className="p-6 flex flex-col gap-4">
          <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
            Exporting {studentCount} matching {studentCount === 1 ? 'student' : 'students'} from
            your current directory view.
          </p>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="export-format" className="font-label text-label-md text-on-surface">
              Export Format
            </label>
            <select
              id="export-format"
              value={format}
              onChange={(e) => setFormat(e.target.value as 'csv' | 'json')}
              className="px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm"
            >
              <option value="csv">CSV (.csv)</option>
              <option value="json">JSON (.json)</option>
            </select>
          </div>
          {exportedMessage && (
            <p className="font-label text-label-md text-success">{exportedMessage}</p>
          )}
          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => {
                onStartExport(format);
                setExportedMessage(
                  `Downloaded ${format.toUpperCase()} roster for ${studentCount} students.`
                );
              }}
              className="px-4 py-2 rounded-md bg-primary text-on-primary hover:opacity-90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              Start Export
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
