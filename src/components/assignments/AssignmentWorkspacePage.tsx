import React, { useEffect, useMemo, useState } from 'react';
import {
  ASSIGNMENT_LIST,
  canSubmitAssignment,
  computeSubmissionProgress,
  countWords,
  resolveAssignment,
  validateAttachmentFiles,
} from '../../data/assignmentData';
import { RECOMMENDED_DASHBOARD_COURSES } from '../../data/dashboardData';
import { formatRoleLabel } from '../../data/roleUtils';
import {
  AppRoute,
  AssignmentAttachment,
  AssignmentChecklistItem,
  AssignmentHistoryEntry,
  AssignmentViewState,
  DashboardNavId,
  UserSession,
} from '../../types/edvoskill';
import { DashboardHeader } from '../dashboard/DashboardHeader';
import { AiCopilotModal, SupportModal } from '../dashboard/DashboardModals';
import { DashboardSidebar } from '../dashboard/DashboardSidebar';
import { AssignmentConfirmModal } from './AssignmentConfirmModal';
import { AssignmentSidebarDetails } from './AssignmentSidebarDetails';

interface AssignmentWorkspacePageProps {
  assignmentId: string;
  session: UserSession | null;
  authToken: string | null;
  onSelectAssignmentId: (id: string) => void;
  onOpenCourseDetails: (courseId: string) => void;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

const STATE_OPTIONS: { id: AssignmentViewState; label: string }[] = [
  { id: 'in-progress', label: 'In Progress' },
  { id: 'upload-error', label: 'Upload Failed' },
  { id: 'submitted', label: 'Submitted' },
  { id: 'under-review', label: 'Under Review' },
  { id: 'returned', label: 'Returned for Revision' },
  { id: 'deadline-passed', label: 'Deadline Passed' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AJ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatTimestampNow(): string {
  const now = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${months[now.getMonth()]} ${now.getDate()}, ${now.getFullYear()} • ${hh}:${mm}`;
}

function getBadgeStyle(state: AssignmentViewState): { label: string; className: string } {
  switch (state) {
    case 'submitted':
      return {
        label: 'Submitted',
        className: 'bg-success text-on-success',
      };
    case 'under-review':
      return {
        label: 'Under Review',
        className: 'bg-primary-container text-on-primary-container',
      };
    case 'returned':
      return {
        label: 'Returned for Revision',
        className: 'bg-warning text-on-warning',
      };
    case 'deadline-passed':
      return {
        label: 'Closed',
        className: 'bg-error text-on-error',
      };
    default:
      return {
        label: 'In Progress',
        className: 'bg-secondary-container text-on-secondary-container',
      };
  }
}

function getEvaluationFeedback(state: AssignmentViewState, instructor: string): {
  title: string;
  body: string;
  icon: string;
} {
  switch (state) {
    case 'submitted':
      return {
        title: 'Submitted — Awaiting Evaluation',
        body: 'Your submission has been received and is queued for instructor review.',
        icon: 'check_circle',
      };
    case 'under-review':
      return {
        title: 'Under Instructor Review',
        body: `${instructor} is currently reviewing your submission.`,
        icon: 'fact_check',
      };
    case 'returned':
      return {
        title: 'Revision Requested by Instructor',
        body: `${instructor} requested clarifications. Review the notice above and upload your updated files.`,
        icon: 'rate_review',
      };
    case 'deadline-passed':
      return {
        title: 'Submission Window Closed',
        body: 'Submissions are locked for this assignment. Reach out to your instructor if you require an extension.',
        icon: 'lock_clock',
      };
    default:
      return {
        title: 'Awaiting Submission',
        body: 'Instructor feedback and rubric scores will appear here once your work is submitted and evaluated.',
        icon: 'hourglass_empty',
      };
  }
}

export const AssignmentWorkspacePage: React.FC<AssignmentWorkspacePageProps> = ({
  assignmentId,
  session,
  authToken,
  onSelectAssignmentId,
  onOpenCourseDetails,
  onNavigate,
  onSignOut,
}) => {
  const assignment = useMemo(() => resolveAssignment(assignmentId), [assignmentId]);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);

  const [viewState, setViewState] = useState<AssignmentViewState>('in-progress');
  const [checklist, setChecklist] = useState<AssignmentChecklistItem[]>(assignment.initialChecklist);
  const [attachments, setAttachments] = useState<AssignmentAttachment[]>(assignment.initialAttachments);
  const [responseText, setResponseText] = useState<string>(assignment.initialResponseText);
  const [draftSaved, setDraftSaved] = useState(true);
  const [isDragOver, setIsDragOver] = useState(false);
  const [uploadErrorMessage, setUploadErrorMessage] = useState<string>(
    'Upload failed: file exceeds the 25 MB limit or connection was interrupted.'
  );

  const [attemptsRemaining, setAttemptsRemaining] = useState<number>(assignment.initialAttemptsRemaining);
  const [history, setHistory] = useState<AssignmentHistoryEntry[]>(assignment.initialHistory);
  const [submittedRefId, setSubmittedRefId] = useState<string>('SUB-2026-8841');
  const [submittedAtLabel, setSubmittedAtLabel] = useState<string>('Dec 6, 2026 • 01:52');

  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [announcerMsg, setAnnouncerMsg] = useState('');

  useEffect(() => {
    setViewState('in-progress');
    setChecklist(assignment.initialChecklist);
    setAttachments(assignment.initialAttachments);
    setResponseText(assignment.initialResponseText);
    setDraftSaved(true);
    setAttemptsRemaining(assignment.initialAttemptsRemaining);
    setHistory(assignment.initialHistory);
    setSubmittedRefId('SUB-2026-8841');
    setSubmittedAtLabel('Dec 6, 2026 • 01:52');
    setConfirmModalOpen(false);
    setUploadErrorMessage(
      `Upload failed: file exceeds the ${assignment.maxFileSizeMb} MB limit or connection was interrupted.`
    );
  }, [assignment]);

  const userName = session?.name || 'Alex Johnson';
  const userEmail = session?.email || 'alex.johnson@student.edu';
  const userRoleLabel = formatRoleLabel(session?.role);
  const userInitials = getInitials(userName);

  const wordCount = useMemo(() => countWords(responseText), [responseText]);
  const progress = useMemo(
    () =>
      computeSubmissionProgress({
        draftSaved,
        attachedFilesCount: attachments.length,
        responseText,
        isSubmitted: viewState === 'submitted' || viewState === 'under-review',
      }),
    [draftSaved, attachments.length, responseText, viewState]
  );

  const submitGate = useMemo(
    () =>
      canSubmitAssignment({
        viewState,
        attachedFilesCount: attachments.length,
        responseText,
        attemptsRemaining,
      }),
    [viewState, attachments.length, responseText, attemptsRemaining]
  );

  const badge = getBadgeStyle(viewState);
  const evalFeedback = getEvaluationFeedback(viewState, assignment.instructor);

  const handleSelectNav = (navId: DashboardNavId) => {
    if (navId === 'assignments') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (navId === 'discover') {
      onNavigate('/courses');
      return;
    }
    if (navId === 'quizzes') {
      onNavigate('/assessment');
      return;
    }
    if (navId === 'progress') {
      onNavigate('/progress');
      return;
    }
    if (navId === 'live-classes') {
      onNavigate('/live-classroom');
      return;
    }
    if (navId === 'certificates') {
      onNavigate('/certificates');
      return;
    }
    if (navId === 'ai-assistant') {
      onNavigate('/ai-assistant');
      return;
    }
    onNavigate('/dashboard');
  };

  const handleStateSwitch = (nextState: AssignmentViewState) => {
    setViewState(nextState);
    if (nextState === 'upload-error') {
      setUploadErrorMessage(
        `Upload failed: file exceeds the ${assignment.maxFileSizeMb} MB limit or connection was interrupted.`
      );
    }
    setAnnouncerMsg(`Assignment state changed to ${nextState}.`);
  };

  const handleToggleChecklist = (id: string) => {
    setChecklist((prev) => prev.map((item) => (item.id === id ? { ...item, checked: !item.checked } : item)));
  };

  const handleIncomingFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    if (viewState === 'deadline-passed') return;

    const payload = Array.from(fileList).map((f) => ({ name: f.name, sizeBytes: f.size }));
    const result = validateAttachmentFiles(
      payload,
      assignment.maxFileSizeMb * 1024 * 1024,
      assignment.acceptedExtensions
    );

    if (result.validAttachments.length > 0) {
      setAttachments((prev) => [...prev, ...result.validAttachments]);
      setDraftSaved(false);
    }
    if (result.errorMessage) {
      setUploadErrorMessage(result.errorMessage);
      setViewState('upload-error');
      setAnnouncerMsg(result.errorMessage);
    } else if (result.validAttachments.length > 0) {
      if (viewState === 'upload-error') {
        setViewState('in-progress');
      }
      setAnnouncerMsg(`Attached ${result.validAttachments.length} file(s) to draft.`);
    }
  };

  const handleRemoveAttachment = (attId: string, fileName: string) => {
    setAttachments((prev) => prev.filter((item) => item.id !== attId));
    setDraftSaved(false);
    setAnnouncerMsg(`Removed ${fileName} from draft.`);
  };

  const handleSaveDraft = () => {
    setDraftSaved(true);
    setHistory((prev) => {
      const filesLabel = attachments.map((f) => f.name).join(', ') || 'Written summary only';
      const hasDraft = prev.some((entry) => entry.attemptLabel === 'Draft');
      if (hasDraft) {
        return prev.map((entry) =>
          entry.attemptLabel === 'Draft' ? { ...entry, filesLabel, statusLabel: 'Saved locally' } : entry
        );
      }
      return [
        {
          id: `hist-draft-${Date.now()}`,
          attemptLabel: 'Draft',
          submittedOn: 'Not submitted',
          filesLabel,
          statusLabel: 'Saved locally',
          statusTone: 'secondary',
          gradeLabel: '—',
        },
        ...prev,
      ];
    });
    setAnnouncerMsg('Assignment draft saved.');
  };

  const handleConfirmSubmission = async () => {
    if (!submitGate.allowed) return;
    setIsSubmitting(true);

    const refId = `SUB-2026-${String(8841 + history.length).padStart(4, '0')}`;
    const timestamp = formatTimestampNow();
    const filesLabel = attachments.map((f) => f.name).join(', ') || 'Written response';
    const nextAttemptNumber =
      history.filter((item) => item.attemptLabel !== 'Draft').length + 1;

    if (authToken) {
      try {
        await fetch(`/api/assignments/${encodeURIComponent(assignment.id)}/submit`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            assignmentTitle: assignment.title,
            filesCount: attachments.length,
            referenceId: refId,
          }),
        });
      } catch {
        // Keep responsive state update even if network hiccups
      }
    }

    setSubmittedRefId(refId);
    setSubmittedAtLabel(timestamp);
    setDraftSaved(true);
    setAttemptsRemaining((prev) => Math.max(0, prev - 1));
    setHistory((prev) => [
      {
        id: `hist-sub-${Date.now()}`,
        attemptLabel: `Attempt ${nextAttemptNumber}`,
        submittedOn: timestamp,
        filesLabel,
        statusLabel: 'Submitted',
        statusTone: 'success',
        gradeLabel: 'Pending',
      },
      ...prev.filter((item) => item.attemptLabel !== 'Draft'),
    ]);
    setViewState('submitted');
    setConfirmModalOpen(false);
    setIsSubmitting(false);
    setAnnouncerMsg(`Assignment submitted successfully. Reference ID ${refId}.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row overflow-x-hidden bg-background text-on-background">
      <DashboardSidebar
        activeNav="assignments"
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        userName={userName}
        userRoleLabel={userRoleLabel}
        userInitials={userInitials}
        isAuthenticated={Boolean(session)}
        onSelectNav={handleSelectNav}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onOpenNotifications={() => onNavigate('/notifications')}
        onOpenHelp={() => setSupportModalOpen(true)}
        onOpenSettings={() => onNavigate('/settings')}
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <DashboardHeader
          pageTitle="Assignment Submission"
          breadcrumbLabel="Assignment Details"
          parentCrumb={{
            label: 'Assignments',
            onClick: () => window.scrollTo({ top: 0, behavior: 'smooth' }),
          }}
          userName={userName}
          userEmail={userEmail}
          userInitials={userInitials}
          isAuthenticated={Boolean(session)}
          courses={[]}
          recommended={RECOMMENDED_DASHBOARD_COURSES}
          unreadCount={unreadCount}
          notifOpen={notifOpen}
          onToggleNotif={() => setNotifOpen((prev) => !prev)}
          onMarkAllRead={() => setUnreadCount(0)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenAiModal={() => setAiModalOpen(true)}
          onOpenHelp={() => setSupportModalOpen(true)}
          onOpenSettings={() => onNavigate('/settings')}
          onSelectCourse={(courseId) => onOpenCourseDetails(courseId)}
          onSelectRecommended={(rec) => onOpenCourseDetails(rec.id)}
          onNavigate={onNavigate}
          onSignOut={onSignOut}
        />

        <main id="assignment-workspace" className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
          <div aria-live="polite" className="sr-only">
            {announcerMsg}
          </div>

          {/* State & Assignment Switcher Toolbar */}
          <div className="rounded-md bg-surface border border-outline-subtle px-3.5 py-2.5 flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Preview assignment states">
              <span className="font-label text-xs font-medium text-on-surface-muted mr-0.5 whitespace-nowrap">
                Assignment State:
              </span>
              {STATE_OPTIONS.map((opt) => {
                const active = viewState === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleStateSwitch(opt.id)}
                    className={`px-2 py-1 rounded-md font-label text-xs font-medium cursor-pointer whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <label htmlFor="assignment-switcher" className="sr-only">
                Select assignment
              </label>
              <select
                id="assignment-switcher"
                value={assignment.id}
                onChange={(e) => onSelectAssignmentId(e.target.value)}
                className="px-2.5 py-1 rounded-md bg-surface-card border border-outline text-on-surface font-label text-xs font-medium focus:border-primary focus:outline-none cursor-pointer max-w-[230px] truncate"
              >
                {ASSIGNMENT_LIST.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* A. Assignment Header */}
          <section
            aria-labelledby="asg-title"
            className="rounded-lg bg-surface border border-outline p-6 flex flex-col gap-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex flex-col gap-1.5">
                <p className="font-label text-label-md text-highlight">
                  {assignment.courseTitle} · {assignment.code}
                </p>
                <h2
                  id="asg-title"
                  className="font-headline text-headline-lg-mobile sm:text-headline-md text-on-surface"
                >
                  {assignment.title}
                </h2>
              </div>
              <span
                className={`px-3 py-1 rounded-full font-label text-label-md shrink-0 whitespace-nowrap ${badge.className}`}
              >
                {badge.label}
              </span>
            </div>

            <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 border-t border-outline-subtle font-body text-body-sm text-on-surface-muted">
              <div className="flex items-center gap-1.5">
                <dt className="sr-only">Instructor</dt>
                <span className="material-symbols-outlined text-[16px] text-highlight" aria-hidden="true">
                  person
                </span>
                <dd>{assignment.instructor}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <dt className="sr-only">Assigned Date</dt>
                <span className="material-symbols-outlined text-[16px] text-on-surface-muted" aria-hidden="true">
                  event
                </span>
                <dd>{assignment.assignedDateLabel}</dd>
              </div>
              <div className="flex items-center gap-1.5">
                <dt className="sr-only">Due Date</dt>
                <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                  schedule
                </span>
                <dd className="text-on-surface font-label text-label-md tabular-nums">
                  {assignment.dueDateLabel}
                </dd>
              </div>
              <div className="flex items-center gap-1.5">
                <dt className="sr-only">Total Marks</dt>
                <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                  grade
                </span>
                <dd className="tabular-nums">{assignment.totalMarks} Marks</dd>
              </div>
            </dl>
          </section>

          {/* Submission Confirmation State */}
          {viewState === 'submitted' && (
            <section
              aria-label="Submission confirmation"
              className="rounded-lg bg-surface-card border border-success/60 p-6 sm:p-8 flex flex-col gap-4"
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 rounded-full bg-success text-on-success flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                    check_circle
                  </span>
                </div>
                <div className="flex flex-col gap-1">
                  <h3 className="font-headline text-headline-sm text-on-surface">
                    Assignment Submitted Successfully
                  </h3>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Your assignment has been submitted. You can track its evaluation status from this page.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-md bg-surface-elevated border border-outline-subtle">
                <div>
                  <p className="font-label text-label-md text-on-surface-muted">Reference ID</p>
                  <p className="font-label text-label-lg text-on-surface tabular-nums whitespace-nowrap">
                    {submittedRefId}
                  </p>
                </div>
                <div>
                  <p className="font-label text-label-md text-on-surface-muted">Submitted On</p>
                  <p className="font-body text-body-sm text-on-surface tabular-nums whitespace-nowrap">
                    {submittedAtLabel}
                  </p>
                </div>
                <div>
                  <p className="font-label text-label-md text-on-surface-muted">Attached Files</p>
                  <p className="font-body text-body-sm text-secondary truncate">
                    {attachments.map((f) => f.name).join(', ') || 'Written response'}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Returned for Revision Notice */}
          {viewState === 'returned' && (
            <section
              role="status"
              className="rounded-lg bg-surface-card border border-warning/60 p-5 flex items-start gap-3"
            >
              <span className="material-symbols-outlined text-[22px] text-warning shrink-0 mt-0.5" aria-hidden="true">
                rate_review
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-label text-label-lg text-on-surface">Returned for Revision</h3>
                <p className="font-body text-body-sm text-on-surface-muted">{assignment.revisionNote}</p>
              </div>
            </section>
          )}

          {/* Deadline Passed Notice */}
          {viewState === 'deadline-passed' && (
            <section
              role="alert"
              className="rounded-lg bg-surface-card border border-error/60 p-5 flex items-start gap-3"
            >
              <span className="material-symbols-outlined text-[22px] text-error shrink-0 mt-0.5" aria-hidden="true">
                lock_clock
              </span>
              <div className="flex flex-col gap-1">
                <h3 className="font-label text-label-lg text-on-surface">Submission Window Closed</h3>
                <p className="font-body text-body-sm text-on-surface-muted">
                  The submission deadline has passed. Contact your instructor if you require a late submission extension.
                </p>
              </div>
            </section>
          )}

          {/* Main Grid: Content (8 cols) + Right Details Sidebar (4 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-8 flex flex-col gap-6">
              {/* B. Assignment Overview */}
              <section
                aria-labelledby="overview-heading"
                className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4"
              >
                <h3 id="overview-heading" className="font-headline text-headline-sm text-on-surface-card">
                  Assignment Overview
                </h3>
                <p className="font-body text-body-md text-on-surface-muted text-pretty">
                  {assignment.overview}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-outline-subtle">
                  <div>
                    <h4 className="font-label text-label-lg text-on-surface mb-1">Required Deliverables</h4>
                    <ul className="list-disc pl-5 font-body text-body-sm text-on-surface-muted flex flex-col gap-1">
                      {assignment.deliverables.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4 className="font-label text-label-lg text-on-surface mb-1">Formatting &amp; Limits</h4>
                    <ul className="list-disc pl-5 font-body text-body-sm text-on-surface-muted flex flex-col gap-1">
                      {assignment.formattingLimits.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </section>

              {/* C. Preparation Checklist */}
              <section
                aria-labelledby="checklist-heading"
                className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-3"
              >
                <h3 id="checklist-heading" className="font-title text-title-md text-on-surface-card">
                  Preparation Checklist
                </h3>
                <div className="flex flex-col gap-2">
                  {checklist.map((item) => (
                    <label
                      key={item.id}
                      className="flex items-center gap-3 font-body text-body-sm text-on-surface cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={item.checked}
                        onChange={() => handleToggleChecklist(item.id)}
                        className="w-4 h-4 rounded-sm text-primary bg-surface-elevated border-outline focus:ring-primary cursor-pointer"
                      />
                      <span className={item.checked ? 'text-on-surface' : 'text-on-surface-muted'}>
                        {item.label}
                      </span>
                    </label>
                  ))}
                </div>
              </section>

              {/* D. Submission Workspace */}
              <section
                id="submission-editor-section"
                aria-labelledby="submission-heading"
                className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 id="submission-heading" className="font-headline text-headline-sm text-on-surface-card">
                    Upload Your Assignment
                  </h3>
                  <span
                    className={`font-label text-label-md ${
                      draftSaved ? 'text-secondary' : 'text-warning'
                    }`}
                  >
                    {draftSaved ? 'Draft saved' : 'Unsaved changes'}
                  </span>
                </div>

                {/* Upload Error Alert */}
                {viewState === 'upload-error' && (
                  <div
                    role="alert"
                    className="rounded-md bg-surface-elevated border border-error p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-[20px] text-error shrink-0" aria-hidden="true">
                        error
                      </span>
                      <p className="font-body text-body-sm text-on-surface">{uploadErrorMessage}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleStateSwitch('in-progress')}
                      className="px-3 py-1 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md cursor-pointer whitespace-nowrap"
                    >
                      Retry
                    </button>
                  </div>
                )}

                {/* Drag-and-Drop File Upload */}
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (viewState !== 'deadline-passed') setIsDragOver(true);
                  }}
                  onDragLeave={() => setIsDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragOver(false);
                    handleIncomingFiles(e.dataTransfer.files);
                  }}
                  className={`rounded-lg border-2 border-dashed p-6 text-center flex flex-col items-center gap-3 transition-colors duration-150 ${
                    isDragOver
                      ? 'border-primary bg-primary/10'
                      : 'border-outline hover:border-primary bg-surface-elevated/60'
                  } ${viewState === 'deadline-passed' ? 'opacity-60' : ''}`}
                >
                  <div className="w-12 h-12 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
                    <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                      cloud_upload
                    </span>
                  </div>
                  <div className="flex flex-col gap-1">
                    <p className="font-label text-label-lg text-on-surface">Drag and drop your files here</p>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      or browse files from your device. PDF, DOC, DOCX, PPTX, XLSX, ZIP (Max {assignment.maxFileSizeMb} MB)
                    </p>
                  </div>
                  <label
                    className={`px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors duration-150 ${
                      viewState === 'deadline-passed'
                        ? 'opacity-50 pointer-events-none'
                        : 'cursor-pointer'
                    }`}
                  >
                    <span>Browse Files</span>
                    <input
                      type="file"
                      multiple
                      disabled={viewState === 'deadline-passed'}
                      accept=".pdf,.doc,.docx,.pptx,.xlsx,.zip"
                      onChange={(e) => {
                        handleIncomingFiles(e.target.files);
                        e.target.value = '';
                      }}
                      className="sr-only"
                    />
                  </label>
                </div>

                {/* Uploaded File List */}
                {attachments.length > 0 ? (
                  <div className="flex flex-col gap-2.5">
                    {attachments.map((file) => (
                      <div
                        key={file.id}
                        className="p-3.5 rounded-md bg-surface-elevated border border-outline-subtle flex flex-wrap items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className="material-symbols-outlined text-[22px] text-secondary shrink-0"
                            aria-hidden="true"
                          >
                            {file.extension === 'PDF' ? 'picture_as_pdf' : 'description'}
                          </span>
                          <div className="min-w-0">
                            <p className="font-label text-label-lg text-on-surface truncate">{file.name}</p>
                            <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                              {file.extension} · {file.sizeLabel} · {file.note}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={viewState === 'deadline-passed'}
                          aria-label={`Remove ${file.name}`}
                          onClick={() => handleRemoveAttachment(file.id, file.name)}
                          className="px-2.5 py-1 rounded-md text-error hover:bg-surface-card font-label text-label-md cursor-pointer disabled:opacity-50"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-md bg-surface-elevated/50 border border-outline-subtle text-center">
                    <p className="font-body text-body-sm text-on-surface-muted">
                      No files attached yet. Drag files above or enter a written response below.
                    </p>
                  </div>
                )}

                {/* Option 2: Text Submission */}
                <div className="flex flex-col gap-2.5 pt-4 border-t border-outline-subtle">
                  <div className="flex items-center justify-between gap-2">
                    <label htmlFor="written-response" className="font-label text-label-lg text-on-surface">
                      Write Your Response
                    </label>
                    <span className="font-label text-label-md text-on-surface-muted tabular-nums">
                      {wordCount} {wordCount === 1 ? 'word' : 'words'}
                    </span>
                  </div>
                  <textarea
                    id="written-response"
                    rows={5}
                    disabled={viewState === 'deadline-passed'}
                    value={responseText}
                    onChange={(e) => {
                      setResponseText(e.target.value);
                      setDraftSaved(false);
                    }}
                    placeholder="Add implementation notes, summary commentary, or links for your instructor..."
                    className="w-full rounded-md bg-surface-elevated border border-outline p-3.5 text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm disabled:opacity-60"
                  />
                </div>

                {/* Submission Actions */}
                <div className="pt-4 border-t border-outline-subtle flex flex-wrap items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={viewState === 'deadline-passed'}
                    onClick={handleSaveDraft}
                    className="px-4 py-2 rounded-md bg-surface-elevated border border-outline hover:border-primary text-on-surface font-label text-label-lg cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    Save Draft
                  </button>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmModalOpen(true)}
                      className="px-4 py-2 rounded-md bg-surface-elevated border border-outline hover:border-secondary text-on-surface font-label text-label-lg cursor-pointer whitespace-nowrap"
                    >
                      Preview Submission
                    </button>
                    <button
                      type="button"
                      disabled={!submitGate.allowed}
                      onClick={() => setConfirmModalOpen(true)}
                      className="px-5 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-lg cursor-pointer transition-colors duration-150 disabled:opacity-50 whitespace-nowrap"
                    >
                      Submit Assignment
                    </button>
                  </div>
                </div>
              </section>

              {/* E. Submission History */}
              <section
                aria-labelledby="history-heading"
                className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4"
              >
                <h3 id="history-heading" className="font-title text-title-md text-on-surface-card">
                  Submission History
                </h3>
                <div className="overflow-x-auto rounded-md border border-outline-subtle">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-surface-elevated border-b border-outline">
                      <tr>
                        <th className="px-4 py-2.5 font-label text-label-md text-on-surface">Attempt</th>
                        <th className="px-4 py-2.5 font-label text-label-md text-on-surface">Submitted On</th>
                        <th className="px-4 py-2.5 font-label text-label-md text-on-surface">Files</th>
                        <th className="px-4 py-2.5 font-label text-label-md text-on-surface">Status</th>
                        <th className="px-4 py-2.5 font-label text-label-md text-on-surface">Grade</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-subtle font-body text-body-sm">
                      {history.map((entry) => {
                        const statusColor =
                          entry.statusTone === 'success'
                            ? 'text-success'
                            : entry.statusTone === 'warning'
                            ? 'text-warning'
                            : entry.statusTone === 'highlight'
                            ? 'text-highlight'
                            : 'text-secondary';
                        return (
                          <tr key={entry.id}>
                            <td className="px-4 py-3 text-on-surface-muted tabular-nums whitespace-nowrap">
                              {entry.attemptLabel}
                            </td>
                            <td className="px-4 py-3 text-on-surface-muted tabular-nums whitespace-nowrap">
                              {entry.submittedOn}
                            </td>
                            <td className="px-4 py-3 text-on-surface">{entry.filesLabel}</td>
                            <td className={`px-4 py-3 font-medium whitespace-nowrap ${statusColor}`}>
                              {entry.statusLabel}
                            </td>
                            <td className="px-4 py-3 text-on-surface-muted tabular-nums whitespace-nowrap">
                              {entry.gradeLabel}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* F. Evaluation & Feedback */}
              <section
                aria-labelledby="feedback-heading"
                className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-3"
              >
                <h3 id="feedback-heading" className="font-title text-title-md text-on-surface-card">
                  Evaluation &amp; Instructor Feedback
                </h3>
                <div className="p-4 rounded-md bg-surface-elevated border border-outline-subtle flex items-start gap-3">
                  <span
                    className="material-symbols-outlined text-[20px] text-secondary shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    {evalFeedback.icon}
                  </span>
                  <div>
                    <p className="font-label text-label-lg text-on-surface">{evalFeedback.title}</p>
                    <p className="font-body text-body-sm text-on-surface-muted">{evalFeedback.body}</p>
                  </div>
                </div>
              </section>
            </div>

            {/* Right Contextual Sidebar */}
            <AssignmentSidebarDetails
              remainingTimeLabel={assignment.remainingTimeLabel}
              attemptsRemaining={attemptsRemaining}
              maxAttempts={assignment.maxAttempts}
              maxFileSizeMb={assignment.maxFileSizeMb}
              viewState={viewState}
              progress={progress}
            />
          </div>
        </main>
      </div>

      <AssignmentConfirmModal
        open={confirmModalOpen}
        assignmentTitle={`${assignment.code} — ${assignment.title}`}
        attachments={attachments}
        responseText={responseText}
        isSubmitting={isSubmitting}
        canConfirm={submitGate.allowed}
        blockReason={submitGate.reason}
        onClose={() => setConfirmModalOpen(false)}
        onConfirmSubmit={() => void handleConfirmSubmission()}
      />

      <AiCopilotModal open={aiModalOpen} onClose={() => setAiModalOpen(false)} />
      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
