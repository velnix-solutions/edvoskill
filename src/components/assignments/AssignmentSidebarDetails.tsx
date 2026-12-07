import React from 'react';
import { AssignmentProgressSummary, AssignmentViewState } from '../../types/edvoskill';

interface AssignmentSidebarDetailsProps {
  remainingTimeLabel: string;
  attemptsRemaining: number;
  maxAttempts: number;
  maxFileSizeMb: number;
  viewState: AssignmentViewState;
  progress: AssignmentProgressSummary;
}

function getGradingStatusLabel(viewState: AssignmentViewState): {
  text: string;
  toneClass: string;
} {
  if (viewState === 'submitted') {
    return { text: 'Pending Review', toneClass: 'text-success' };
  }
  if (viewState === 'under-review') {
    return { text: 'Under Review', toneClass: 'text-highlight' };
  }
  if (viewState === 'returned') {
    return { text: 'Revision Requested', toneClass: 'text-warning' };
  }
  if (viewState === 'deadline-passed') {
    return { text: 'Window Closed', toneClass: 'text-error' };
  }
  return { text: 'Not Graded', toneClass: 'text-on-surface-muted' };
}

export const AssignmentSidebarDetails: React.FC<AssignmentSidebarDetailsProps> = ({
  remainingTimeLabel,
  attemptsRemaining,
  maxAttempts,
  maxFileSizeMb,
  viewState,
  progress,
}) => {
  const gradingStatus = getGradingStatusLabel(viewState);

  return (
    <aside aria-label="Submission details" className="lg:col-span-4 flex flex-col gap-6">
      <div className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
        <h2 className="font-title text-title-md text-on-surface-card">Submission Details</h2>
        <dl className="flex flex-col gap-3 font-body text-body-sm">
          <div className="flex items-center justify-between gap-2">
            <dt className="text-on-surface-muted">Remaining Time</dt>
            <dd
              className={`font-label text-label-md tabular-nums ${
                viewState === 'deadline-passed' ? 'text-error' : 'text-secondary'
              }`}
            >
              {viewState === 'deadline-passed' ? 'Closed' : remainingTimeLabel}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-on-surface-muted">Attempts Remaining</dt>
            <dd className="font-label text-label-md text-on-surface tabular-nums">
              {attemptsRemaining} of {maxAttempts}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-on-surface-muted">Max File Size</dt>
            <dd className="font-label text-label-md text-on-surface tabular-nums">
              {maxFileSizeMb} MB
            </dd>
          </div>
          <div className="flex items-center justify-between gap-2">
            <dt className="text-on-surface-muted">Grading Status</dt>
            <dd className={`font-label text-label-md ${gradingStatus.toneClass}`}>
              {gradingStatus.text}
            </dd>
          </div>
        </dl>
      </div>

      <div className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-3">
        <h2 className="font-title text-title-md text-on-surface-card">Submission Progress</h2>
        <ul className="flex flex-col gap-2.5 font-body text-body-sm">
          <li
            className={`flex items-center gap-2 ${
              progress.draftSaved ? 'text-secondary' : 'text-warning'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {progress.draftSaved ? 'check_circle' : 'pending'}
            </span>
            <span>{progress.draftSaved ? 'Draft saved' : 'Unsaved draft edits'}</span>
          </li>

          <li
            className={`flex items-center gap-2 ${
              progress.hasFiles ? 'text-secondary' : 'text-on-surface-muted'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {progress.hasFiles ? 'check_circle' : 'radio_button_unchecked'}
            </span>
            <span className="tabular-nums">
              Files attached ({progress.filesCount})
            </span>
          </li>

          <li
            className={`flex items-center gap-2 ${
              progress.hasWrittenResponse ? 'text-secondary' : 'text-on-surface-muted'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {progress.hasWrittenResponse ? 'check_circle' : 'radio_button_unchecked'}
            </span>
            <span>
              {progress.hasWrittenResponse ? 'Written response added' : 'Written response optional'}
            </span>
          </li>

          <li
            className={`flex items-center gap-2 ${
              progress.isSubmitted ? 'text-success' : 'text-on-surface-muted'
            }`}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
              {progress.isSubmitted ? 'check_circle' : 'radio_button_unchecked'}
            </span>
            <span>
              {progress.isSubmitted ? 'Final submission recorded' : 'Final submission pending'}
            </span>
          </li>
        </ul>
      </div>
    </aside>
  );
};
