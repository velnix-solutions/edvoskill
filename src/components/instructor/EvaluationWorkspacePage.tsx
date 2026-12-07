import React, { useEffect, useMemo, useState } from 'react';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import {
  INITIAL_INSTRUCTOR_DASHBOARD,
  INSTRUCTOR_NAV_ITEMS,
  canAccessInstructorDashboard,
} from '../../data/instructorDashboardData';
import {
  EVALUATION_ASSIGNMENTS,
  EVALUATION_COURSES,
  applyEvaluationAction,
  cloneEvaluationQueue,
  computeEvaluationOverviewMetrics,
  computeRubricTotals,
  filterAndSortEvaluationQueue,
} from '../../data/evaluationWorkspaceData';
import { getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  AppRoute,
  EvaluationQueueItem,
  EvaluationRubricCriterion,
  EvaluationSortOption,
  EvaluationSubmissionStatus,
  EvaluationWorkspaceViewState,
  InstructorNavId,
  UserSession,
} from '../../types/edvoskill';
import { FinalizeEvaluationModal, ReturnRevisionModal } from './EvaluationWorkspaceModals';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ER';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] || ''}${parts[parts.length - 1][0] || ''}`.toUpperCase();
}

interface EvaluationWorkspacePageProps {
  session: UserSession | null;
  authToken: string | null;
  onNavigate: (route: AppRoute) => void;
  onOpenCourseBuilder: (courseId?: string) => void;
  onOpenStudents: (courseFilter?: string) => void;
  onSignOut: () => void;
}

const WORKSPACE_STATES: { id: EvaluationWorkspaceViewState; label: string }[] = [
  { id: 'queue', label: 'Submission Queue' },
  { id: 'review', label: '3-Panel Review' },
  { id: 'empty', label: 'No Submissions' },
  { id: 'loading', label: 'Loading' },
  { id: 'error', label: 'Network Error' },
  { id: 'denied', label: 'Permission Denied' },
];

export const EvaluationWorkspacePage: React.FC<EvaluationWorkspacePageProps> = ({
  session,
  authToken,
  onNavigate,
  onOpenCourseBuilder,
  onOpenStudents,
  onSignOut,
}) => {
  const hasAccess = canAccessInstructorDashboard(session);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [viewState, setViewState] = useState<EvaluationWorkspaceViewState>('queue');
  const [queue, setQueue] = useState<EvaluationQueueItem[]>(() => cloneEvaluationQueue());

  // Queue filters
  const [activeTab, setActiveTab] = useState<'all' | EvaluationSubmissionStatus>('all');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [assignmentFilter, setAssignmentFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<EvaluationSortOption>('submitted-desc');

  // Active 3-panel review state
  const [selectedSubId, setSelectedSubId] = useState<string>('SUB-01');
  const [viewerMode, setViewerMode] = useState<'pdf' | 'text' | 'unsupported'>('pdf');
  const [zoomPct, setZoomPct] = useState<number>(100);
  const [feedbackTab, setFeedbackTab] = useState<'student' | 'private'>('student');
  const [draftRubric, setDraftRubric] = useState<EvaluationRubricCriterion[]>(() =>
    INITIAL_RUBRIC_FALLBACK()
  );
  const [draftStudentFeedback, setDraftStudentFeedback] = useState('');
  const [draftPrivateNotes, setDraftPrivateNotes] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSavingAction, setIsSavingAction] = useState(false);

  // Modals & notifications
  const [finalizeOpen, setFinalizeOpen] = useState(false);
  const [revisionOpen, setRevisionOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; icon: string } | null>(null);
  const [announcerMsg, setAnnouncerMsg] = useState('');

  function INITIAL_RUBRIC_FALLBACK(): EvaluationRubricCriterion[] {
    return cloneEvaluationQueue()[0]?.rubricCriteria || [];
  }

  // Load persisted instructor evaluation queue when authenticated
  useEffect(() => {
    if (!authToken || !hasAccess) return;
    let cancelled = false;
    fetch('/api/instructor/evaluations', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { submissions?: EvaluationQueueItem[] } | null) => {
        if (!cancelled && data?.submissions && data.submissions.length > 0) {
          setQueue(data.submissions);
        }
      })
      .catch(() => {
        // Keep seeded queue offline/fallback
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, hasAccess]);

  const selectedIndex = useMemo(() => {
    const idx = queue.findIndex((item) => item.id === selectedSubId);
    return idx >= 0 ? idx : 0;
  }, [queue, selectedSubId]);

  const activeSubmission = queue[selectedIndex] || queue[0];

  // Hydrate working editor buffers when active submission changes
  useEffect(() => {
    if (!activeSubmission) return;
    setDraftRubric(activeSubmission.rubricCriteria.map((c) => ({ ...c })));
    setDraftStudentFeedback(activeSubmission.studentFeedback);
    setDraftPrivateNotes(activeSubmission.privateNotes);
    setHasUnsavedChanges(false);
  }, [activeSubmission?.id]);

  const metrics = useMemo(() => computeEvaluationOverviewMetrics(queue), [queue]);

  const filteredQueue = useMemo(() => {
    if (viewState === 'empty') return [];
    return filterAndSortEvaluationQueue(queue, {
      tab: activeTab,
      course: courseFilter,
      assignment: assignmentFilter,
      query: searchQuery,
      sortBy,
    });
  }, [queue, viewState, activeTab, courseFilter, assignmentFilter, searchQuery, sortBy]);

  const rubricTotals = useMemo(() => computeRubricTotals(draftRubric), [draftRubric]);

  // Strict Instructor RBAC gate
  if (!hasAccess) {
    return (
      <div className="min-h-screen bg-background text-on-background flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-lg bg-surface-card border border-outline p-8 flex flex-col items-center text-center gap-5 shadow-2xl">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2.5 cursor-pointer"
          >
            <AuthBrandLogo />
            <span className="font-headline text-headline-sm text-on-surface">EdvoSkill</span>
          </button>

          <div className="w-14 h-14 rounded-full bg-primary-container border border-primary/50 flex items-center justify-center text-highlight">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              lock
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="font-headline text-headline-md text-on-surface">
              Instructor Access Required
            </h1>
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              {session
                ? `You are currently signed in as ${session.name} (${session.role}). Switch to an Instructor account to review submissions and release evaluations.`
                : 'Sign in with an Instructor account to grade student submissions in Evaluation Workspace.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            {session ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    onNavigate('/login');
                  }}
                  className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Switch to Instructor Login
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/dashboard')}
                  className="px-5 py-2.5 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Return to {getPortalBreadcrumbLabel(session.role)}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('/login')}
                  className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Instructor Sign In
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/signup')}
                  className="px-5 py-2.5 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Create Instructor Account
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  }

  const instructorName = session?.name || 'Dr. Elena Ross';
  const instructorInitials = getInitials(instructorName);
  const shortHeaderName = instructorName.startsWith('Dr.')
    ? `Dr. ${instructorName.split(/\s+/).slice(-1)[0]}`
    : instructorName.split(/\s+/)[0] || 'Instructor';
  const unreadNotifCount = INITIAL_INSTRUCTOR_DASHBOARD.notifications.filter((n) => n.unread).length;

  const notify = (message: string, icon = 'check_circle') => {
    setToast({ message, icon });
    setAnnouncerMsg(message);
  };

  const handleSelectNav = (navId: InstructorNavId) => {
    setMobileSidebarOpen(false);
    if (navId === 'evaluation') {
      setViewState('queue');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (navId === 'course-builder') {
      onOpenCourseBuilder('inst-ts-system-design');
    } else if (navId === 'students') {
      onOpenStudents('all');
    } else if (navId === 'assessment-builder') {
      onNavigate('/assessment-builder');
    } else if (navId === 'assignments') {
      onNavigate('/instructor-assignments');
    } else if (navId === 'analytics') {
      onNavigate('/instructor-analytics');
    } else if (navId === 'live-classes') {
      onNavigate('/live-class-management');
    } else {
      onNavigate('/instructor-dashboard');
    }
  };

  const handleOpenReview = (submissionId: string) => {
    setSelectedSubId(submissionId);
    setViewerMode('pdf');
    setZoomPct(100);
    setViewState('review');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleResetFilters = () => {
    setActiveTab('all');
    setCourseFilter('all');
    setAssignmentFilter('all');
    setSearchQuery('');
    setSortBy('submitted-desc');
    if (viewState === 'empty') setViewState('queue');
  };

  const handleDownloadSubmission = () => {
    if (!activeSubmission) return;
    const bundleContent = [
      `EdvoSkill Authorized Submission Package`,
      `Student: ${activeSubmission.studentName} (${activeSubmission.studentId})`,
      `Course: ${activeSubmission.course}`,
      `Assignment: ${activeSubmission.assignment}`,
      `Submitted: ${activeSubmission.submittedLabel}`,
      ``,
      `--- ${activeSubmission.pdfFileName} ---`,
      activeSubmission.pdfTitle,
      activeSubmission.pdfSummary,
      ``,
      `--- ${activeSubmission.codeReflectionTitle} ---`,
      activeSubmission.codeReflectionText,
      activeSubmission.codeSnippet,
      ``,
      `Binary Package Reference: ${activeSubmission.archiveFileName}`,
    ].join('\n');

    const blob = new Blob([bundleContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${activeSubmission.studentId.toLowerCase()}-${activeSubmission.pdfFileName.replace(/\.pdf$/i, '')}-package.txt`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    notify('Authorized submission package download initiated.', 'download_done');
  };

  const submitEvaluationAction = async (
    action: 'save-draft' | 'finalize' | 'return-revision',
    revisionNote?: string
  ) => {
    if (!activeSubmission || rubricTotals.hasError) return;
    setIsSavingAction(true);
    let syncedFromServer = false;

    if (authToken) {
      try {
        const res = await fetch(
          `/api/instructor/evaluations/${encodeURIComponent(activeSubmission.id)}`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              action,
              rubricCriteria: draftRubric,
              studentFeedback: draftStudentFeedback,
              privateNotes: draftPrivateNotes,
              revisionNote,
            }),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as { submissions?: EvaluationQueueItem[] };
          if (Array.isArray(data.submissions)) {
            setQueue(data.submissions);
            syncedFromServer = true;
          }
        }
      } catch {
        // Fallback locally
      }
    }

    if (!syncedFromServer) {
      setQueue((prev) =>
        applyEvaluationAction(prev, activeSubmission.id, action, {
          rubricCriteria: draftRubric,
          studentFeedback: draftStudentFeedback,
          privateNotes: draftPrivateNotes,
          revisionNote,
          instructorName,
        })
      );
    }

    setIsSavingAction(false);
    setHasUnsavedChanges(false);

    if (action === 'save-draft') {
      notify('Evaluation draft saved without releasing results.', 'save');
    } else if (action === 'return-revision') {
      setRevisionOpen(false);
      notify(`Submission from ${activeSubmission.studentName} returned for revision.`, 'assignment_return');
    } else {
      setFinalizeOpen(false);
      notify(
        `Evaluation finalized (${rubricTotals.totalScore} / ${rubricTotals.maxTotal}) and released to ${activeSubmission.studentName}.`,
        'verified'
      );
    }
  };

  const renderStatusBadge = (status: EvaluationSubmissionStatus) => {
    if (status === 'Evaluated') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm whitespace-nowrap">
          Evaluated
        </span>
      );
    }
    if (status === 'In Progress') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-secondary/15 text-secondary font-label text-label-sm whitespace-nowrap">
          In Progress
        </span>
      );
    }
    if (status === 'Returned for Revision') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-warning/15 text-warning font-label text-label-sm whitespace-nowrap">
          Returned
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface-elevated text-highlight border border-outline font-label text-label-sm whitespace-nowrap">
        Pending Review
      </span>
    );
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row overflow-x-hidden bg-background text-on-background">
      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Instructor Portal Navigation Sidebar */}
      <aside
        aria-label="Instructor portal navigation"
        className={`fixed inset-y-0 left-0 z-50 lg:static min-h-screen bg-surface border-r border-outline flex flex-col justify-between transition-all duration-200 shrink-0 ${
          sidebarCollapsed ? 'lg:w-20' : 'w-64'
        } ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col gap-5 p-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-subtle">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-2.5 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-md cursor-pointer"
            >
              <AuthBrandLogo />
              {!sidebarCollapsed && (
                <div className="flex flex-col text-left">
                  <span className="font-headline text-headline-sm text-on-surface leading-none">
                    EdvoSkill
                  </span>
                  <span className="font-label text-label-md text-on-surface-muted mt-0.5">
                    Instructor Portal
                  </span>
                </div>
              )}
            </button>
            <button
              type="button"
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {sidebarCollapsed ? 'chevron_right' : 'chevron_left'}
              </span>
            </button>
            <button
              type="button"
              aria-label="Close navigation menu"
              onClick={() => setMobileSidebarOpen(false)}
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <nav aria-label="Instructor main menu" className="flex flex-col gap-1">
            {INSTRUCTOR_NAV_ITEMS.map((item) => {
              const active = item.id === 'evaluation';
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleSelectNav(item.id)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-lg text-left transition-colors duration-150 cursor-pointer ${
                    active
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-muted hover:text-on-surface hover:bg-surface-card'
                  }`}
                >
                  <span className="material-symbols-outlined text-[20px] shrink-0" aria-hidden="true">
                    {item.icon}
                  </span>
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>

          <div className="pt-3 border-t border-outline-subtle flex flex-col gap-1">
            <button
              type="button"
              onClick={() => onNavigate('/notifications')}
              className="flex items-center justify-between gap-2 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card font-label text-label-md cursor-pointer"
            >
              <span className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                  notifications
                </span>
                {!sidebarCollapsed && <span>Notifications</span>}
              </span>
              {!sidebarCollapsed && unreadNotifCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-primary/20 text-highlight font-label text-label-sm tabular-nums">
                  {unreadNotifCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() =>
                notify('Use rubric sliders/inputs and Student Feedback tabs to release grades.', 'help')
              }
              className="flex items-center gap-3 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card font-label text-label-md text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                help
              </span>
              {!sidebarCollapsed && <span>Help &amp; Support</span>}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/settings')}
              className="flex items-center gap-3 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card font-label text-label-md text-left cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                settings
              </span>
              {!sidebarCollapsed && <span>Profile &amp; Settings</span>}
            </button>
          </div>
        </div>

        <div className="p-4 border-t border-outline-subtle flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <span className="w-9 h-9 rounded-full bg-primary/20 border border-primary/50 text-on-surface font-label text-label-md flex items-center justify-center shrink-0">
              {instructorInitials}
            </span>
            {!sidebarCollapsed && (
              <div className="overflow-hidden">
                <p className="font-label text-label-lg text-on-surface truncate">{instructorName}</p>
                <p className="font-body text-body-sm text-on-surface-muted">Instructor</p>
              </div>
            )}
          </div>
          {!sidebarCollapsed && (
            <button
              type="button"
              title="Sign Out"
              aria-label="Sign Out"
              onClick={() => {
                onSignOut();
                onNavigate('/login');
              }}
              className="inline-flex items-center justify-center w-8 h-8 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                logout
              </span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 bg-background/95 border-b border-outline px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation menu"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                menu
              </span>
            </button>
            <div>
              <nav aria-label="Breadcrumb" className="font-label text-label-md text-on-surface-muted">
                <button
                  type="button"
                  onClick={() => onNavigate('/instructor-dashboard')}
                  className="hover:text-on-surface cursor-pointer"
                >
                  Instructor Portal
                </button>
                <span aria-hidden="true"> / </span>
                <span className="text-highlight">Evaluation Workspace</span>
              </nav>
              <p className="font-headline text-headline-sm text-on-background">
                Evaluation Workspace
              </p>
            </div>
          </div>

          <div className="relative basis-full md:basis-auto md:flex-1 max-w-none md:max-w-md order-3 md:order-2">
            <label htmlFor="header-search" className="sr-only">
              Global search
            </label>
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id="header-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student or assignment..."
              className="w-full pl-10 pr-4 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
            />
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 order-2 md:order-3">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => onNavigate('/notifications')}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                notifications
              </span>
            </button>
            <button
              type="button"
              aria-label="Help"
              onClick={() =>
                notify(
                  'Select any queue item to open the 3-panel grading studio with rubric scoring and AI drafts.',
                  'help'
                )
              }
              className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                help
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/settings')}
              aria-label="Instructor profile"
              className="inline-flex items-center gap-2 p-1 sm:pr-2.5 rounded-full bg-surface-card border border-outline hover:bg-surface-elevated cursor-pointer"
            >
              <span className="w-8 h-8 rounded-full bg-primary/20 border border-primary/40 text-on-surface font-label text-label-sm flex items-center justify-center">
                {instructorInitials}
              </span>
              <span className="hidden sm:inline font-label text-label-md text-on-surface whitespace-nowrap">
                {shortHeaderName}
              </span>
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 2xl:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto">
          <div aria-live="polite" className="sr-only">
            {announcerMsg}
          </div>

          {/* Workspace State Bar */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-muted">
              Workspace Mode:
            </span>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Preview evaluation workspace states"
            >
              {WORKSPACE_STATES.map((item) => {
                const active = viewState === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setViewState(item.id)}
                    className={
                      active
                        ? 'px-2.5 py-1 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer'
                        : 'px-2.5 py-1 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer'
                    }
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toast Feedback Banner */}
          {toast && (
            <div
              role="status"
              className="rounded-md bg-surface-elevated border border-secondary/50 px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="material-symbols-outlined text-[20px] text-secondary"
                  aria-hidden="true"
                >
                  {toast.icon}
                </span>
                <p className="font-body text-body-sm text-on-surface">{toast.message}</p>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setToast(null)}
                className="text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          )}

          {/* LOADING STATE */}
          {viewState === 'loading' && (
            <section
              className="flex flex-col gap-6"
              aria-label="Loading evaluation workspace"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((k) => (
                  <div key={k} className="h-24 rounded-lg bg-surface-card border border-outline" />
                ))}
              </div>
              <div className="h-80 rounded-lg bg-surface-card border border-outline" />
            </section>
          )}

          {/* ERROR STATE */}
          {viewState === 'error' && (
            <section className="rounded-lg bg-surface-card border border-error/60 p-10 text-center flex flex-col items-center gap-4">
              <span
                className="material-symbols-outlined text-[40px] text-error"
                aria-hidden="true"
              >
                cloud_off
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Submissions
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                We could not retrieve student submission records right now. Please check your
                connection and retry.
              </p>
              <button
                type="button"
                onClick={() => setViewState('queue')}
                className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg cursor-pointer"
              >
                Retry
              </button>
            </section>
          )}

          {/* DENIED STATE */}
          {viewState === 'denied' && (
            <section className="rounded-lg bg-surface-card border border-warning/60 p-10 text-center flex flex-col items-center gap-4">
              <span
                className="material-symbols-outlined text-[40px] text-warning"
                aria-hidden="true"
              >
                lock
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Evaluation Access Restricted
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                You do not have grading permissions for this course section. Contact your academic
                administrator.
              </p>
              <button
                type="button"
                onClick={() => setViewState('queue')}
                className="px-5 py-2.5 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-lg cursor-pointer"
              >
                Return to Queue
              </button>
            </section>
          )}

          {/* ========================================================= */}
          {/* VIEW 1: SUBMISSION QUEUE & OVERVIEW                       */}
          {/* ========================================================= */}
          {(viewState === 'queue' || viewState === 'empty') && (
            <div className="flex flex-col gap-6">
              {/* Page Header */}
              <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex flex-col gap-1 min-w-0">
                  <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background text-balance">
                    Evaluation Workspace
                  </h1>
                  <p className="font-body text-body-md text-on-surface-muted text-pretty">
                    Review student submissions, assess performance, and provide meaningful feedback.
                  </p>
                </div>
                <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 shrink-0">
                  <div className="w-full sm:w-auto">
                    <label htmlFor="ew-course-select" className="sr-only">
                      Filter by course
                    </label>
                    <select
                      id="ew-course-select"
                      value={courseFilter}
                      onChange={(e) => setCourseFilter(e.target.value)}
                      className="w-full sm:w-44 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                    >
                      <option value="all">All Courses</option>
                      {EVALUATION_COURSES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="w-full sm:w-auto">
                    <label htmlFor="ew-assignment-select" className="sr-only">
                      Filter by assignment
                    </label>
                    <select
                      id="ew-assignment-select"
                      value={assignmentFilter}
                      onChange={(e) => setAssignmentFilter(e.target.value)}
                      className="w-full sm:w-52 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                    >
                      <option value="all">All Assignments</option>
                      {EVALUATION_ASSIGNMENTS.map((a) => (
                        <option key={a} value={a}>
                          {a}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </section>

              {/* Four Metric Cards */}
              <section
                aria-label="Evaluation overview metrics"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Pending Reviews
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-warning">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        pending_actions
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {viewState === 'empty' ? 0 : metrics.pendingOverviewTotal}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted">
                      Awaiting review
                    </span>
                  </div>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      In Progress
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-secondary">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        edit_document
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {viewState === 'empty' ? 0 : metrics.inProgressOverviewTotal}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted">
                      Drafts saved
                    </span>
                  </div>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Evaluated
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-success">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        task_alt
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {viewState === 'empty' ? 0 : metrics.evaluatedOverviewTotal}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted">
                      Finalized results
                    </span>
                  </div>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Avg. Evaluation Time
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-highlight">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        timer
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {metrics.avgTimeLabel}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted">
                      Per submission
                    </span>
                  </div>
                </article>
              </section>

              {/* Submission Queue Card */}
              <section className="rounded-lg bg-surface-card border border-outline flex flex-col">
                <div className="px-4 sm:px-6 pt-4 border-b border-outline flex items-center justify-between gap-4 overflow-x-auto">
                  <div
                    role="tablist"
                    aria-label="Submission queue status tabs"
                    className="flex items-center gap-2 min-w-max"
                  >
                    {(
                      [
                        { id: 'all', label: 'All Submissions', count: metrics.totalCount },
                        {
                          id: 'Pending Review',
                          label: 'Pending Review',
                          count: metrics.pendingCount,
                        },
                        {
                          id: 'In Progress',
                          label: 'In Progress',
                          count: metrics.inProgressCount,
                        },
                        { id: 'Evaluated', label: 'Evaluated', count: metrics.evaluatedCount },
                        {
                          id: 'Returned for Revision',
                          label: 'Returned for Revision',
                          count: metrics.returnedCount,
                        },
                      ] as const
                    ).map((tab) => {
                      const selected = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setActiveTab(tab.id)}
                          className={`px-3.5 py-2.5 border-b-2 font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-2 ${
                            selected
                              ? 'border-primary text-on-surface'
                              : 'border-transparent text-on-surface-muted hover:text-on-surface'
                          }`}
                        >
                          <span>{tab.label}</span>
                          <span className="px-2 py-0.5 rounded-full bg-surface-elevated text-on-surface-muted font-label text-label-sm tabular-nums">
                            {tab.count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Queue Filter Bar */}
                <div className="p-4 sm:px-6 border-b border-outline-subtle bg-surface/60 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 flex-1">
                    <div className="relative flex-1 min-w-[220px] max-w-sm">
                      <label htmlFor="ew-q-search" className="sr-only">
                        Search submissions
                      </label>
                      <span
                        className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      >
                        search
                      </span>
                      <input
                        id="ew-q-search"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by student or assignment..."
                        className="w-full pl-9 pr-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 font-body text-body-sm focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                      />
                    </div>
                    <div>
                      <label htmlFor="ew-q-sort" className="sr-only">
                        Sort submissions
                      </label>
                      <select
                        id="ew-q-sort"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as EvaluationSortOption)}
                        className="px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                      >
                        <option value="submitted-desc">Sort: Newest Submitted</option>
                        <option value="due-asc">Sort: Due Date</option>
                        <option value="status">Sort: Evaluation Status</option>
                      </select>
                    </div>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Showing {filteredQueue.length} of {queue.length} submissions
                  </p>
                </div>

                {filteredQueue.length === 0 ? (
                  <div className="p-12 text-center flex flex-col items-center gap-3">
                    <span className="w-12 h-12 rounded-full bg-surface-elevated border border-outline inline-flex items-center justify-center text-on-surface-muted">
                      <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                        inbox
                      </span>
                    </span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      No Submissions in Queue
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                      There are no student submissions matching the current filter criteria.
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Desktop Queue Table */}
                    <div className="hidden lg:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-outline bg-surface/40">
                            <th
                              scope="col"
                              className="py-3.5 pl-4 pr-2.5 2xl:px-5 font-label text-label-md text-on-surface-muted"
                            >
                              Student
                            </th>
                            <th
                              scope="col"
                              className="py-3.5 px-2.5 2xl:px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Assignment
                            </th>
                            <th
                              scope="col"
                              className="py-3.5 px-2.5 2xl:px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Submitted
                            </th>
                            <th
                              scope="col"
                              className="py-3.5 px-2.5 2xl:px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Due Date
                            </th>
                            <th
                              scope="col"
                              className="py-3.5 px-2.5 2xl:px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Status
                            </th>
                            <th
                              scope="col"
                              className="py-3.5 px-2.5 2xl:px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Marks
                            </th>
                            <th
                              scope="col"
                              className="py-3.5 pl-2 pr-4 2xl:px-5 text-right font-label text-label-md text-on-surface-muted"
                            >
                              Action
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-subtle">
                          {filteredQueue.map((item) => (
                            <tr key={item.id} className="hover:bg-surface/60 transition-colors">
                              <td className="py-3.5 pl-4 pr-2.5 2xl:px-5">
                                <div className="flex items-center gap-2.5">
                                  <span className="w-8 h-8 rounded-full bg-primary/20 border border-primary/40 text-highlight font-label text-label-sm inline-flex items-center justify-center shrink-0">
                                    {item.initials}
                                  </span>
                                  <div className="min-w-0">
                                    <p className="font-label text-label-md text-on-surface whitespace-nowrap">
                                      {item.studentName}
                                    </p>
                                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                                      {item.studentId}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-2.5 2xl:px-4 max-w-[230px]">
                                <p className="font-label text-label-md text-on-surface leading-snug">
                                  {item.assignment}
                                </p>
                                <p className="font-body text-body-sm text-on-surface-muted line-clamp-1">
                                  {item.course}
                                </p>
                              </td>
                              <td className="py-3.5 px-2.5 2xl:px-4 font-body text-body-sm text-on-surface tabular-nums whitespace-nowrap">
                                {item.submittedLabel}
                              </td>
                              <td className="py-3.5 px-2.5 2xl:px-4 font-body text-body-sm text-on-surface-muted tabular-nums whitespace-nowrap">
                                {item.dueLabel}
                              </td>
                              <td className="py-3.5 px-2.5 2xl:px-4">
                                {renderStatusBadge(item.status)}
                              </td>
                              <td className="py-3.5 px-2.5 2xl:px-4 font-label text-label-md text-on-surface tabular-nums whitespace-nowrap">
                                {item.marksLabel}
                              </td>
                              <td className="py-3.5 pl-2 pr-4 2xl:px-5 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleOpenReview(item.id)}
                                  className="whitespace-nowrap shrink-0 px-3 py-1.5 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md cursor-pointer"
                                >
                                  Review Submission
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile / Tablet Queue Cards */}
                    <div className="lg:hidden p-4 flex flex-col gap-3">
                      {filteredQueue.map((item) => (
                        <article
                          key={item.id}
                          className="rounded-md bg-surface border border-outline p-4 flex flex-col gap-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-label text-label-lg text-on-surface">
                                {item.studentName}
                              </p>
                              <p className="font-body text-body-sm text-on-surface-muted">
                                {item.assignment}
                              </p>
                            </div>
                            {renderStatusBadge(item.status)}
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-outline-subtle gap-2">
                            <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                              {item.submittedLabel}
                              {item.marksLabel !== '—' ? ` · ${item.marksLabel}` : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenReview(item.id)}
                              className="px-3 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Review
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </>
                )}
              </section>
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 2: 3-PANEL EVALUATION REVIEW WORKSPACE               */}
          {/* ========================================================= */}
          {viewState === 'review' && activeSubmission && (
            <section aria-label="Submission evaluation studio" className="flex flex-col gap-5">
              {/* Top Studio Bar */}
              <div className="rounded-lg bg-surface-card border border-outline px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setViewState('queue')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>Back to Queue</span>
                  </button>
                  {hasUnsavedChanges && (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning/15 text-warning font-label text-label-sm whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-warning" aria-hidden="true" />
                      Unsaved changes
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const prevIdx = (selectedIndex - 1 + queue.length) % queue.length;
                      setSelectedSubId(queue[prevIdx].id);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      chevron_left
                    </span>
                    <span>Previous</span>
                  </button>
                  <span className="font-label text-label-md text-on-surface-muted tabular-nums px-2 whitespace-nowrap">
                    {selectedIndex + 1} of {queue.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const nextIdx = (selectedIndex + 1) % queue.length;
                      setSelectedSubId(queue[nextIdx].id);
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md cursor-pointer"
                  >
                    <span>Next</span>
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      chevron_right
                    </span>
                  </button>
                </div>
              </div>

              {/* Three-Panel Desktop Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* PANEL A: Student & Submission Info + History (3 cols) */}
                <aside className="xl:col-span-3 flex flex-col gap-4">
                  <section className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-4">
                    <div className="flex items-center gap-3 pb-3 border-b border-outline-subtle">
                      <span className="w-11 h-11 rounded-full bg-primary/20 border border-primary/50 text-highlight font-label text-label-lg inline-flex items-center justify-center shrink-0">
                        {activeSubmission.initials}
                      </span>
                      <div className="min-w-0">
                        <h2 className="font-headline text-title-md text-on-surface truncate">
                          {activeSubmission.studentName}
                        </h2>
                        <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                          {activeSubmission.studentId}
                        </p>
                      </div>
                    </div>

                    <dl className="flex flex-col gap-2.5 text-body-sm">
                      <div>
                        <dt className="text-on-surface-muted font-label text-label-sm">Course</dt>
                        <dd className="text-on-surface font-label text-label-md">
                          {activeSubmission.course}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-on-surface-muted font-label text-label-sm">
                          Assignment
                        </dt>
                        <dd className="text-on-surface font-label text-label-md">
                          {activeSubmission.assignment}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-on-surface-muted">Submitted</dt>
                        <dd className="text-on-surface tabular-nums">
                          {activeSubmission.submittedLabel}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-on-surface-muted">Due Date</dt>
                        <dd className="text-on-surface tabular-nums">
                          {activeSubmission.dueLabel}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt className="text-on-surface-muted">Status</dt>
                        <dd>{renderStatusBadge(activeSubmission.status)}</dd>
                      </div>
                    </dl>
                  </section>

                  {/* Evaluation & Submission History */}
                  <section className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-3">
                    <h3 className="font-headline text-title-md text-on-surface">
                      Evaluation History
                    </h3>
                    <div className="flex flex-col gap-2.5">
                      {activeSubmission.history.map((entry, idx) => (
                        <div
                          key={entry.id}
                          className="p-3 rounded-md bg-surface border border-outline-subtle flex flex-col gap-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`font-label text-label-md ${
                                idx === 0 ? 'text-on-surface' : 'text-on-surface-muted'
                              }`}
                            >
                              {entry.label}
                            </span>
                            <span
                              className={`font-label text-label-sm tabular-nums ${
                                idx === 0 ? 'text-secondary' : 'text-on-surface-muted'
                              }`}
                            >
                              {entry.badgeText}
                            </span>
                          </div>
                          <p className="font-body text-body-sm text-on-surface-muted">
                            {entry.note}
                          </p>
                        </div>
                      ))}
                    </div>
                  </section>
                </aside>

                {/* PANEL B: Submission Viewer (5 cols) */}
                <section className="xl:col-span-5 rounded-lg bg-surface-card border border-outline flex flex-col overflow-hidden">
                  {/* Viewer Format Switcher & Controls */}
                  <div className="p-3 border-b border-outline bg-surface flex flex-wrap items-center justify-between gap-2">
                    <div
                      className="flex items-center gap-1"
                      role="tablist"
                      aria-label="Submission file format preview"
                    >
                      {(
                        [
                          { id: 'pdf', label: 'PDF' },
                          { id: 'text', label: 'Text & Code' },
                          { id: 'unsupported', label: 'Archive (.bin)' },
                        ] as const
                      ).map((tab) => {
                        const selected = viewerMode === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            onClick={() => setViewerMode(tab.id)}
                            className={
                              selected
                                ? 'px-2.5 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer'
                                : 'px-2.5 py-1.5 rounded-md bg-surface-card text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer'
                            }
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label="Zoom out"
                        onClick={() => setZoomPct((z) => Math.max(70, z - 10))}
                        className="w-8 h-8 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface inline-flex items-center justify-center cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          zoom_out
                        </span>
                      </button>
                      <span className="font-label text-label-sm text-on-surface tabular-nums px-1">
                        {zoomPct}%
                      </span>
                      <button
                        type="button"
                        aria-label="Zoom in"
                        onClick={() => setZoomPct((z) => Math.min(150, z + 10))}
                        className="w-8 h-8 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface inline-flex items-center justify-center cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          zoom_in
                        </span>
                      </button>
                      <button
                        type="button"
                        aria-label="Download authorized submission"
                        onClick={handleDownloadSubmission}
                        className="w-8 h-8 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface inline-flex items-center justify-center cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          download
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* PDF Preview Surface */}
                  {viewerMode === 'pdf' && (
                    <div className="p-5 bg-background/60 flex flex-col gap-4 min-h-[520px] overflow-auto">
                      <div
                        className="rounded-md bg-surface border border-outline p-6 flex flex-col gap-4 origin-top transition-transform"
                        style={{
                          transform: `scale(${zoomPct / 100})`,
                        }}
                      >
                        <div className="flex items-center justify-between border-b border-outline-subtle pb-3 gap-2">
                          <div className="min-w-0">
                            <p className="font-label text-label-sm text-secondary truncate">
                              {activeSubmission.pdfFileName}
                            </p>
                            <h3 className="font-headline text-headline-sm text-on-surface mt-0.5">
                              {activeSubmission.pdfTitle}
                            </h3>
                          </div>
                          <span className="font-label text-label-sm text-on-surface-muted tabular-nums shrink-0">
                            Page 1 / 4
                          </span>
                        </div>
                        <p className="font-body text-body-sm text-on-surface-muted leading-relaxed">
                          {activeSubmission.pdfSummary}
                        </p>
                        <div className="p-3.5 rounded-md bg-surface-card border border-outline-subtle">
                          <p className="font-label text-label-md text-on-surface mb-2">
                            Fault-Injection Benchmark Results
                          </p>
                          <div className="grid grid-cols-3 gap-2 font-body text-body-sm">
                            <div className="text-on-surface-muted">Scenario</div>
                            <div className="text-on-surface-muted">Recovery</div>
                            <div className="text-on-surface-muted">Data Loss</div>
                            <div className="text-on-surface">Leader Crash</div>
                            <div className="text-secondary tabular-nums">240 ms</div>
                            <div className="text-success">0 writes</div>
                            <div className="text-on-surface">Split Partition</div>
                            <div className="text-secondary tabular-nums">310 ms</div>
                            <div className="text-success">0 writes</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Text & Code Submission Surface */}
                  {viewerMode === 'text' && (
                    <div className="p-5 bg-background/60 flex flex-col gap-4 min-h-[520px] overflow-auto">
                      <div
                        className="rounded-md bg-surface border border-outline p-5 flex flex-col gap-3 origin-top transition-transform"
                        style={{
                          transform: `scale(${zoomPct / 100})`,
                        }}
                      >
                        <span className="font-label text-label-sm text-highlight">
                          Text &amp; Code Submission
                        </span>
                        <h3 className="font-headline text-title-md text-on-surface">
                          {activeSubmission.codeReflectionTitle}
                        </h3>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          {activeSubmission.codeReflectionText}
                        </p>
                        <pre className="p-3.5 rounded-md bg-background border border-outline text-secondary font-body text-body-sm overflow-x-auto">
                          <code>{activeSubmission.codeSnippet}</code>
                        </pre>
                      </div>
                    </div>
                  )}

                  {/* Unsupported File Surface */}
                  {viewerMode === 'unsupported' && (
                    <div className="p-10 bg-background/60 flex flex-col items-center justify-center text-center gap-3 min-h-[520px]">
                      <span className="w-12 h-12 rounded-full bg-surface-card border border-outline inline-flex items-center justify-center text-warning">
                        <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                          draft
                        </span>
                      </span>
                      <h3 className="font-headline text-title-md text-on-surface">
                        Preview Unavailable for Binary Archive
                      </h3>
                      <p className="font-body text-body-sm text-on-surface-muted max-w-sm text-pretty">
                        {activeSubmission.archiveFileName} cannot be rendered inline. Download the
                        authorized submission package to inspect locally.
                      </p>
                      <button
                        type="button"
                        onClick={handleDownloadSubmission}
                        className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-md cursor-pointer"
                      >
                        Download Authorized File
                      </button>
                    </div>
                  )}
                </section>

                {/* PANEL C: Rubric, Feedback, AI Advisory & Actions (4 cols) */}
                <section className="xl:col-span-4 rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-5">
                  {/* Total Score Header */}
                  <div className="flex items-center justify-between gap-3 pb-3 border-b border-outline-subtle">
                    <div>
                      <span className="font-label text-label-sm text-on-surface-muted">
                        Total Evaluation Score
                      </span>
                      <div className="flex items-baseline gap-2 mt-0.5">
                        <span className="font-headline text-headline-md text-on-surface tabular-nums">
                          {rubricTotals.totalScore}
                        </span>
                        <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                          / {rubricTotals.maxTotal} Marks
                        </span>
                      </div>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-secondary/15 text-secondary font-label text-label-md tabular-nums">
                      {rubricTotals.percent}%
                    </span>
                  </div>

                  {/* Validation Error Banner */}
                  {rubricTotals.hasError && (
                    <div
                      role="alert"
                      className="rounded-md bg-error/10 border border-error/50 px-3 py-2 flex items-center gap-2"
                    >
                      <span
                        className="material-symbols-outlined text-[18px] text-error shrink-0"
                        aria-hidden="true"
                      >
                        error
                      </span>
                      <p className="font-body text-body-sm text-error">
                        Awarded marks cannot exceed criterion maximum or be negative.
                      </p>
                    </div>
                  )}

                  {/* Rubric Criteria */}
                  <div className="flex flex-col gap-3">
                    <h3 className="font-headline text-title-md text-on-surface">Grading Rubric</h3>
                    <div className="flex flex-col gap-2.5">
                      {draftRubric.map((crit) => (
                        <div
                          key={crit.id}
                          className="p-3 rounded-md bg-surface border border-outline flex items-center justify-between gap-3"
                        >
                          <div>
                            <label
                              htmlFor={`rub-${crit.id}`}
                              className="font-label text-label-md text-on-surface"
                            >
                              {crit.title}
                            </label>
                            <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                              Max {crit.max} marks
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <input
                              id={`rub-${crit.id}`}
                              type="number"
                              min={0}
                              max={crit.max}
                              value={Number.isNaN(crit.score) ? '' : crit.score}
                              onChange={(e) => {
                                const val =
                                  e.target.value === '' ? NaN : Number(e.target.value);
                                setDraftRubric((prev) =>
                                  prev.map((c) =>
                                    c.id === crit.id ? { ...c, score: val } : c
                                  )
                                );
                                setHasUnsavedChanges(true);
                              }}
                              className="w-16 px-2 py-1 rounded-md bg-surface-card border border-outline text-on-surface text-right font-label text-label-md tabular-nums focus:border-primary focus:outline-none"
                            />
                            <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                              / {crit.max}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Feedback & Private Notes */}
                  <div className="flex flex-col gap-2.5 pt-2 border-t border-outline-subtle">
                    <div className="flex items-center gap-2" role="tablist" aria-label="Feedback mode">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={feedbackTab === 'student'}
                        onClick={() => setFeedbackTab('student')}
                        className={
                          feedbackTab === 'student'
                            ? 'px-3 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-md cursor-pointer'
                            : 'px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer'
                        }
                      >
                        Student Feedback
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={feedbackTab === 'private'}
                        onClick={() => setFeedbackTab('private')}
                        className={
                          feedbackTab === 'private'
                            ? 'px-3 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-md cursor-pointer'
                            : 'px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer'
                        }
                      >
                        Private Notes
                      </button>
                    </div>

                    {feedbackTab === 'student' ? (
                      <div className="flex flex-col gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(
                            [
                              { heading: 'Strengths:', label: '+ Strengths' },
                              { heading: 'Areas for Improvement:', label: '+ Improvements' },
                              { heading: 'Next Steps:', label: '+ Next Steps' },
                            ] as const
                          ).map((chip) => (
                            <button
                              key={chip.heading}
                              type="button"
                              onClick={() => {
                                setDraftStudentFeedback((prev) =>
                                  prev.trim()
                                    ? `${prev}\n\n${chip.heading} `
                                    : `${chip.heading} `
                                );
                                setHasUnsavedChanges(true);
                              }}
                              className="px-2 py-1 rounded-sm bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-sm cursor-pointer"
                            >
                              {chip.label}
                            </button>
                          ))}
                        </div>
                        <label htmlFor="student-feedback-input" className="sr-only">
                          Student-visible feedback
                        </label>
                        <textarea
                          id="student-feedback-input"
                          rows={4}
                          value={draftStudentFeedback}
                          onChange={(e) => {
                            setDraftStudentFeedback(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                        />
                      </div>
                    ) : (
                      <div className="flex flex-col gap-2">
                        <span className="font-label text-label-sm text-warning">
                          Private Instructor Notes — Never visible to students
                        </span>
                        <label htmlFor="private-notes-input" className="sr-only">
                          Private instructor notes
                        </label>
                        <textarea
                          id="private-notes-input"
                          rows={4}
                          value={draftPrivateNotes}
                          onChange={(e) => {
                            setDraftPrivateNotes(e.target.value);
                            setHasUnsavedChanges(true);
                          }}
                          placeholder="Internal grading notes..."
                          className="w-full px-3 py-2 rounded-md bg-surface border border-warning/40 text-on-surface font-body text-body-sm focus:border-warning focus:ring-2 focus:ring-warning/30 focus:outline-none"
                        />
                      </div>
                    )}
                  </div>

                  {/* Advisory AI Assistant Panel */}
                  <div className="rounded-md bg-surface border border-primary/40 p-3.5 flex flex-col gap-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-label text-label-md text-highlight">
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          auto_awesome
                        </span>
                        AI Advisory Assistant
                      </span>
                      <span className="font-label text-label-sm text-on-surface-muted">
                        Advisory only
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      {activeSubmission.aiSummary}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setFeedbackTab('student');
                          setDraftStudentFeedback((prev) =>
                            prev.trim()
                              ? `${prev}\n\n${activeSubmission.aiDraftSuggestion}`
                              : activeSubmission.aiDraftSuggestion
                          );
                          setHasUnsavedChanges(true);
                          notify(
                            'AI draft note inserted into feedback editor for your review.',
                            'auto_awesome'
                          );
                        }}
                        className="shrink-0 px-2.5 py-1 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-sm cursor-pointer"
                      >
                        Insert Draft
                      </button>
                      <span className="font-label text-label-sm text-on-surface-muted">
                        Instructor decides final marks
                      </span>
                    </div>
                  </div>

                  {/* Evaluation Actions */}
                  <div className="pt-2 border-t border-outline-subtle flex flex-col gap-2.5">
                    <button
                      type="button"
                      disabled={isSavingAction}
                      onClick={() => {
                        if (rubricTotals.hasError) return;
                        setFinalizeOpen(true);
                      }}
                      className="w-full py-2.5 px-4 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-lg cursor-pointer disabled:opacity-60"
                    >
                      Finalize Evaluation
                    </button>
                    <div className="grid grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        disabled={isSavingAction || rubricTotals.hasError}
                        onClick={() => submitEvaluationAction('save-draft')}
                        className="py-2 px-3 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-md cursor-pointer disabled:opacity-60"
                      >
                        Save Draft
                      </button>
                      <button
                        type="button"
                        disabled={isSavingAction}
                        onClick={() => setRevisionOpen(true)}
                        className="py-2 px-3 rounded-md bg-surface border border-warning/50 text-warning hover:bg-warning/10 font-label text-label-md cursor-pointer disabled:opacity-60"
                      >
                        Return Revision
                      </button>
                    </div>
                  </div>
                </section>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Confirmation Modals */}
      <FinalizeEvaluationModal
        open={finalizeOpen}
        studentName={activeSubmission?.studentName || 'Student'}
        assignmentTitle={activeSubmission?.assignment || 'Assignment'}
        totalScore={rubricTotals.totalScore}
        maxTotal={rubricTotals.maxTotal}
        isSubmitting={isSavingAction}
        onCancel={() => setFinalizeOpen(false)}
        onConfirm={() => submitEvaluationAction('finalize')}
      />

      <ReturnRevisionModal
        open={revisionOpen}
        studentName={activeSubmission?.studentName || 'Student'}
        isSubmitting={isSavingAction}
        onCancel={() => setRevisionOpen(false)}
        onConfirm={(reason) => submitEvaluationAction('return-revision', reason)}
      />
    </div>
  );
};
