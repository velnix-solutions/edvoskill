import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  INITIAL_INSTRUCTOR_DASHBOARD,
  INSTRUCTOR_NAV_ITEMS,
  canAccessInstructorDashboard,
} from '../../data/instructorDashboardData';
import { getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  INITIAL_MANAGED_STUDENTS,
  STUDENT_MANAGEMENT_COURSES,
  appendStudentMessageNote,
  applyEnrollmentAction,
  buildStudentsCsv,
  computeStudentDirectoryMetrics,
  filterAndSortManagedStudents,
} from '../../data/studentManagementData';
import {
  AppRoute,
  EnrollmentActionKind,
  InstructorNavId,
  ManagedStudentRecord,
  ManagedStudentSort,
  ManagedStudentStatus,
  StudentManagementViewState,
  UserSession,
} from '../../types/edvoskill';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import { SupportModal } from '../dashboard/DashboardModals';
import {
  EnrollmentConfirmModal,
  ExportStudentsModal,
  StudentDetailModal,
} from './StudentManagementModals';

interface StudentManagementPageProps {
  initialCourseFilter?: string;
  session: UserSession | null;
  authToken: string | null;
  onNavigate: (route: AppRoute) => void;
  onOpenCourseBuilder: (courseId?: string) => void;
  onSignOut: () => void;
}

const WORKSPACE_STATES: { id: StudentManagementViewState; label: string }[] = [
  { id: 'default', label: 'Default Directory' },
  { id: 'loading', label: 'Loading' },
  { id: 'empty', label: 'No Students' },
  { id: 'denied', label: 'Permission Denied' },
  { id: 'error', label: 'Network Error' },
];

const STATUS_BADGE_MAP: Record<
  ManagedStudentStatus,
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

function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.\s+/i, '');
  const parts = cleaned.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ER';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const StudentManagementPage: React.FC<StudentManagementPageProps> = ({
  initialCourseFilter = 'all',
  session,
  authToken,
  onNavigate,
  onOpenCourseBuilder,
  onSignOut,
}) => {
  const isAuthorizedInstructor = canAccessInstructorDashboard(session);

  const [viewState, setViewState] = useState<StudentManagementViewState>('default');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [students, setStudents] = useState<ManagedStudentRecord[]>(INITIAL_MANAGED_STUDENTS);
  const [searchQuery, setSearchQuery] = useState('');
  const [courseFilter, setCourseFilter] = useState<string>(initialCourseFilter || 'all');
  const [statusFilter, setStatusFilter] = useState<'all' | ManagedStudentStatus>('all');
  const [sortBy, setSortBy] = useState<ManagedStudentSort>('recent');

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [pendingEnrollmentAction, setPendingEnrollmentAction] = useState<{
    student: ManagedStudentRecord;
    action: EnrollmentActionKind;
  } | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);

  const [announcerMsg, setAnnouncerMsg] = useState('');
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setCourseFilter(initialCourseFilter || 'all');
  }, [initialCourseFilter]);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!isAuthorizedInstructor || !authToken) return;
    let cancelled = false;
    fetch('/api/instructor/students', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((payload: { students?: ManagedStudentRecord[] } | null) => {
        if (!cancelled && Array.isArray(payload?.students)) {
          setStudents(payload.students);
        }
      })
      .catch(() => {
        // Keep seeded records offline
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthorizedInstructor, authToken]);

  const metrics = useMemo(() => computeStudentDirectoryMetrics(students), [students]);

  const filteredStudents = useMemo(
    () =>
      filterAndSortManagedStudents(students, {
        query: searchQuery,
        course: courseFilter,
        status: statusFilter,
        sort: sortBy,
      }),
    [students, searchQuery, courseFilter, statusFilter, sortBy]
  );

  const selectedStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) ?? null,
    [students, selectedStudentId]
  );

  // Strict RBAC Gate: Only authenticated instructor accounts can access Student Management
  if (!isAuthorizedInstructor) {
    const isLoggedInNonInstructor = Boolean(session);
    return (
      <div className="min-h-screen bg-background text-on-background flex flex-col items-center justify-center p-6">
        <div
          id="students-access-gate"
          className="w-full max-w-lg rounded-xl bg-surface-card border border-outline p-8 flex flex-col items-center text-center gap-5 shadow-2xl"
        >
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="inline-flex items-center gap-2.5 cursor-pointer"
          >
            <AuthBrandLogo />
            <span className="font-headline text-headline-sm text-on-surface">EdvoSkill</span>
          </button>

          <span className="w-14 h-14 rounded-full bg-surface-elevated border border-outline flex items-center justify-center text-warning">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              lock
            </span>
          </span>

          <div className="flex flex-col gap-2">
            <h1 className="font-headline text-headline-md text-on-surface">
              Instructor Login Required
            </h1>
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              {isLoggedInNonInstructor
                ? `Signed in as ${session?.name} (${session?.role}). Student Management is restricted to verified Instructor accounts.`
                : 'Student Management is only available when signed in with an Instructor account.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 w-full pt-1">
            {isLoggedInNonInstructor ? (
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
                  Return to {getPortalBreadcrumbLabel(session?.role)}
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

  const notifications = INITIAL_INSTRUCTOR_DASHBOARD.notifications;
  const unreadNotifCount = notifications.filter((n) => n.unread).length;

  const handleSelectNav = (navId: InstructorNavId) => {
    setMobileSidebarOpen(false);
    if (navId === 'students') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (navId === 'course-builder') {
      onOpenCourseBuilder('inst-ts-system-design');
    } else if (navId === 'assessment-builder') {
      onNavigate('/assessment-builder');
    } else if (navId === 'assignments') {
      onNavigate('/instructor-assignments');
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

  const handleClearFilters = () => {
    setSearchQuery('');
    setCourseFilter('all');
    setStatusFilter('all');
    setSortBy('recent');
  };

  const handleConfirmEnrollmentAction = async () => {
    if (!pendingEnrollmentAction) return;
    const { student, action } = pendingEnrollmentAction;
    let syncedFromServer = false;

    if (authToken) {
      try {
        const res = await fetch(`/api/instructor/students/${encodeURIComponent(student.id)}/action`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ action }),
        });
        if (res.ok) {
          const data = (await res.json()) as { students?: ManagedStudentRecord[] };
          if (Array.isArray(data.students)) {
            setStudents(data.students);
            syncedFromServer = true;
          }
        }
      } catch {
        // Fallback cleanly to local update
      }
    }

    if (!syncedFromServer) {
      setStudents((prev) => applyEnrollmentAction(prev, student.id, action));
    }
    if (action === 'remove' && selectedStudentId === student.id) {
      setSelectedStudentId(null);
    }

    const actionMessageMap: Record<EnrollmentActionKind, string> = {
      approve: `Approved enrollment for ${student.name}.`,
      suspend: `Suspended enrollment for ${student.name}.`,
      reinstate: `Reinstated enrollment for ${student.name}.`,
      remove: `Removed ${student.name} from ${student.course}.`,
    };
    const msg = actionMessageMap[action];
    setPendingEnrollmentAction(null);
    setFeedbackBanner(msg);
    setAnnouncerMsg(msg);
  };

  const handleSendMessage = async (studentId: string, message: string) => {
    let syncedFromServer = false;
    if (authToken) {
      try {
        const res = await fetch(`/api/instructor/students/${encodeURIComponent(studentId)}/message`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ message }),
        });
        if (res.ok) {
          const data = (await res.json()) as { students?: ManagedStudentRecord[] };
          if (Array.isArray(data.students)) {
            setStudents(data.students);
            syncedFromServer = true;
          }
        }
      } catch {
        // Apply locally
      }
    }

    if (!syncedFromServer) {
      setStudents((prev) => appendStudentMessageNote(prev, studentId, message));
    }
    const targetName = students.find((s) => s.id === studentId)?.name || 'student';
    const notice = `Message sent to ${targetName}.`;
    setFeedbackBanner(notice);
    setAnnouncerMsg(notice);
  };

  const handleStartExport = (format: 'csv' | 'json') => {
    const content =
      format === 'csv'
        ? buildStudentsCsv(filteredStudents)
        : JSON.stringify(filteredStudents, null, 2);
    const mimeType = format === 'csv' ? 'text/csv;charset=utf-8' : 'application/json;charset=utf-8';
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `edvoskill-students-2026-12-06.${format}`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);

    setAnnouncerMsg(`Exported ${filteredStudents.length} students as ${format.toUpperCase()}.`);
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
              const active = item.id === 'students';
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
              onClick={() => setSupportModalOpen(true)}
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
        {/* Top Header */}
        <header className="sticky top-0 z-30 bg-background/95 backdrop-blur-md border-b border-outline px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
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
                <span className="text-highlight">Students</span>
              </nav>
              <p className="font-headline text-headline-sm text-on-background">
                Student Management
              </p>
            </div>
          </div>

          <div className="relative flex-1 max-w-md order-3 md:order-2 w-full md:w-auto">
            <label htmlFor="sm-header-search" className="sr-only">
              Global search
            </label>
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id="sm-header-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search students by name, email, or ID..."
              className="w-full pl-10 pr-4 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
            />
          </div>

          <div className="flex items-center gap-2.5 order-2 md:order-3">
            {/* Notifications */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  notifications
                </span>
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-secondary text-on-secondary font-label text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadNotifCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-xl bg-surface border border-outline shadow-2xl p-4 z-40 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-lg text-on-surface">
                      Instructor Alerts
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        onNavigate('/notifications');
                      }}
                      className="font-label text-label-sm text-highlight hover:underline cursor-pointer"
                    >
                      View All
                    </button>
                  </div>
                  <div className="flex flex-col gap-2">
                    {notifications.map((n) => (
                      <div
                        key={n.id}
                        className="rounded-md bg-surface-card border border-outline-subtle p-3"
                      >
                        <p className="font-label text-label-md text-on-surface">{n.title}</p>
                        <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                          {n.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              aria-label="Help"
              onClick={() => setSupportModalOpen(true)}
              className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                help
              </span>
            </button>

            {/* Profile Dropdown */}
            <div className="relative" ref={profileRef}>
              <button
                type="button"
                aria-label="Instructor profile"
                aria-expanded={profileOpen}
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="inline-flex items-center gap-2 p-1 pr-2.5 rounded-full bg-surface-card border border-outline hover:bg-surface-elevated cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="w-8 h-8 rounded-full bg-primary/25 border border-primary/50 text-on-surface font-label text-label-md flex items-center justify-center">
                  {instructorInitials}
                </span>
                <span className="hidden sm:inline font-label text-label-md text-on-surface">
                  {shortHeaderName}
                </span>
                <span
                  className="material-symbols-outlined text-[16px] text-on-surface-muted hidden sm:inline"
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-xl bg-surface border border-outline shadow-2xl p-2 z-40 flex flex-col gap-1">
                  <div className="px-3 py-2 border-b border-outline-subtle">
                    <p className="font-label text-label-md text-on-surface truncate">
                      {instructorName}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-muted truncate">
                      {session?.email || 'instructor@edvoskill.edu'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('/instructor-dashboard');
                    }}
                    className="px-3 py-2 rounded-md text-left font-label text-label-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card cursor-pointer"
                  >
                    Instructor Dashboard
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('/settings');
                    }}
                    className="px-3 py-2 rounded-md text-left font-label text-label-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card cursor-pointer"
                  >
                    Profile &amp; Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onSignOut();
                      onNavigate('/login');
                    }}
                    className="px-3 py-2 rounded-md text-left font-label text-label-md text-error hover:bg-surface-card cursor-pointer"
                  >
                    Sign Out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main
          id="student-management-workspace"
          className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-7 max-w-[1440px] w-full mx-auto"
        >
          <div aria-live="polite" className="sr-only">
            {announcerMsg}
          </div>

          {/* Workspace State Preview Bar */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-muted">Workspace State:</span>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Preview student management states"
            >
              {WORKSPACE_STATES.map((item) => {
                const active = viewState === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setViewState(item.id)}
                    className={`px-2.5 py-1 rounded-md font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action Feedback Banner */}
          {feedbackBanner && (
            <div
              role="status"
              className="rounded-md bg-surface-card border border-secondary/50 px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                  check_circle
                </span>
                <p className="font-body text-body-sm text-on-surface">{feedbackBanner}</p>
              </div>
              <button
                type="button"
                aria-label="Dismiss status"
                onClick={() => setFeedbackBanner(null)}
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
            <section
              className="flex flex-col gap-6 animate-pulse motion-reduce:animate-none"
              aria-label="Loading student directory"
            >
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
              </div>
              <div className="h-72 rounded-lg bg-surface-card border border-outline" />
            </section>
          )}

          {/* Network Error State */}
          {viewState === 'error' && (
            <section className="rounded-lg bg-surface-card border border-error/60 p-10 text-center flex flex-col items-center gap-4">
              <span className="material-symbols-outlined text-[40px] text-error" aria-hidden="true">
                cloud_off
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Student Directory
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                We could not retrieve student enrollment records right now. Please try again.
              </p>
              <button
                type="button"
                onClick={() => setViewState('default')}
                className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </section>
          )}

          {/* Permission Denied State */}
          {viewState === 'denied' && (
            <section className="rounded-lg bg-surface-card border border-warning/60 p-10 text-center flex flex-col items-center gap-4">
              <span className="material-symbols-outlined text-[40px] text-warning" aria-hidden="true">
                lock
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">Access Restricted</h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                You do not have instructor permission to view student records for the selected
                course.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/instructor-dashboard')}
                className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Back to Dashboard
              </button>
            </section>
          )}

          {/* Empty State */}
          {viewState === 'empty' && (
            <section className="rounded-lg bg-surface-card border border-outline p-10 text-center flex flex-col items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-primary-container border border-primary/40 flex items-center justify-center text-on-primary-container">
                <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                  groups
                </span>
              </div>
              <h2 className="font-headline text-headline-md text-on-surface">No Students Yet</h2>
              <p className="font-body text-body-md text-on-surface-muted max-w-lg text-pretty">
                Students enrolled in your courses will appear here. Start by creating and publishing
                a course.
              </p>
              <button
                type="button"
                onClick={() => onOpenCourseBuilder('inst-ts-system-design')}
                className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Manage Courses
              </button>
            </section>
          )}

          {/* Default Student Management Content */}
          {viewState === 'default' && (
            <div id="sm-main-content" className="flex flex-col gap-7">
              {/* 4. Page Header */}
              <section className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background">
                    Student Management
                  </h1>
                  <p className="font-body text-body-md text-on-surface-muted max-w-2xl text-pretty">
                    Monitor enrolled learners, review their progress, and manage student engagement
                    across your courses.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('/instructor-dashboard')}
                    className="px-4 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Manage Courses
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportOpen(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    <span>Export Students</span>
                  </button>
                </div>
              </section>

              {/* 5. Student Overview Metrics (4 Cards) */}
              <section
                aria-label="Student overview metrics"
                className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
              >
                <div className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Students
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                      groups
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.totalStudents}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Unique enrolled learners
                  </p>
                </div>

                <div className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Active Students
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                      trending_up
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.activeStudents}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Active in last 7 days
                  </p>
                </div>

                <div className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Requiring Attention
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-warning" aria-hidden="true">
                      priority_high
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.requiringAttention}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">Inactive 5+ days</p>
                </div>

                <div className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Pending Enrollments
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                      person_add
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.pendingEnrollments}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">Awaiting approval</p>
                </div>
              </section>

              {/* 6. Course-Based Student Filters */}
              <section
                aria-label="Filter students"
                className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-3"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3 items-center">
                  <div className="relative xl:col-span-3">
                    <label htmlFor="sm-search" className="sr-only">
                      Search students
                    </label>
                    <span
                      className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    >
                      search
                    </span>
                    <input
                      id="sm-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search name, email, or ID..."
                      className="w-full pl-9 pr-3 py-2 rounded-md bg-surface border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                    />
                  </div>

                  <div className="xl:col-span-3">
                    <label htmlFor="sm-course-filter" className="sr-only">
                      Filter by course
                    </label>
                    <select
                      id="sm-course-filter"
                      value={courseFilter}
                      onChange={(e) => setCourseFilter(e.target.value)}
                      className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                    >
                      <option value="all">All Courses</option>
                      {STUDENT_MANAGEMENT_COURSES.map((courseName) => (
                        <option key={courseName} value={courseName}>
                          {courseName}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="xl:col-span-2">
                    <label htmlFor="sm-status-filter" className="sr-only">
                      Filter by enrollment status
                    </label>
                    <select
                      id="sm-status-filter"
                      value={statusFilter}
                      onChange={(e) =>
                        setStatusFilter(e.target.value as 'all' | ManagedStudentStatus)
                      }
                      className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                    >
                      <option value="all">All Statuses</option>
                      <option value="active">Active</option>
                      <option value="pending">Pending</option>
                      <option value="completed">Completed</option>
                      <option value="suspended">Suspended</option>
                    </select>
                  </div>

                  <div className="xl:col-span-2">
                    <label htmlFor="sm-sort" className="sr-only">
                      Sort students
                    </label>
                    <select
                      id="sm-sort"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as ManagedStudentSort)}
                      className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                    >
                      <option value="recent">Recently Enrolled</option>
                      <option value="alpha">Name A–Z</option>
                      <option value="high">Highest Progress</option>
                      <option value="low">Lowest Progress</option>
                    </select>
                  </div>

                  <div className="xl:col-span-2 flex justify-end">
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="w-full xl:w-auto px-3.5 py-2 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-outline-subtle">
                  <span className="font-label text-label-md text-on-surface-muted tabular-nums">
                    {filteredStudents.length}{' '}
                    {filteredStudents.length === 1 ? 'student' : 'students'} shown
                  </span>
                </div>
              </section>

              {/* 7. Student Directory Table + Mobile Cards + Empty Filtered State */}
              {filteredStudents.length === 0 ? (
                <section className="rounded-lg bg-surface-card border border-outline p-10 text-center flex flex-col items-center gap-3">
                  <span
                    className="material-symbols-outlined text-[36px] text-on-surface-muted"
                    aria-hidden="true"
                  >
                    search_off
                  </span>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    No Students Found
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                    No enrolled students match your current search or filters.
                  </p>
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Clear Filters
                  </button>
                </section>
              ) : (
                <>
                  {/* Desktop/Tablet Table */}
                  <section
                    id="sm-table-wrap"
                    aria-label="Student directory"
                    className="hidden md:block rounded-lg bg-surface-card border border-outline overflow-x-auto"
                  >
                    <table className="w-full text-left border-collapse min-w-[900px]">
                      <thead>
                        <tr className="border-b border-outline bg-surface font-label text-label-md text-on-surface-muted">
                          <th className="py-3.5 px-4">Student</th>
                          <th className="py-3.5 px-4">Course</th>
                          <th className="py-3.5 px-4">Enrollment Date</th>
                          <th className="py-3.5 px-4">Progress</th>
                          <th className="py-3.5 px-4">Last Activity</th>
                          <th className="py-3.5 px-4">Status</th>
                          <th className="py-3.5 px-4 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-subtle font-body text-body-sm">
                        {filteredStudents.map((student) => {
                          const badge = STATUS_BADGE_MAP[student.status];
                          return (
                            <tr key={student.id} className="hover:bg-surface/60">
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-3">
                                  <span className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container font-label text-label-md flex items-center justify-center shrink-0">
                                    {student.initials}
                                  </span>
                                  <div>
                                    <p className="font-label text-label-md text-on-surface">
                                      {student.name}
                                    </p>
                                    <p className="font-label text-label-sm text-on-surface-muted tabular-nums">
                                      {student.id}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-on-surface-muted">{student.course}</td>
                              <td className="py-3.5 px-4 text-on-surface-muted tabular-nums">
                                {student.enrolledLabel}
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-2">
                                  <div className="w-20 h-1.5 rounded-full bg-surface-elevated overflow-hidden">
                                    <div
                                      className="h-full bg-secondary rounded-full"
                                      style={{ width: `${student.progress}%` }}
                                    />
                                  </div>
                                  <span className="font-label text-label-sm text-on-surface tabular-nums">
                                    {student.progress}%
                                  </span>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 text-on-surface-muted tabular-nums">
                                {student.lastActivity}
                              </td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`px-2.5 py-0.5 rounded-md font-label text-label-sm whitespace-nowrap ${badge.className}`}
                                >
                                  {badge.label}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                <div className="inline-flex items-center gap-2.5">
                                  {student.status === 'pending' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setPendingEnrollmentAction({ student, action: 'approve' })
                                      }
                                      className="px-2.5 py-1 rounded-md bg-primary text-on-primary font-label text-label-sm hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                                    >
                                      Approve
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setSelectedStudentId(student.id)}
                                    className="font-label text-label-md text-highlight hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                                  >
                                    Profile
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </section>

                  {/* Mobile Student Cards */}
                  <section
                    id="sm-mobile-cards"
                    aria-label="Student directory cards"
                    className="md:hidden flex flex-col gap-3"
                  >
                    {filteredStudents.map((student) => {
                      const badge = STATUS_BADGE_MAP[student.status];
                      return (
                        <article
                          key={student.id}
                          className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-3"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="w-9 h-9 rounded-full bg-primary-container text-on-primary-container font-label text-label-md flex items-center justify-center shrink-0">
                                {student.initials}
                              </span>
                              <div className="min-w-0">
                                <p className="font-label text-label-lg text-on-surface truncate">
                                  {student.name}
                                </p>
                                <p className="font-body text-body-sm text-on-surface-muted truncate">
                                  {student.course}
                                </p>
                              </div>
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-md font-label text-label-sm whitespace-nowrap shrink-0 ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          </div>
                          <div className="flex items-center justify-between gap-2 font-body text-body-sm text-on-surface-muted tabular-nums">
                            <span>Progress: {student.progress}%</span>
                            <span>{student.lastActivity}</span>
                          </div>
                          <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline-subtle">
                            {student.status === 'pending' && (
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingEnrollmentAction({ student, action: 'approve' })
                                }
                                className="px-3 py-1.5 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Approve
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setSelectedStudentId(student.id)}
                              className="px-3 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              View Profile
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </section>
                </>
              )}
            </div>
          )}
        </main>
      </div>

      <StudentDetailModal
        student={selectedStudent}
        onClose={() => setSelectedStudentId(null)}
        onRequestEnrollmentAction={(student, action) => {
          setSelectedStudentId(null);
          setPendingEnrollmentAction({ student, action });
        }}
        onSendMessage={handleSendMessage}
      />

      <EnrollmentConfirmModal
        pendingAction={pendingEnrollmentAction}
        onClose={() => setPendingEnrollmentAction(null)}
        onConfirm={() => void handleConfirmEnrollmentAction()}
      />

      <ExportStudentsModal
        open={exportOpen}
        studentCount={filteredStudents.length}
        onClose={() => setExportOpen(false)}
        onStartExport={handleStartExport}
      />

      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
