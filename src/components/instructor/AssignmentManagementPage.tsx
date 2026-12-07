import React, { useEffect, useMemo, useState } from 'react';
import {
  ASSIGNMENT_MANAGEMENT_COURSES,
  ASSIGNMENT_MODULES_BY_COURSE,
  DEFAULT_RUBRIC_CRITERIA,
  INITIAL_ASSIGNMENT_SUBMISSIONS,
  INITIAL_MANAGED_ASSIGNMENTS,
  applyManagedAssignmentStatus,
  buildAssignmentsCsv,
  cloneAssignmentSubmissions,
  cloneManagedAssignments,
  computeAssignmentOverviewMetrics,
  deleteManagedAssignment,
  filterAndSortManagedAssignments,
  filterAssignmentSubmissions,
  formatDueLabelFromIso,
  updateSubmissionEvaluation,
} from '../../data/assignmentManagementData';
import {
  INITIAL_INSTRUCTOR_DASHBOARD,
  INSTRUCTOR_NAV_ITEMS,
  canAccessInstructorDashboard,
} from '../../data/instructorDashboardData';
import { getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  AppRoute,
  AssignmentManagementViewState,
  AssignmentRubricCriterion,
  AssignmentSubmissionMode,
  AssignmentSubmissionRecord,
  InstructorNavId,
  ManagedAssignmentRecord,
  ManagedAssignmentSort,
  ManagedAssignmentStatus,
  UserSession,
} from '../../types/edvoskill';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import {
  AssignmentConfirmModal,
  PendingAssignmentConfirmAction,
  StudentAssignmentPreviewModal,
  SubmissionEvaluationModal,
} from './AssignmentManagementModals';

interface AssignmentManagementPageProps {
  session: UserSession | null;
  authToken: string | null;
  onNavigate: (route: AppRoute) => void;
  onOpenCourseBuilder: (courseId?: string) => void;
  onOpenStudents: (courseFilter?: string) => void;
  onSignOut: () => void;
}

interface AssignmentFormDraft {
  editingId?: string;
  title: string;
  course: string;
  module: string;
  desc: string;
  instructions: string;
  learningObjectives: string;
  submissionMode: AssignmentSubmissionMode;
  allowedFormats: string;
  maxUploadSize: string;
  maxFiles: number;
  minWordCount: number;
  ownership: 'Individual' | 'Group';
  availableFrom: string;
  dueDate: string;
  dueTime: string;
  timezone: string;
  latePolicy: string;
  openNow: boolean;
  maxMarks: number;
  feedbackMode: string;
  resubmissionPolicy: string;
  rubricCriteria: AssignmentRubricCriterion[];
}

const DEFAULT_CREATE_FORM: AssignmentFormDraft = {
  title: 'Build a Multi-Agent Tool Router',
  course: 'AI Agents & LLM Systems',
  module: 'Module 4: Orchestration & Tool Use',
  desc: 'Design a deterministic tool-calling router with fallback validation and structured JSON logs.',
  instructions:
    'Implement a TypeScript tool router supporting at least 3 distinct tools, schema validation, and retry handling. Include unit tests and a concise architecture README.',
  learningObjectives:
    'Apply structured tool schemas; enforce deterministic error recovery; document system tradeoffs.',
  submissionMode: 'File and Text Submission',
  allowedFormats: '.zip, .pdf, .md',
  maxUploadSize: '25 MB (Platform Max)',
  maxFiles: 3,
  minWordCount: 300,
  ownership: 'Individual',
  availableFrom: '2026-12-07',
  dueDate: '2026-12-18',
  dueTime: '23:59',
  timezone: 'America/Los_Angeles (PST)',
  latePolicy: 'Allow with 10% daily penalty (up to 3 days)',
  openNow: true,
  maxMarks: 100,
  feedbackMode: 'Release with marks',
  resubmissionPolicy: 'Up to 2 attempts before due date',
  rubricCriteria: DEFAULT_RUBRIC_CRITERIA.map((c) => ({ ...c })),
};

const WORKSPACE_STATES: { id: AssignmentManagementViewState; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'create', label: 'Create Form' },
  { id: 'details', label: 'Details & Submissions' },
  { id: 'empty', label: 'No Assignments' },
  { id: 'loading', label: 'Loading' },
  { id: 'error', label: 'Network Error' },
  { id: 'denied', label: 'Permission Denied' },
];

function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.\s+/i, '');
  const parts = cleaned.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ER';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function renderStatusBadge(status: ManagedAssignmentStatus) {
  if (status === 'Published') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-success/15 text-success font-label text-label-sm whitespace-nowrap shrink-0">
        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
          check_circle
        </span>
        Published
      </span>
    );
  }
  if (status === 'Draft') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface-elevated text-highlight border border-outline font-label text-label-sm whitespace-nowrap shrink-0">
        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
          edit_note
        </span>
        Draft
      </span>
    );
  }
  if (status === 'Closed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-warning/15 text-warning font-label text-label-sm whitespace-nowrap shrink-0">
        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
          lock_clock
        </span>
        Closed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-outline text-on-surface-muted font-label text-label-sm whitespace-nowrap shrink-0">
      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
        inventory_2
      </span>
      Archived
    </span>
  );
}

export const AssignmentManagementPage: React.FC<AssignmentManagementPageProps> = ({
  session,
  authToken,
  onNavigate,
  onOpenCourseBuilder,
  onOpenStudents,
  onSignOut,
}) => {
  const hasInstructorAccess = canAccessInstructorDashboard(session);

  const [viewState, setViewState] = useState<AssignmentManagementViewState>('default');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [assignments, setAssignments] = useState<ManagedAssignmentRecord[]>(() =>
    cloneManagedAssignments(INITIAL_MANAGED_ASSIGNMENTS)
  );
  const [submissions, setSubmissions] = useState<AssignmentSubmissionRecord[]>(() =>
    cloneAssignmentSubmissions(INITIAL_ASSIGNMENT_SUBMISSIONS)
  );

  // Filters
  const [activeTab, setActiveTab] = useState<'all' | ManagedAssignmentStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState('all');
  const [dueFilter, setDueFilter] = useState<'all' | 'soon' | 'later' | 'past'>('all');
  const [submissionFilter, setSubmissionFilter] = useState<'all' | 'needs-review' | 'graded'>('all');
  const [sortBy, setSortBy] = useState<ManagedAssignmentSort>('due-asc');

  // Row dropdown menu
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  // Create / Edit Form State
  const [formDraft, setFormDraft] = useState<AssignmentFormDraft>(() => ({
    ...DEFAULT_CREATE_FORM,
    rubricCriteria: DEFAULT_RUBRIC_CRITERIA.map((c) => ({ ...c })),
  }));
  const [createValidationError, setCreateValidationError] = useState<string | null>(null);
  const [addingCriterion, setAddingCriterion] = useState(false);
  const [newCritTitle, setNewCritTitle] = useState('');
  const [newCritDesc, setNewCritDesc] = useState('');
  const [newCritMarks, setNewCritMarks] = useState('20');

  // Details & Submissions State
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>('ASG-101');
  const [subSearch, setSubSearch] = useState('');
  const [subStatusFilter, setSubStatusFilter] = useState('all');
  const [evalStatusFilter, setEvalStatusFilter] = useState('all');

  // Modals & Toast
  const [previewConfig, setPreviewConfig] = useState<{
    title: string;
    dueSummary: string;
    maxMarks: number;
    submissionMode: string;
    instructions: string;
    allowedFormats: string;
    maxUploadSize: string;
    resubmissionPolicy: string;
  } | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<PendingAssignmentConfirmAction | null>(null);
  const [evaluatingSubmission, setEvaluatingSubmission] =
    useState<AssignmentSubmissionRecord | null>(null);
  const [toast, setToast] = useState<{ message: string; icon: string } | null>(null);
  const [announcerMsg, setAnnouncerMsg] = useState('');

  useEffect(() => {
    if (!authToken || !hasInstructorAccess) return;
    let cancelled = false;
    fetch('/api/instructor/assignments', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            assignments?: ManagedAssignmentRecord[];
            submissions?: AssignmentSubmissionRecord[];
          } | null
        ) => {
          if (!cancelled && data) {
            if (Array.isArray(data.assignments)) setAssignments(data.assignments);
            if (Array.isArray(data.submissions)) setSubmissions(data.submissions);
          }
        }
      )
      .catch(() => {
        // Retain local seeded state offline
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, hasInstructorAccess]);

  useEffect(() => {
    if (!openMenuId) return;
    const handleDocClick = () => setOpenMenuId(null);
    window.addEventListener('click', handleDocClick);
    return () => window.removeEventListener('click', handleDocClick);
  }, [openMenuId]);

  const metrics = useMemo(() => computeAssignmentOverviewMetrics(assignments), [assignments]);

  const filteredAssignments = useMemo(() => {
    if (viewState === 'empty') return [];
    return filterAndSortManagedAssignments(assignments, {
      tabStatus: activeTab,
      searchQuery,
      course: courseFilter,
      dueFilter,
      submissionFilter,
      sortBy,
    });
  }, [viewState, assignments, activeTab, searchQuery, courseFilter, dueFilter, submissionFilter, sortBy]);

  const selectedAssignment = useMemo(
    () => assignments.find((a) => a.id === selectedAssignmentId) || assignments[0],
    [assignments, selectedAssignmentId]
  );

  const filteredSubmissions = useMemo(
    () => filterAssignmentSubmissions(submissions, subSearch, subStatusFilter, evalStatusFilter),
    [submissions, subSearch, subStatusFilter, evalStatusFilter]
  );

  const editingPublishedGuardrail = useMemo(() => {
    if (!formDraft.editingId) return false;
    const target = assignments.find((a) => a.id === formDraft.editingId);
    return target?.status === 'Published';
  }, [formDraft.editingId, assignments]);

  if (!hasInstructorAccess) {
    return (
      <div className="min-h-screen bg-background text-on-background flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-xl bg-surface-card border border-outline p-8 flex flex-col items-center text-center gap-5">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2.5 cursor-pointer"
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
                ? `You are currently signed in as ${session.name} (${session.role}). Switch to an Instructor account to open Assignment Management.`
                : 'Sign in with an Instructor account to create, publish, and grade assignments.'}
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
    if (navId === 'assignments') {
      setViewState('default');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (navId === 'course-builder') {
      onOpenCourseBuilder('inst-ts-system-design');
    } else if (navId === 'students') {
      onOpenStudents('all');
    } else if (navId === 'assessment-builder') {
      onNavigate('/assessment-builder');
    } else if (navId === 'evaluation') {
      onNavigate('/evaluation-workspace');
    } else if (navId === 'analytics') {
      onNavigate('/instructor-analytics');
    } else if (navId === 'live-classes') {
      onNavigate('/live-class-management');
    } else {
      onNavigate('/instructor-dashboard');
    }
  };

  const handleResetFilters = () => {
    setActiveTab('all');
    setSearchQuery('');
    setCourseFilter('all');
    setDueFilter('all');
    setSubmissionFilter('all');
    if (viewState === 'empty') setViewState('default');
  };

  const handleOpenCreateNew = () => {
    setFormDraft({
      ...DEFAULT_CREATE_FORM,
      rubricCriteria: DEFAULT_RUBRIC_CRITERIA.map((c) => ({ ...c })),
    });
    setCreateValidationError(null);
    setAddingCriterion(false);
    setViewState('create');
  };

  const handleOpenEditAssignment = (asg: ManagedAssignmentRecord) => {
    setOpenMenuId(null);
    setFormDraft({
      editingId: asg.id,
      title: asg.title,
      course: asg.course,
      module: asg.module,
      desc: asg.desc,
      instructions: asg.instructions,
      learningObjectives: asg.learningObjectives,
      submissionMode: asg.submissionMode,
      allowedFormats: asg.allowedFormats,
      maxUploadSize: asg.maxUploadSize,
      maxFiles: asg.maxFiles,
      minWordCount: asg.minWordCount,
      ownership: asg.ownership,
      availableFrom: asg.availableFrom,
      dueDate: asg.dueDate,
      dueTime: asg.dueTime,
      timezone: asg.timezone,
      latePolicy: asg.latePolicy,
      openNow: asg.status === 'Published',
      maxMarks: asg.maxMarks,
      feedbackMode: asg.feedbackMode,
      resubmissionPolicy: asg.resubmissionPolicy,
      rubricCriteria: asg.rubricCriteria.map((c) => ({ ...c })),
    });
    setCreateValidationError(null);
    setViewState('create');
  };

  const handleOpenDetails = (assignmentId: string) => {
    setOpenMenuId(null);
    setSelectedAssignmentId(assignmentId);
    setSubSearch('');
    setSubStatusFilter('all');
    setEvalStatusFilter('all');
    setViewState('details');
  };

  const handleExportReport = () => {
    const csv = buildAssignmentsCsv(filteredAssignments);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'edvoskill-assignments-report-2026-12-06.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    notify(
      `Exported ${filteredAssignments.length} assignment records to CSV.`,
      'download_done'
    );
  };

  const saveFormAssignment = async (targetStatus: ManagedAssignmentStatus) => {
    const title = formDraft.title.trim();
    const course = formDraft.course.trim();
    const dueDate = formDraft.dueDate.trim();
    const maxMarks = Number(formDraft.maxMarks);

    if (title.length < 3 || !course || !dueDate || !Number.isFinite(maxMarks) || maxMarks < 1) {
      setCreateValidationError(
        'Please complete Assignment Title, Course Selection, Due Date, and Maximum Marks before saving.'
      );
      return;
    }
    setCreateValidationError(null);

    const payloadRecord: Partial<ManagedAssignmentRecord> = {
      id: formDraft.editingId,
      title,
      course,
      module: formDraft.module,
      desc: formDraft.desc.trim() || 'Structured engineering assignment.',
      instructions: formDraft.instructions,
      learningObjectives: formDraft.learningObjectives,
      submissionMode: formDraft.submissionMode,
      allowedFormats: formDraft.allowedFormats,
      maxUploadSize: formDraft.maxUploadSize,
      maxFiles: formDraft.maxFiles,
      minWordCount: formDraft.minWordCount,
      ownership: formDraft.ownership,
      availableFrom: formDraft.availableFrom,
      dueDate,
      dueTime: formDraft.dueTime || '23:59',
      timezone: formDraft.timezone,
      latePolicy: formDraft.latePolicy,
      maxMarks,
      feedbackMode: formDraft.feedbackMode,
      resubmissionPolicy: formDraft.resubmissionPolicy,
      rubricCriteria: formDraft.rubricCriteria,
      status: targetStatus,
    };

    let syncedFromServer = false;
    if (authToken) {
      try {
        const res = await fetch('/api/instructor/assignments', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ assignment: payloadRecord }),
        });
        if (res.ok) {
          const data = (await res.json()) as { assignments?: ManagedAssignmentRecord[] };
          if (Array.isArray(data.assignments)) {
            setAssignments(data.assignments);
            syncedFromServer = true;
          }
        }
      } catch {
        // Fall back to local persistence
      }
    }

    if (!syncedFromServer) {
      setAssignments((prev) => {
        const existingIdx = formDraft.editingId
          ? prev.findIndex((a) => a.id === formDraft.editingId)
          : -1;
        const createdOrUpdated: ManagedAssignmentRecord = {
          id: existingIdx >= 0 ? prev[existingIdx].id : `ASG-${107 + prev.length}`,
          title,
          desc: payloadRecord.desc || '',
          course,
          module: formDraft.module,
          dueDate,
          dueTime: formDraft.dueTime || '23:59',
          dueLabel: formatDueLabelFromIso(dueDate, formDraft.dueTime || '23:59'),
          urgency: targetStatus === 'Draft' ? 'Not published' : 'Upcoming',
          assignedDate:
            existingIdx >= 0 && prev[existingIdx].assignedDate !== '—'
              ? prev[existingIdx].assignedDate
              : targetStatus === 'Published'
                ? 'Dec 06, 2026'
                : '—',
          submitted: existingIdx >= 0 ? prev[existingIdx].submitted : 0,
          eligible: existingIdx >= 0 ? prev[existingIdx].eligible : 42,
          awaitingReview: existingIdx >= 0 ? prev[existingIdx].awaitingReview : 0,
          status: targetStatus,
          instructions: formDraft.instructions,
          learningObjectives: formDraft.learningObjectives,
          submissionMode: formDraft.submissionMode,
          allowedFormats: formDraft.allowedFormats,
          maxUploadSize: formDraft.maxUploadSize,
          maxFiles: formDraft.maxFiles,
          minWordCount: formDraft.minWordCount,
          ownership: formDraft.ownership,
          availableFrom: formDraft.availableFrom,
          timezone: formDraft.timezone,
          latePolicy: formDraft.latePolicy,
          maxMarks,
          feedbackMode: formDraft.feedbackMode,
          resubmissionPolicy: formDraft.resubmissionPolicy,
          rubricCriteria: formDraft.rubricCriteria,
        };
        if (existingIdx >= 0) {
          return prev.map((a, i) => (i === existingIdx ? createdOrUpdated : a));
        }
        return [createdOrUpdated, ...prev];
      });
    }

    setPendingConfirm(null);
    setViewState('default');
    notify(
      targetStatus === 'Published'
        ? `Assignment "${title}" published successfully.`
        : `Assignment "${title}" saved to Drafts.`,
      targetStatus === 'Published' ? 'check_circle' : 'save'
    );
  };

  const handleConfirmActionProceed = async () => {
    if (!pendingConfirm) return;
    const { action, assignmentId } = pendingConfirm;
    if (action === 'publish' && !assignmentId) {
      await saveFormAssignment('Published');
      return;
    }

    if (!assignmentId) {
      setPendingConfirm(null);
      return;
    }

    let syncedFromServer = false;
    if (authToken) {
      try {
        const res = await fetch(
          `/api/instructor/assignments/${encodeURIComponent(assignmentId)}/status`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ action }),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as { assignments?: ManagedAssignmentRecord[] };
          if (Array.isArray(data.assignments)) {
            setAssignments(data.assignments);
            syncedFromServer = true;
          }
        }
      } catch {
        // Fall back to local mutation
      }
    }

    if (!syncedFromServer) {
      if (action === 'delete') {
        setAssignments((prev) => deleteManagedAssignment(prev, assignmentId));
      } else {
        const statusMap: Record<'publish' | 'close' | 'archive', ManagedAssignmentStatus> = {
          publish: 'Published',
          close: 'Closed',
          archive: 'Archived',
        };
        setAssignments((prev) =>
          applyManagedAssignmentStatus(prev, assignmentId, statusMap[action])
        );
      }
    }

    const doneVerb =
      action === 'delete'
        ? 'deleted'
        : action === 'close'
          ? 'closed'
          : action === 'archive'
            ? 'archived'
            : 'published';
    setPendingConfirm(null);
    notify(`Assignment ${doneVerb} successfully.`, 'check_circle');
  };

  const handleSaveSubmissionGrade = async (
    studentId: string,
    score: number,
    feedback: string
  ) => {
    const assignmentId = selectedAssignment?.id || 'ASG-101';
    const maxMarks = selectedAssignment?.maxMarks || 100;
    const prevSub = submissions.find((s) => s.id === studentId);

    let syncedFromServer = false;
    if (authToken) {
      try {
        const res = await fetch(
          `/api/instructor/assignments/${encodeURIComponent(assignmentId)}/submissions/${encodeURIComponent(studentId)}/evaluate`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ score, feedback }),
          }
        );
        if (res.ok) {
          const data = (await res.json()) as {
            submissions?: AssignmentSubmissionRecord[];
            assignments?: ManagedAssignmentRecord[];
          };
          if (Array.isArray(data.submissions)) setSubmissions(data.submissions);
          if (Array.isArray(data.assignments)) setAssignments(data.assignments);
          syncedFromServer = true;
        }
      } catch {
        // Fallback locally
      }
    }

    if (!syncedFromServer) {
      setSubmissions((prev) =>
        updateSubmissionEvaluation(prev, studentId, score, maxMarks, feedback)
      );
      if (prevSub && prevSub.evalStatus !== 'Graded') {
        setAssignments((prev) =>
          prev.map((a) =>
            a.id === assignmentId
              ? { ...a, awaitingReview: Math.max(0, a.awaitingReview - 1) }
              : a
          )
        );
      }
    }

    setEvaluatingSubmission(null);
    notify(`Saved evaluation for ${prevSub?.studentName || studentId}.`, 'rate_review');
  };

  const handleAddCriterion = () => {
    const title = newCritTitle.trim();
    const marks = Math.max(1, Math.min(200, Number(newCritMarks) || 10));
    if (title.length < 2) return;
    setFormDraft((prev) => ({
      ...prev,
      rubricCriteria: [
        ...prev.rubricCriteria,
        {
          id: `rub-${Date.now()}`,
          title,
          description: newCritDesc.trim() || 'Evaluates clarity, accuracy, and verification depth.',
          levelsSummary: `Levels: Exemplary (${marks}) · Proficient (${Math.round(marks * 0.75)}) · Developing (${Math.round(marks * 0.4)})`,
          marks,
        },
      ],
    }));
    setNewCritTitle('');
    setNewCritDesc('');
    setNewCritMarks('20');
    setAddingCriterion(false);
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
              const active = item.id === 'assignments';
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
              onClick={() => notify('Instructor guides & rubric templates are ready in Help Center.', 'help')}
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
                <span className="text-highlight">Assignments</span>
              </nav>
              <p className="font-headline text-headline-sm text-on-background">
                Assignment Management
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
              placeholder="Search assignments by title or course..."
              className="w-full pl-10 pr-4 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
            />
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 order-2 md:order-3">
            <button
              type="button"
              onClick={handleOpenCreateNew}
              className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span className="hidden sm:inline">Create Assignment</span>
            </button>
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
              onClick={() => notify('Use row actions to preview, close, archive, or evaluate submissions.', 'help')}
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
              Workspace State:
            </span>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Preview assignment management states"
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

          {/* Loading Skeleton State */}
          {viewState === 'loading' && (
            <section className="flex flex-col gap-6 animate-pulse" aria-label="Loading assignments">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
              </div>
              <div className="h-12 rounded-lg bg-surface-card border border-outline" />
              <div className="h-80 rounded-lg bg-surface-card border border-outline" />
            </section>
          )}

          {/* Network Error State */}
          {viewState === 'error' && (
            <section className="rounded-lg bg-surface-card border border-error/60 p-10 text-center flex flex-col items-center gap-4">
              <span className="material-symbols-outlined text-[40px] text-error" aria-hidden="true">
                cloud_off
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Assignments
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                We could not retrieve assignment records from the server. Check your connection and
                retry.
              </p>
              <button
                type="button"
                onClick={() => setViewState('default')}
                className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retry Connection
              </button>
            </section>
          )}

          {/* Permission Denied State */}
          {viewState === 'denied' && (
            <section className="rounded-lg bg-surface-card border border-warning/60 p-10 text-center flex flex-col items-center gap-4">
              <span
                className="material-symbols-outlined text-[40px] text-warning"
                aria-hidden="true"
              >
                lock
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Assignment Access Restricted
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                Your current role does not have permission to manage assignments for this course.
                Contact your institution administrator.
              </p>
              <button
                type="button"
                onClick={() => setViewState('default')}
                className="px-5 py-2.5 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Return to Overview
              </button>
            </section>
          )}

          {/* VIEW 1: DEFAULT & EMPTY LIST WORKSPACE */}
          {(viewState === 'default' || viewState === 'empty') && (
            <div className="flex flex-col gap-6">
              {/* Page Header */}
              <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background text-balance">
                    Assignment Management
                  </h1>
                  <p className="font-body text-body-md text-on-surface-muted text-pretty">
                    Create, organize, publish, and track assignments across your courses.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <label htmlFor="header-course-select" className="sr-only">
                      Select course
                    </label>
                    <select
                      id="header-course-select"
                      value={courseFilter}
                      onChange={(e) => setCourseFilter(e.target.value)}
                      className="px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                    >
                      <option value="all">All Courses</option>
                      {ASSIGNMENT_MANAGEMENT_COURSES.map((course) => (
                        <option key={course} value={course}>
                          {course}
                        </option>
                      ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={handleExportReport}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span
                      className="material-symbols-outlined text-[18px] text-secondary"
                      aria-hidden="true"
                    >
                      download
                    </span>
                    <span>Export Report</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenCreateNew}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      add
                    </span>
                    <span>Create Assignment</span>
                  </button>
                </div>
              </section>

              {/* Four Compact Metric Cards */}
              <section
                aria-label="Assignment overview metrics"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Assignments
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-highlight">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        description
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {viewState === 'empty' ? 0 : metrics.total}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      Across {metrics.distinctCourses} courses
                    </span>
                  </div>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Active Assignments
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm">
                      Live
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {viewState === 'empty' ? 0 : metrics.active}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted">
                      Published &amp; open
                    </span>
                  </div>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Pending Submissions
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-secondary">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        schedule
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {viewState === 'empty' ? 0 : metrics.pendingSubmissions}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted">
                      Expected uploads
                    </span>
                  </div>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Awaiting Evaluation
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-warning">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        rate_review
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {viewState === 'empty' ? 0 : metrics.awaitingReview}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted">
                      Needs grading
                    </span>
                  </div>
                </article>
              </section>

              {/* Central Workspace Card: Tabs + Filters + Table */}
              <section className="rounded-lg bg-surface-card border border-outline flex flex-col">
                {/* Status Tabs */}
                <div className="px-4 sm:px-6 pt-4 border-b border-outline flex items-center justify-between gap-4 overflow-x-auto">
                  <div
                    role="tablist"
                    aria-label="Assignment status tabs"
                    className="flex items-center gap-2 min-w-max"
                  >
                    {(
                      [
                        { id: 'all', label: 'All Assignments', count: metrics.tabCounts.all },
                        { id: 'Draft', label: 'Drafts', count: metrics.tabCounts.Draft },
                        { id: 'Published', label: 'Published', count: metrics.tabCounts.Published },
                        { id: 'Closed', label: 'Closed', count: metrics.tabCounts.Closed },
                        { id: 'Archived', label: 'Archived', count: metrics.tabCounts.Archived },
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

                {/* Search & Filters Toolbar */}
                <div className="p-4 sm:px-6 border-b border-outline-subtle bg-surface/60 flex flex-col gap-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
                    <div className="relative lg:col-span-2">
                      <label htmlFor="filter-search" className="sr-only">
                        Search assignments
                      </label>
                      <span
                        className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      >
                        search
                      </span>
                      <input
                        id="filter-search"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Filter by title or course..."
                        className="w-full pl-9 pr-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 font-body text-body-sm focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label htmlFor="filter-course" className="sr-only">
                        Filter by course
                      </label>
                      <select
                        id="filter-course"
                        value={courseFilter}
                        onChange={(e) => setCourseFilter(e.target.value)}
                        className="w-full px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                      >
                        <option value="all">Course: All</option>
                        {ASSIGNMENT_MANAGEMENT_COURSES.map((course) => (
                          <option key={course} value={course}>
                            {course}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="filter-due" className="sr-only">
                        Filter by due date
                      </label>
                      <select
                        id="filter-due"
                        value={dueFilter}
                        onChange={(e) =>
                          setDueFilter(e.target.value as 'all' | 'soon' | 'later' | 'past')
                        }
                        className="w-full px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                      >
                        <option value="all">Due Date: Any</option>
                        <option value="soon">Due Soon (7 days)</option>
                        <option value="later">Upcoming</option>
                        <option value="past">Past Due</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="filter-submission" className="sr-only">
                        Filter by submission status
                      </label>
                      <select
                        id="filter-submission"
                        value={submissionFilter}
                        onChange={(e) =>
                          setSubmissionFilter(e.target.value as 'all' | 'needs-review' | 'graded')
                        }
                        className="w-full px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                      >
                        <option value="all">Submissions: All</option>
                        <option value="needs-review">Awaiting Review</option>
                        <option value="graded">Fully Evaluated</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor="filter-sort" className="sr-only">
                        Sort assignments
                      </label>
                      <select
                        id="filter-sort"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as ManagedAssignmentSort)}
                        className="w-full px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                      >
                        <option value="due-asc">Sort: Due Date</option>
                        <option value="newest">Sort: Newest</option>
                        <option value="oldest">Sort: Oldest</option>
                        <option value="submissions">Sort: Most Submissions</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      Showing {filteredAssignments.length} of {assignments.length} assignments
                    </p>
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex items-center gap-1.5 font-label text-label-md text-highlight hover:text-on-surface cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        filter_alt_off
                      </span>
                      <span>Clear All Filters</span>
                    </button>
                  </div>
                </div>

                {filteredAssignments.length === 0 ? (
                  <div className="p-12 text-center flex flex-col items-center gap-3">
                    <span className="w-12 h-12 rounded-full bg-surface-elevated border border-outline inline-flex items-center justify-center text-on-surface-muted">
                      <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                        assignment_late
                      </span>
                    </span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      No Assignments Found
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                      No assignments match your current filters. Clear filters or create a new
                      assignment.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-3 mt-1">
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Reset Filters
                      </button>
                      <button
                        type="button"
                        onClick={handleOpenCreateNew}
                        className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        + Create Assignment
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Desktop Assignment Table */}
                    <div className="hidden lg:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-outline bg-surface/40">
                            <th
                              scope="col"
                              className="py-3.5 pl-4 pr-2.5 2xl:pl-5 2xl:pr-4 min-w-[190px] max-w-[230px] font-label text-label-md text-on-surface-muted"
                            >
                              Assignment
                            </th>
                            <th
                              scope="col"
                              className="py-3.5 px-2.5 2xl:px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Course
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
                              Assigned
                            </th>
                            <th
                              scope="col"
                              className="py-3.5 px-2.5 2xl:px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Submissions
                            </th>
                            <th
                              scope="col"
                              className="py-3.5 px-2.5 2xl:px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Awaiting Review
                            </th>
                            <th
                              scope="col"
                              className="py-3.5 px-2.5 2xl:px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Status
                            </th>
                            <th
                              scope="col"
                              className="py-3.5 pl-2 pr-4 2xl:pr-5 text-right font-label text-label-md text-on-surface-muted"
                            >
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-subtle">
                          {filteredAssignments.map((a) => {
                            const pct = a.eligible ? Math.round((a.submitted / a.eligible) * 100) : 0;
                            const urgencyTone = a.urgency.includes('3 days')
                              ? 'text-warning'
                              : 'text-on-surface-muted';
                            const menuOpen = openMenuId === a.id;

                            return (
                              <tr key={a.id} className="hover:bg-surface/60 transition-colors">
                                <td className="py-4 pl-4 pr-2.5 2xl:pl-5 2xl:pr-4 max-w-[230px]">
                                  <div className="flex items-start gap-2.5">
                                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-highlight shrink-0 mt-0.5">
                                      <span
                                        className="material-symbols-outlined text-[18px]"
                                        aria-hidden="true"
                                      >
                                        description
                                      </span>
                                    </span>
                                    <div className="min-w-0">
                                      <button
                                        type="button"
                                        onClick={() => handleOpenDetails(a.id)}
                                        className="font-label text-label-md text-on-surface hover:text-highlight text-left leading-snug cursor-pointer"
                                      >
                                        {a.title}
                                      </button>
                                      <p className="font-body text-body-sm text-on-surface-muted line-clamp-1">
                                        {a.desc}
                                      </p>
                                    </div>
                                  </div>
                                </td>
                                <td className="py-4 px-2.5 2xl:px-4 max-w-[145px]">
                                  <p className="font-label text-label-md text-on-surface leading-snug">
                                    {a.course}
                                  </p>
                                  <p className="font-body text-body-sm text-on-surface-muted line-clamp-1">
                                    {a.module}
                                  </p>
                                </td>
                                <td className="py-4 px-2.5 2xl:px-4 tabular-nums">
                                  <p className="font-body text-body-sm text-on-surface whitespace-nowrap">
                                    {a.dueLabel}
                                  </p>
                                  <p className={`font-label text-label-sm ${urgencyTone}`}>
                                    {a.urgency}
                                  </p>
                                </td>
                                <td className="py-4 px-2.5 2xl:px-4 font-body text-body-sm text-on-surface-muted tabular-nums whitespace-nowrap">
                                  {a.assignedDate}
                                </td>
                                <td className="py-4 px-2.5 2xl:px-4">
                                  <div className="flex flex-col gap-1.5 min-w-[82px]">
                                    <span className="font-label text-label-md text-on-surface tabular-nums">
                                      {a.submitted} / {a.eligible}
                                    </span>
                                    <div className="w-full h-1.5 rounded-full bg-surface overflow-hidden">
                                      <div
                                        className="h-1.5 rounded-full bg-secondary"
                                        style={{ width: `${pct}%` }}
                                      />
                                    </div>
                                  </div>
                                </td>
                                <td className="py-4 px-2.5 2xl:px-4 tabular-nums">
                                  {a.awaitingReview > 0 ? (
                                    <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-warning/15 text-warning font-label text-label-sm whitespace-nowrap">
                                      {a.awaitingReview} pending
                                    </span>
                                  ) : (
                                    <span className="font-body text-body-sm text-on-surface-muted">
                                      0
                                    </span>
                                  )}
                                </td>
                                <td className="py-4 px-2.5 2xl:px-4">{renderStatusBadge(a.status)}</td>
                                <td className="py-4 pl-2 pr-4 2xl:pr-5 text-right relative">
                                  <button
                                    type="button"
                                    aria-label={`Actions for ${a.title}`}
                                    aria-expanded={menuOpen}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setOpenMenuId(menuOpen ? null : a.id);
                                    }}
                                    className="inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
                                  >
                                    <span
                                      className="material-symbols-outlined text-[18px]"
                                      aria-hidden="true"
                                    >
                                      more_vert
                                    </span>
                                  </button>

                                  {menuOpen && (
                                    <div
                                      onClick={(e) => e.stopPropagation()}
                                      className="absolute right-5 top-12 z-20 w-52 rounded-md bg-surface-elevated border border-outline p-1.5 text-left flex flex-col gap-0.5 shadow-xl"
                                    >
                                      <button
                                        type="button"
                                        onClick={() => handleOpenDetails(a.id)}
                                        className="px-3 py-2 rounded-md text-on-surface hover:bg-surface-card font-label text-label-md text-left cursor-pointer"
                                      >
                                        View Details
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenEditAssignment(a)}
                                        className="px-3 py-2 rounded-md text-on-surface hover:bg-surface-card font-label text-label-md text-left cursor-pointer"
                                      >
                                        Edit Assignment
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          setPreviewConfig({
                                            title: a.title,
                                            dueSummary: `${a.dueLabel} PST`,
                                            maxMarks: a.maxMarks,
                                            submissionMode: a.submissionMode,
                                            instructions: a.instructions,
                                            allowedFormats: a.allowedFormats,
                                            maxUploadSize: a.maxUploadSize,
                                            resubmissionPolicy: a.resubmissionPolicy,
                                          });
                                        }}
                                        className="px-3 py-2 rounded-md text-on-surface hover:bg-surface-card font-label text-label-md text-left cursor-pointer"
                                      >
                                        Preview as Student
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => handleOpenDetails(a.id)}
                                        className="px-3 py-2 rounded-md text-secondary hover:bg-surface-card font-label text-label-md text-left cursor-pointer"
                                      >
                                        Open Evaluation Workspace
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          setPendingConfirm({
                                            action: 'close',
                                            assignmentId: a.id,
                                            title: 'Close Assignment?',
                                            description:
                                              'Students will no longer be able to submit new files once closed.',
                                            confirmLabel: 'Close Assignment',
                                          });
                                        }}
                                        className="px-3 py-2 rounded-md text-warning hover:bg-surface-card font-label text-label-md text-left cursor-pointer"
                                      >
                                        Close Assignment
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          setPendingConfirm({
                                            action: 'archive',
                                            assignmentId: a.id,
                                            title: 'Archive Assignment?',
                                            description:
                                              'Archived assignments move out of active course lists while preserving grades.',
                                            confirmLabel: 'Archive Assignment',
                                          });
                                        }}
                                        className="px-3 py-2 rounded-md text-on-surface-muted hover:bg-surface-card font-label text-label-md text-left cursor-pointer"
                                      >
                                        Archive Assignment
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => {
                                          setOpenMenuId(null);
                                          setPendingConfirm({
                                            action: 'delete',
                                            assignmentId: a.id,
                                            title: 'Delete Assignment?',
                                            description:
                                              'This permanently removes the assignment configuration.',
                                            confirmLabel: 'Delete Assignment',
                                          });
                                        }}
                                        className="px-3 py-2 rounded-md text-error hover:bg-surface-card font-label text-label-md text-left cursor-pointer"
                                      >
                                        Delete Assignment
                                      </button>
                                    </div>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile / Tablet Cards */}
                    <div className="lg:hidden p-4 flex flex-col gap-3">
                      {filteredAssignments.map((a) => (
                        <article
                          key={a.id}
                          className="rounded-md bg-surface border border-outline p-4 flex flex-col gap-3"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => handleOpenDetails(a.id)}
                                className="font-label text-label-lg text-on-surface text-left cursor-pointer"
                              >
                                {a.title}
                              </button>
                              <p className="font-body text-body-sm text-on-surface-muted">
                                {a.course} · {a.module}
                              </p>
                            </div>
                            {renderStatusBadge(a.status)}
                          </div>
                          <div className="grid grid-cols-2 gap-2 text-body-sm">
                            <div>
                              <span className="text-on-surface-muted">Due:</span>{' '}
                              <span className="text-on-surface tabular-nums">{a.dueLabel}</span>
                            </div>
                            <div>
                              <span className="text-on-surface-muted">Submissions:</span>{' '}
                              <span className="text-on-surface tabular-nums">
                                {a.submitted}/{a.eligible}
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-outline-subtle">
                            <span className="font-label text-label-sm text-warning tabular-nums">
                              {a.awaitingReview} awaiting review
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenDetails(a.id)}
                              className="px-3 py-1.5 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              View Details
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

          {/* VIEW 2: CREATE / EDIT ASSIGNMENT WORKFLOW */}
          {viewState === 'create' && (
            <section
              aria-label="Create assignment workflow"
              className="flex flex-col gap-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setViewState('default')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>Back to Assignments</span>
                  </button>
                  <div>
                    <h1 className="font-headline text-headline-md text-on-background">
                      {formDraft.editingId ? 'Edit Assignment' : 'Create New Assignment'}
                    </h1>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Configure instructions, submission rules, schedule, and rubric before
                      publishing.
                    </p>
                  </div>
                </div>
                <span className="font-label text-label-sm px-2.5 py-1 rounded-full bg-surface-elevated border border-outline text-highlight whitespace-nowrap shrink-0">
                  {editingPublishedGuardrail ? 'Published Guardrail Active' : 'Draft Auto-Ready'}
                </span>
              </div>

              {/* 5-Step Progress Indicator */}
              <nav
                aria-label="Assignment creation steps"
                className="rounded-lg bg-surface-card border border-outline p-4"
              >
                <ol className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                  {[
                    { n: 1, label: 'Information', active: true },
                    { n: 2, label: 'Submissions', active: false },
                    { n: 3, label: 'Schedule', active: false },
                    { n: 4, label: 'Grading', active: false },
                    { n: 5, label: 'Review', active: false },
                  ].map((step) => (
                    <li key={step.n} className="flex items-center gap-2.5">
                      <span
                        className={`w-7 h-7 rounded-full font-label text-label-md inline-flex items-center justify-center shrink-0 tabular-nums ${
                          step.active
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-elevated border border-outline text-on-surface'
                        }`}
                      >
                        {step.n}
                      </span>
                      <span className="font-label text-label-md text-on-surface">{step.label}</span>
                    </li>
                  ))}
                </ol>
              </nav>

              {createValidationError && (
                <div
                  role="alert"
                  className="rounded-md bg-error/10 border border-error/50 px-4 py-3 flex items-start gap-3"
                >
                  <span
                    className="material-symbols-outlined text-[20px] text-error shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    error
                  </span>
                  <div>
                    <p className="font-label text-label-lg text-error">Required fields missing</p>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      {createValidationError}
                    </p>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
                <div className="xl:col-span-2 flex flex-col gap-6">
                  {/* Section A: Assignment Information */}
                  <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-outline-subtle pb-3">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Section A — Assignment Information
                      </h2>
                      <span className="font-label text-label-sm text-on-surface-muted">
                        Required
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2 flex flex-col gap-1.5">
                        <label htmlFor="ca-title" className="font-label text-label-md text-on-surface">
                          Assignment Title <span className="text-error">*</span>
                        </label>
                        <input
                          id="ca-title"
                          type="text"
                          value={formDraft.title}
                          onChange={(e) =>
                            setFormDraft((prev) => ({ ...prev, title: e.target.value }))
                          }
                          placeholder="e.g., Build a Multi-Agent Tool Router"
                          className="w-full px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-course"
                          className="font-label text-label-md text-on-surface"
                        >
                          Course Selection <span className="text-error">*</span>
                        </label>
                        <select
                          id="ca-course"
                          value={formDraft.course}
                          onChange={(e) => {
                            const nextCourse = e.target.value;
                            const mods = ASSIGNMENT_MODULES_BY_COURSE[nextCourse] || [];
                            setFormDraft((prev) => ({
                              ...prev,
                              course: nextCourse,
                              module: mods[0] || prev.module,
                            }));
                          }}
                          className="w-full px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                        >
                          {ASSIGNMENT_MANAGEMENT_COURSES.map((course) => (
                            <option key={course} value={course}>
                              {course}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-module"
                          className="font-label text-label-md text-on-surface"
                        >
                          Module or Lesson
                        </label>
                        <select
                          id="ca-module"
                          value={formDraft.module}
                          onChange={(e) =>
                            setFormDraft((prev) => ({ ...prev, module: e.target.value }))
                          }
                          className="w-full px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                        >
                          {(
                            ASSIGNMENT_MODULES_BY_COURSE[formDraft.course] || [formDraft.module]
                          ).map((mod) => (
                            <option key={mod} value={mod}>
                              {mod}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="sm:col-span-2 flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-short-desc"
                          className="font-label text-label-md text-on-surface"
                        >
                          Short Description
                        </label>
                        <input
                          id="ca-short-desc"
                          type="text"
                          value={formDraft.desc}
                          onChange={(e) =>
                            setFormDraft((prev) => ({ ...prev, desc: e.target.value }))
                          }
                          className="w-full px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2 flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-instructions"
                          className="font-label text-label-md text-on-surface"
                        >
                          Detailed Instructions
                        </label>
                        <textarea
                          id="ca-instructions"
                          rows={4}
                          value={formDraft.instructions}
                          onChange={(e) =>
                            setFormDraft((prev) => ({ ...prev, instructions: e.target.value }))
                          }
                          className="w-full px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                        />
                      </div>

                      <div className="sm:col-span-2 flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-objectives"
                          className="font-label text-label-md text-on-surface"
                        >
                          Learning Objectives
                        </label>
                        <input
                          id="ca-objectives"
                          type="text"
                          value={formDraft.learningObjectives}
                          onChange={(e) =>
                            setFormDraft((prev) => ({
                              ...prev,
                              learningObjectives: e.target.value,
                            }))
                          }
                          className="w-full px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                        />
                      </div>
                    </div>
                  </section>

                  {/* Section B: Submission Requirements */}
                  <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-outline-subtle pb-3">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Section B — Submission Requirements
                      </h2>
                      <span className="font-label text-label-sm text-on-surface-muted">
                        Server-validated policy
                      </span>
                    </div>

                    <fieldset className="flex flex-col gap-2">
                      <legend className="font-label text-label-md text-on-surface mb-1">
                        Submission Mode
                      </legend>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {(
                          [
                            { value: 'File Upload', label: 'File Upload' },
                            { value: 'Text Submission', label: 'Text Submission' },
                            { value: 'File and Text Submission', label: 'File & Text' },
                          ] as const
                        ).map((mode) => {
                          const checked = formDraft.submissionMode === mode.value;
                          return (
                            <label
                              key={mode.value}
                              className={`flex items-center gap-2.5 p-3 rounded-md border cursor-pointer ${
                                checked
                                  ? 'bg-surface-elevated border-primary'
                                  : 'bg-surface border-outline'
                              }`}
                            >
                              <input
                                type="radio"
                                name="ca-sub-mode"
                                checked={checked}
                                onChange={() =>
                                  setFormDraft((prev) => ({
                                    ...prev,
                                    submissionMode: mode.value,
                                  }))
                                }
                                className="text-primary focus:ring-primary"
                              />
                              <span className="font-label text-label-md text-on-surface">
                                {mode.label}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-formats"
                          className="font-label text-label-md text-on-surface"
                        >
                          Allowed Formats
                        </label>
                        <input
                          id="ca-formats"
                          type="text"
                          disabled={editingPublishedGuardrail}
                          value={formDraft.allowedFormats}
                          onChange={(e) =>
                            setFormDraft((prev) => ({
                              ...prev,
                              allowedFormats: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm disabled:opacity-60"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-max-size"
                          className="font-label text-label-md text-on-surface"
                        >
                          Max Upload Size
                        </label>
                        <select
                          id="ca-max-size"
                          value={formDraft.maxUploadSize}
                          onChange={(e) =>
                            setFormDraft((prev) => ({
                              ...prev,
                              maxUploadSize: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                        >
                          <option value="10 MB">10 MB</option>
                          <option value="25 MB (Platform Max)">25 MB (Platform Max)</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-max-files"
                          className="font-label text-label-md text-on-surface"
                        >
                          Max Files
                        </label>
                        <input
                          id="ca-max-files"
                          type="number"
                          min={1}
                          max={5}
                          value={formDraft.maxFiles}
                          onChange={(e) =>
                            setFormDraft((prev) => ({
                              ...prev,
                              maxFiles: Math.max(1, Math.min(5, Number(e.target.value) || 1)),
                            }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-word-count"
                          className="font-label text-label-md text-on-surface"
                        >
                          Minimum Word Count (Reflection)
                        </label>
                        <input
                          id="ca-word-count"
                          type="number"
                          min={0}
                          value={formDraft.minWordCount}
                          onChange={(e) =>
                            setFormDraft((prev) => ({
                              ...prev,
                              minWordCount: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-group-mode"
                          className="font-label text-label-md text-on-surface"
                        >
                          Submission Ownership
                        </label>
                        <select
                          id="ca-group-mode"
                          value={formDraft.ownership}
                          onChange={(e) =>
                            setFormDraft((prev) => ({
                              ...prev,
                              ownership: e.target.value as 'Individual' | 'Group',
                            }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                        >
                          <option value="Individual">Individual Submission</option>
                          <option value="Group">Group Submission (2-3 students)</option>
                        </select>
                      </div>
                    </div>
                  </section>

                  {/* Section C: Schedule & Availability */}
                  <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-outline-subtle pb-3">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Section C — Schedule &amp; Availability
                      </h2>
                      <span className="font-label text-label-sm px-2.5 py-0.5 rounded-sm bg-secondary/15 text-secondary">
                        PST (UTC-08:00)
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-available-from"
                          className="font-label text-label-md text-on-surface"
                        >
                          Available From
                        </label>
                        <input
                          id="ca-available-from"
                          type="date"
                          value={formDraft.availableFrom}
                          onChange={(e) =>
                            setFormDraft((prev) => ({ ...prev, availableFrom: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-due-date"
                          className="font-label text-label-md text-on-surface"
                        >
                          Due Date <span className="text-error">*</span>
                        </label>
                        <input
                          id="ca-due-date"
                          type="date"
                          value={formDraft.dueDate}
                          onChange={(e) =>
                            setFormDraft((prev) => ({ ...prev, dueDate: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-due-time"
                          className="font-label text-label-md text-on-surface"
                        >
                          Due Time
                        </label>
                        <input
                          id="ca-due-time"
                          type="time"
                          value={formDraft.dueTime}
                          onChange={(e) =>
                            setFormDraft((prev) => ({ ...prev, dueTime: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-timezone"
                          className="font-label text-label-md text-on-surface"
                        >
                          Time Zone
                        </label>
                        <select
                          id="ca-timezone"
                          value={formDraft.timezone}
                          onChange={(e) =>
                            setFormDraft((prev) => ({ ...prev, timezone: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                        >
                          <option value="America/Los_Angeles (PST)">
                            America/Los_Angeles (PST)
                          </option>
                          <option value="America/New_York (EST)">America/New_York (EST)</option>
                          <option value="UTC">UTC</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-late-policy"
                          className="font-label text-label-md text-on-surface"
                        >
                          Late Submission Policy
                        </label>
                        <select
                          id="ca-late-policy"
                          value={formDraft.latePolicy}
                          onChange={(e) =>
                            setFormDraft((prev) => ({ ...prev, latePolicy: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                        >
                          <option value="Allow with 10% daily penalty (up to 3 days)">
                            Allow with 10% daily penalty (up to 3 days)
                          </option>
                          <option value="Strict deadline cutoff">Strict deadline cutoff</option>
                          <option value="Allow late without penalty">
                            Allow late without penalty
                          </option>
                        </select>
                      </div>
                      <label className="flex items-center justify-between p-3 rounded-md bg-surface border border-outline cursor-pointer">
                        <div>
                          <p className="font-label text-label-md text-on-surface">
                            Open Immediately on Publish
                          </p>
                          <p className="font-body text-body-sm text-on-surface-muted">
                            Make visible to enrolled students
                          </p>
                        </div>
                        <input
                          type="checkbox"
                          checked={formDraft.openNow}
                          onChange={(e) =>
                            setFormDraft((prev) => ({ ...prev, openNow: e.target.checked }))
                          }
                          aria-label="Open immediately on publish"
                          className="w-4 h-4 rounded-sm text-primary focus:ring-primary"
                        />
                      </label>
                    </div>
                  </section>

                  {/* Section D: Grading Configuration */}
                  <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between border-b border-outline-subtle pb-3">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Section D — Grading Configuration
                      </h2>
                      <button
                        type="button"
                        onClick={() => setAddingCriterion((v) => !v)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          add
                        </span>
                        <span>Add Criterion</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-max-marks"
                          className="font-label text-label-md text-on-surface"
                        >
                          Maximum Marks <span className="text-error">*</span>
                        </label>
                        <input
                          id="ca-max-marks"
                          type="number"
                          min={1}
                          disabled={editingPublishedGuardrail}
                          value={formDraft.maxMarks}
                          onChange={(e) =>
                            setFormDraft((prev) => ({
                              ...prev,
                              maxMarks: Math.max(0, Number(e.target.value) || 0),
                            }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums disabled:opacity-60"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ca-feedback-mode"
                          className="font-label text-label-md text-on-surface"
                        >
                          Feedback Visibility
                        </label>
                        <select
                          id="ca-feedback-mode"
                          value={formDraft.feedbackMode}
                          onChange={(e) =>
                            setFormDraft((prev) => ({ ...prev, feedbackMode: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                        >
                          <option value="Release with marks">Release with marks</option>
                          <option value="Manual release">Manual release</option>
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5 sm:col-span-2">
                        <label
                          htmlFor="ca-resubmission"
                          className="font-label text-label-md text-on-surface"
                        >
                          Resubmission Policy
                        </label>
                        <select
                          id="ca-resubmission"
                          value={formDraft.resubmissionPolicy}
                          onChange={(e) =>
                            setFormDraft((prev) => ({
                              ...prev,
                              resubmissionPolicy: e.target.value,
                            }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                        >
                          <option value="Up to 2 attempts before due date">
                            Up to 2 attempts before due date
                          </option>
                          <option value="Single submission only">Single submission only</option>
                        </select>
                      </div>
                    </div>

                    {addingCriterion && (
                      <div className="p-4 rounded-md bg-surface border border-primary/40 flex flex-col gap-3">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                          <input
                            type="text"
                            value={newCritTitle}
                            onChange={(e) => setNewCritTitle(e.target.value)}
                            placeholder="Criterion title (e.g., Code Documentation)"
                            aria-label="Criterion title"
                            className="sm:col-span-5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm"
                          />
                          <input
                            type="text"
                            value={newCritDesc}
                            onChange={(e) => setNewCritDesc(e.target.value)}
                            placeholder="Short description..."
                            aria-label="Criterion description"
                            className="sm:col-span-5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm"
                          />
                          <input
                            type="number"
                            min={1}
                            value={newCritMarks}
                            onChange={(e) => setNewCritMarks(e.target.value)}
                            aria-label="Criterion marks"
                            className="sm:col-span-2 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm tabular-nums"
                          />
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setAddingCriterion(false)}
                            className="px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface-muted font-label text-label-sm cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleAddCriterion}
                            className="px-3 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-sm cursor-pointer"
                          >
                            Add to Rubric
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="flex flex-col gap-3">
                      {formDraft.rubricCriteria.map((crit) => (
                        <div
                          key={crit.id}
                          className="p-3.5 rounded-md bg-surface border border-outline grid grid-cols-1 sm:grid-cols-12 gap-3 items-center"
                        >
                          <div className="sm:col-span-4">
                            <p className="font-label text-label-md text-on-surface">{crit.title}</p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              {crit.description}
                            </p>
                          </div>
                          <div className="sm:col-span-5">
                            <span className="font-body text-body-sm text-on-surface-muted">
                              {crit.levelsSummary}
                            </span>
                          </div>
                          <div className="sm:col-span-3 flex items-center justify-end gap-2">
                            <span className="font-label text-label-md text-secondary tabular-nums">
                              {crit.marks} Marks
                            </span>
                            {formDraft.rubricCriteria.length > 1 && (
                              <button
                                type="button"
                                aria-label={`Remove ${crit.title}`}
                                onClick={() =>
                                  setFormDraft((prev) => ({
                                    ...prev,
                                    rubricCriteria: prev.rubricCriteria.filter(
                                      (c) => c.id !== crit.id
                                    ),
                                  }))
                                }
                                className="p-1 text-on-surface-muted hover:text-error cursor-pointer"
                              >
                                <span
                                  className="material-symbols-outlined text-[16px]"
                                  aria-hidden="true"
                                >
                                  close
                                </span>
                              </button>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                {/* Section E: Review & Publish Sticky Summary */}
                <aside className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-5 xl:sticky xl:top-24">
                  <div className="border-b border-outline-subtle pb-3">
                    <span className="font-label text-label-sm text-highlight">Section E</span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Review &amp; Publish
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted mt-1">
                      Verify assignment summary before publishing to students.
                    </p>
                  </div>

                  <dl className="flex flex-col gap-3 text-body-sm">
                    <div className="flex items-start justify-between gap-2">
                      <dt className="text-on-surface-muted">Title</dt>
                      <dd className="text-on-surface font-label text-label-md text-right">
                        {formDraft.title || 'Untitled Assignment'}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <dt className="text-on-surface-muted">Course</dt>
                      <dd className="text-on-surface text-right">{formDraft.course}</dd>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <dt className="text-on-surface-muted">Submission</dt>
                      <dd className="text-on-surface text-right">
                        {formDraft.submissionMode === 'File and Text Submission'
                          ? 'File & Text'
                          : formDraft.submissionMode}{' '}
                        ({formDraft.maxUploadSize.replace(' (Platform Max)', '')})
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <dt className="text-on-surface-muted">Due Date</dt>
                      <dd className="text-on-surface tabular-nums text-right">
                        {formDraft.dueDate} · {formDraft.dueTime}
                      </dd>
                    </div>
                    <div className="flex items-start justify-between gap-2">
                      <dt className="text-on-surface-muted">Total Marks</dt>
                      <dd className="text-secondary font-label text-label-md tabular-nums text-right">
                        {formDraft.maxMarks} Marks
                      </dd>
                    </div>
                  </dl>

                  <div className="pt-3 border-t border-outline-subtle flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          formDraft.title.trim().length < 3 ||
                          !formDraft.dueDate.trim() ||
                          formDraft.maxMarks < 1
                        ) {
                          setCreateValidationError(
                            'Please complete Assignment Title, Course Selection, Due Date, and Maximum Marks before publishing.'
                          );
                          return;
                        }
                        setCreateValidationError(null);
                        setPendingConfirm({
                          action: 'publish',
                          title: 'Publish Assignment?',
                          description: `"${formDraft.title.trim()}" will be published to ${formDraft.course} with a due date of ${formDraft.dueDate}.`,
                          confirmLabel: 'Confirm Publish',
                        });
                      }}
                      className="w-full py-2.5 px-4 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-lg cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        publish
                      </span>
                      <span>Publish Assignment</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setPreviewConfig({
                          title: formDraft.title || 'Untitled Assignment',
                          dueSummary: `${formatDueLabelFromIso(formDraft.dueDate, formDraft.dueTime)} PST`,
                          maxMarks: formDraft.maxMarks,
                          submissionMode: formDraft.submissionMode,
                          instructions: formDraft.instructions,
                          allowedFormats: formDraft.allowedFormats,
                          maxUploadSize: formDraft.maxUploadSize,
                          resubmissionPolicy: formDraft.resubmissionPolicy,
                        })
                      }
                      className="w-full py-2.5 px-4 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-md cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        visibility
                      </span>
                      <span>Preview as Student</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => saveFormAssignment('Draft')}
                      className="w-full py-2.5 px-4 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        save
                      </span>
                      <span>Save as Draft</span>
                    </button>
                  </div>
                </aside>
              </div>
            </section>
          )}

          {/* VIEW 3: ASSIGNMENT DETAILS & SUBMISSION TRACKING */}
          {viewState === 'details' && selectedAssignment && (
            <section
              aria-label="Assignment details and submission tracking"
              className="flex flex-col gap-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setViewState('default')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>All Assignments</span>
                  </button>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="font-headline text-headline-md text-on-background">
                        {selectedAssignment.title}
                      </h1>
                      {renderStatusBadge(selectedAssignment.status)}
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      {selectedAssignment.course} · {selectedAssignment.module}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenEditAssignment(selectedAssignment)}
                    className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      edit
                    </span>
                    <span>Edit Assignment</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPreviewConfig({
                        title: selectedAssignment.title,
                        dueSummary: `${selectedAssignment.dueLabel} PST`,
                        maxMarks: selectedAssignment.maxMarks,
                        submissionMode: selectedAssignment.submissionMode,
                        instructions: selectedAssignment.instructions,
                        allowedFormats: selectedAssignment.allowedFormats,
                        maxUploadSize: selectedAssignment.maxUploadSize,
                        resubmissionPolicy: selectedAssignment.resubmissionPolicy,
                      })
                    }
                    className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      visibility
                    </span>
                    <span>Preview as Student</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/evaluation-workspace')}
                    className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      rate_review
                    </span>
                    <span>Open Evaluation Workspace</span>
                  </button>
                </div>
              </div>

              {selectedAssignment.status === 'Published' && (
                <div className="rounded-md bg-surface-card border border-secondary/40 px-4 py-3 flex items-start gap-3">
                  <span
                    className="material-symbols-outlined text-[20px] text-secondary shrink-0 mt-0.5"
                    aria-hidden="true"
                  >
                    info
                  </span>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    This assignment is currently{' '}
                    <strong className="text-on-surface font-semibold">Published</strong> with
                    active student submissions. Instructions and due date extensions remain
                    editable; changing maximum marks or file formats is locked to protect existing
                    submissions.
                  </p>
                </div>
              )}

              {/* Assignment Overview Grid */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="rounded-lg bg-surface-card border border-outline p-4">
                  <p className="font-label text-label-md text-on-surface-muted">Published On</p>
                  <p className="font-headline text-title-md text-on-surface mt-1 tabular-nums">
                    {selectedAssignment.assignedDate}
                  </p>
                </div>
                <div className="rounded-lg bg-surface-card border border-outline p-4">
                  <p className="font-label text-label-md text-on-surface-muted">Due Date</p>
                  <p className="font-headline text-title-md text-warning mt-1 tabular-nums">
                    {selectedAssignment.dueLabel}
                  </p>
                </div>
                <div className="rounded-lg bg-surface-card border border-outline p-4">
                  <p className="font-label text-label-md text-on-surface-muted">Maximum Marks</p>
                  <p className="font-headline text-title-md text-on-surface mt-1 tabular-nums">
                    {selectedAssignment.maxMarks} Points
                  </p>
                </div>
                <div className="rounded-lg bg-surface-card border border-outline p-4">
                  <p className="font-label text-label-md text-on-surface-muted">Submission Mode</p>
                  <p className="font-headline text-title-md text-secondary mt-1">
                    {selectedAssignment.submissionMode === 'File and Text Submission'
                      ? 'File & Text'
                      : selectedAssignment.submissionMode}{' '}
                    ({selectedAssignment.allowedFormats})
                  </p>
                </div>
              </div>

              {/* Submission Tracking Table Card */}
              <section className="rounded-lg bg-surface-card border border-outline flex flex-col">
                <div className="p-4 sm:px-6 border-b border-outline flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Submission Tracking
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Monitor student uploads, late flags, and evaluation progress.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor="sub-search" className="sr-only">
                      Search student
                    </label>
                    <input
                      id="sub-search"
                      type="search"
                      value={subSearch}
                      onChange={(e) => setSubSearch(e.target.value)}
                      placeholder="Search student or ID..."
                      className="px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                    />

                    <label htmlFor="sub-status-filter" className="sr-only">
                      Filter submission status
                    </label>
                    <select
                      id="sub-status-filter"
                      value={subStatusFilter}
                      onChange={(e) => setSubStatusFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                    >
                      <option value="all">Submission: All</option>
                      <option value="Submitted">Submitted</option>
                      <option value="Submitted Late">Submitted Late</option>
                      <option value="Resubmitted">Resubmitted</option>
                      <option value="Under Review">Under Review</option>
                      <option value="Graded">Graded</option>
                      <option value="Not Submitted">Not Submitted</option>
                    </select>

                    <label htmlFor="eval-status-filter" className="sr-only">
                      Filter evaluation status
                    </label>
                    <select
                      id="eval-status-filter"
                      value={evalStatusFilter}
                      onChange={(e) => setEvalStatusFilter(e.target.value)}
                      className="px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                    >
                      <option value="all">Evaluation: All</option>
                      <option value="Pending">Pending</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Graded">Graded</option>
                    </select>
                  </div>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-outline bg-surface/40">
                        <th
                          scope="col"
                          className="py-3 px-5 font-label text-label-md text-on-surface-muted"
                        >
                          Student
                        </th>
                        <th
                          scope="col"
                          className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                        >
                          Student ID
                        </th>
                        <th
                          scope="col"
                          className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                        >
                          Submitted At
                        </th>
                        <th
                          scope="col"
                          className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                        >
                          Submission Status
                        </th>
                        <th
                          scope="col"
                          className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                        >
                          Evaluation Status
                        </th>
                        <th
                          scope="col"
                          className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                        >
                          Marks
                        </th>
                        <th
                          scope="col"
                          className="py-3 px-5 text-right font-label text-label-md text-on-surface-muted"
                        >
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-subtle">
                      {filteredSubmissions.map((s) => (
                        <tr key={s.id} className="hover:bg-surface/60">
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-2.5">
                              <span className="w-8 h-8 rounded-full bg-primary/20 border border-primary/40 text-highlight font-label text-label-sm inline-flex items-center justify-center shrink-0">
                                {s.initials}
                              </span>
                              <span className="font-label text-label-md text-on-surface">
                                {s.studentName}
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted tabular-nums">
                            {s.id}
                          </td>
                          <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted tabular-nums">
                            {s.submittedAt}
                          </td>
                          <td className="py-3.5 px-4 font-label text-label-sm text-on-surface">
                            {s.subStatus}
                          </td>
                          <td className="py-3.5 px-4 font-label text-label-sm text-secondary">
                            {s.evalStatus}
                          </td>
                          <td className="py-3.5 px-4 font-label text-label-md text-on-surface tabular-nums">
                            {s.marks}
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <button
                              type="button"
                              onClick={() => setEvaluatingSubmission(s)}
                              className="px-3 py-1.5 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              {s.evalStatus === 'Graded' ? 'View Submission' : 'Evaluate'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </section>
          )}
        </main>
      </div>

      {/* Modals */}
      <StudentAssignmentPreviewModal
        open={Boolean(previewConfig)}
        title={previewConfig?.title || ''}
        dueSummary={previewConfig?.dueSummary || ''}
        maxMarks={previewConfig?.maxMarks || 100}
        submissionMode={previewConfig?.submissionMode || 'File and Text Submission'}
        instructions={previewConfig?.instructions || ''}
        allowedFormats={previewConfig?.allowedFormats || '.zip, .pdf'}
        maxUploadSize={previewConfig?.maxUploadSize || '25 MB'}
        resubmissionPolicy={previewConfig?.resubmissionPolicy || 'Up to 2 attempts'}
        onClose={() => setPreviewConfig(null)}
      />

      <AssignmentConfirmModal
        pending={pendingConfirm}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={handleConfirmActionProceed}
      />

      <SubmissionEvaluationModal
        submission={evaluatingSubmission}
        assignmentTitle={selectedAssignment?.title || 'Assignment Evaluation'}
        maxMarks={selectedAssignment?.maxMarks || 100}
        onClose={() => setEvaluatingSubmission(null)}
        onSubmitGrade={handleSaveSubmissionGrade}
      />
    </div>
  );
};
