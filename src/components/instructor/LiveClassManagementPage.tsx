import React, { useEffect, useMemo, useState } from 'react';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import { CourseCoverArt } from '../courses/CourseArtwork';
import { SupportModal } from '../dashboard/DashboardModals';
import {
  INITIAL_MANAGED_LIVE_SESSIONS,
  LIVE_MANAGEMENT_COURSES,
  buildAttendanceCsv,
  cloneManagedLiveSessions,
  computeLiveClassOverviewMetrics,
  computeLiveSessionDurationMinutes,
  createManagedLiveSession,
  filterManagedLiveSessions,
  formatIsoDateLabel,
  validateScheduleLiveInput,
} from '../../data/liveClassManagementData';
import {
  INITIAL_INSTRUCTOR_DASHBOARD,
  INSTRUCTOR_NAV_ITEMS,
  canAccessInstructorDashboard,
} from '../../data/instructorDashboardData';
import { getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  AppRoute,
  InstructorNavId,
  LiveCalendarMode,
  LiveClassManagementViewState,
  ManagedLiveSessionRecord,
  ManagedLiveSessionStatus,
  ScheduleLiveSessionInput,
  UserSession,
} from '../../types/edvoskill';

interface LiveClassManagementPageProps {
  session: UserSession | null;
  authToken: string | null;
  onNavigate: (route: AppRoute) => void;
  onOpenCourseBuilder: (courseId?: string) => void;
  onOpenStudents: (courseFilter?: string) => void;
  onOpenLiveClassroom: (sessionId?: string) => void;
  onSignOut: () => void;
}

const WORKSPACE_VIEW_STATES: { id: LiveClassManagementViewState; label: string }[] = [
  { id: 'default', label: 'Sessions' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'schedule', label: 'Schedule Form' },
  { id: 'details', label: 'Details & Attendance' },
  { id: 'preclass', label: 'Pre-Class Setup' },
  { id: 'empty', label: 'Empty' },
  { id: 'loading', label: 'Loading' },
  { id: 'error', label: 'Error' },
  { id: 'denied', label: 'Restricted' },
];

const STATUS_TABS: { id: 'all' | ManagedLiveSessionStatus; label: string }[] = [
  { id: 'all', label: 'All Sessions' },
  { id: 'Upcoming', label: 'Upcoming' },
  { id: 'Live Now', label: 'Live Now' },
  { id: 'Completed', label: 'Completed' },
  { id: 'Cancelled', label: 'Cancelled' },
];

const CALENDAR_MODES: LiveCalendarMode[] = ['Month', 'Week', 'Day'];

const WEEK_DATES_DEC_2026: { iso: string; label: string; isToday?: boolean }[] = [
  { iso: '2026-12-06', label: 'Dec 06 (Today)', isToday: true },
  { iso: '2026-12-07', label: 'Dec 07' },
  { iso: '2026-12-08', label: 'Dec 08' },
  { iso: '2026-12-09', label: 'Dec 09' },
  { iso: '2026-12-10', label: 'Dec 10' },
  { iso: '2026-12-11', label: 'Dec 11' },
  { iso: '2026-12-12', label: 'Dec 12' },
];

const DEFAULT_SCHEDULE_FORM: ScheduleLiveSessionInput = {
  title: 'Distributed Consensus Office Hours',
  course: 'Distributed Databases',
  moduleLabel: 'Module 4: Raft Consensus',
  dateIso: '2026-12-14',
  startTime: '14:00',
  endTime: '15:00',
  timezone: 'PST (UTC-08:00)',
  enrolledOnly: true,
  waitingRoom: true,
  allowChatQa: true,
  recordWithConsent: true,
};

function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.\s+/i, '');
  const parts = cleaned.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ER';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function renderStatusBadge(status: ManagedLiveSessionStatus) {
  if (status === 'Live Now') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-secondary/15 text-secondary font-label text-label-sm whitespace-nowrap shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-secondary" aria-hidden="true" />
        Live Now
      </span>
    );
  }
  if (status === 'Cancelled') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-error/15 text-error font-label text-label-sm whitespace-nowrap shrink-0">
        Cancelled
      </span>
    );
  }
  if (status === 'Completed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm whitespace-nowrap shrink-0">
        Completed
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-primary/15 text-highlight font-label text-label-sm whitespace-nowrap shrink-0">
      Upcoming
    </span>
  );
}

export const LiveClassManagementPage: React.FC<LiveClassManagementPageProps> = ({
  session,
  authToken,
  onNavigate,
  onOpenCourseBuilder,
  onOpenStudents,
  onOpenLiveClassroom,
  onSignOut,
}) => {
  const hasAccess = canAccessInstructorDashboard(session);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [viewState, setViewState] = useState<LiveClassManagementViewState>('default');

  const [sessions, setSessions] = useState<ManagedLiveSessionRecord[]>(() =>
    cloneManagedLiveSessions(INITIAL_MANAGED_LIVE_SESSIONS)
  );
  const [selectedSessionId, setSelectedSessionId] = useState<string>('LC-00');

  const [activeTab, setActiveTab] = useState<'all' | ManagedLiveSessionStatus>('all');
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [calendarMode, setCalendarMode] = useState<LiveCalendarMode>('Week');
  const [selectedCalendarDateIso, setSelectedCalendarDateIso] = useState<string>('2026-12-06');

  const [scheduleForm, setScheduleForm] = useState<ScheduleLiveSessionInput>(DEFAULT_SCHEDULE_FORM);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [isSubmittingSchedule, setIsSubmittingSchedule] = useState(false);

  const [micReady, setMicReady] = useState(false);
  const [camReady, setCamReady] = useState(false);

  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; icon: string } | null>(null);
  const [announcerMsg, setAnnouncerMsg] = useState('');

  const notify = (message: string, icon = 'check_circle') => {
    setToast({ message, icon });
    setAnnouncerMsg(message);
  };

  useEffect(() => {
    if (!authToken || !hasAccess) return;
    let cancelled = false;
    fetch('/api/instructor/live-classes', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { sessions?: ManagedLiveSessionRecord[] } | null) => {
        if (!cancelled && Array.isArray(data?.sessions) && data.sessions.length > 0) {
          setSessions(data.sessions);
        }
      })
      .catch(() => {
        // Retain seeded baseline if server request fails transiently
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, hasAccess]);

  const overviewMetrics = useMemo(() => computeLiveClassOverviewMetrics(sessions), [sessions]);

  const cardSessions = useMemo(() => {
    if (viewState === 'empty') return [];
    const matching = filterManagedLiveSessions(sessions, {
      tab: activeTab,
      course: courseFilter,
      query: searchQuery,
    });
    return activeTab === 'all' ? matching.filter((s) => s.status !== 'Completed') : matching;
  }, [sessions, activeTab, courseFilter, searchQuery, viewState]);

  const pastSessions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return sessions.filter((s) => {
      if (s.status !== 'Completed') return false;
      if (courseFilter !== 'all' && s.course !== courseFilter) return false;
      if (q && !s.title.toLowerCase().includes(q) && !s.course.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [sessions, courseFilter, searchQuery]);

  const selectedSession = useMemo(() => {
    return (
      sessions.find((s) => s.id === selectedSessionId) ||
      sessions.find((s) => s.status === 'Completed') ||
      sessions[0]
    );
  }, [sessions, selectedSessionId]);

  const hasDateConflict = useMemo(() => {
    if (!scheduleForm.dateIso) return false;
    return sessions.some(
      (s) =>
        s.status !== 'Cancelled' &&
        s.dateIso === scheduleForm.dateIso &&
        s.timeWindowLabel.startsWith(scheduleForm.startTime)
    );
  }, [sessions, scheduleForm.dateIso, scheduleForm.startTime]);

  const monthDaysDec2026 = useMemo(() => {
    return Array.from({ length: 31 }, (_, i) => {
      const dayNum = i + 1;
      const iso = `2026-12-${String(dayNum).padStart(2, '0')}`;
      return {
        iso,
        dayNum,
        label: `Dec ${String(dayNum).padStart(2, '0')}${iso === '2026-12-06' ? ' (Today)' : ''}`,
      };
    });
  }, []);

  // Strict Instructor RBAC gate
  if (!hasAccess) {
    const isLoggedInNonInstructor = Boolean(session);
    return (
      <div className="min-h-screen bg-background text-on-background flex items-center justify-center p-6">
        <div className="w-full max-w-lg rounded-xl bg-surface-card border border-outline p-8 flex flex-col items-center text-center gap-5 shadow-2xl">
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
              {isLoggedInNonInstructor
                ? `You are currently signed in as ${session?.name} (${session?.role}). Switch to an Instructor account to schedule and host live classes.`
                : 'Sign in with an Instructor account to manage schedules, live sessions, and cohort attendance.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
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
  const unreadNotifCount = INITIAL_INSTRUCTOR_DASHBOARD.notifications.filter((n) => n.unread).length;

  const handleSelectNav = (navId: InstructorNavId) => {
    setMobileSidebarOpen(false);
    if (navId === 'live-classes') {
      setViewState('default');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (navId === 'course-builder') {
      onOpenCourseBuilder('inst-ts-system-design');
    } else if (navId === 'students') {
      onOpenStudents('all');
    } else if (navId === 'assessment-builder') {
      onNavigate('/assessment-builder');
    } else if (navId === 'assignments') {
      onNavigate('/instructor-assignments');
    } else if (navId === 'evaluation') {
      onNavigate('/evaluation-workspace');
    } else if (navId === 'analytics') {
      onNavigate('/instructor-analytics');
    } else {
      onNavigate('/instructor-dashboard');
    }
  };

  const handleClearFilters = () => {
    setActiveTab('all');
    setCourseFilter('all');
    setSearchQuery('');
    setViewState('default');
  };

  const handleCopySessionLink = (target: ManagedLiveSessionRecord) => {
    const shareUrl = `${window.location.origin}/live-classroom?session=${encodeURIComponent(
      target.classroomSessionId
    )}&id=${encodeURIComponent(target.id)}`;
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl).catch(() => {
        // Ignore clipboard denial in restricted iframe contexts
      });
    }
    notify(`Invitation link copied for "${target.title}".`, 'link');
  };

  const handleOpenDetails = (sessionItem: ManagedLiveSessionRecord) => {
    setSelectedSessionId(sessionItem.id);
    setViewState('details');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenPreclass = (sessionItem: ManagedLiveSessionRecord) => {
    setSelectedSessionId(sessionItem.id);
    setViewState('preclass');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExportAttendance = () => {
    if (!selectedSession) return;
    const csv = buildAttendanceCsv(selectedSession);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `edvoskill-attendance-${selectedSession.id.toLowerCase()}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    notify(`Attendance CSV exported for "${selectedSession.title}".`, 'download_done');
  };

  const handleValidateAndPromptSchedule = () => {
    const validation = validateScheduleLiveInput(scheduleForm);
    if (!validation.valid) {
      setScheduleError(validation.error);
      return;
    }
    setScheduleError(null);
    setConfirmModalOpen(true);
  };

  const handleConfirmSchedule = async () => {
    setIsSubmittingSchedule(true);
    let createdFromServer: ManagedLiveSessionRecord | null = null;

    if (authToken) {
      try {
        const res = await fetch('/api/instructor/live-classes', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(scheduleForm),
        });
        if (res.ok) {
          const data = (await res.json()) as { session?: ManagedLiveSessionRecord };
          if (data.session) {
            createdFromServer = data.session;
          }
        }
      } catch {
        // Fall back to local creation below
      }
    }

    const newRecord =
      createdFromServer ?? createManagedLiveSession(scheduleForm, sessions.length);
    setSessions((prev) => [newRecord, ...prev]);
    setSelectedSessionId(newRecord.id);
    setConfirmModalOpen(false);
    setIsSubmittingSchedule(false);
    setActiveTab('all');
    setCourseFilter('all');
    setViewState('default');
    notify(`Live class "${newRecord.title}" scheduled successfully.`, 'event_available');
  };

  const selectedSessionAttendanceStats = (() => {
    if (!selectedSession) {
      return { eligible: 0, attended: 0, notAttended: 0, rateLabel: '0.0%' };
    }
    const eligible = selectedSession.eligibleCount;
    const attended =
      selectedSession.status === 'Completed' || selectedSession.status === 'Live Now'
        ? selectedSession.participants
        : selectedSession.attendance.filter((r) => r.status === 'Attended').length;
    const notAttended = Math.max(0, eligible - attended);
    const rateLabel = eligible > 0 ? `${((attended / eligible) * 100).toFixed(1)}%` : '0.0%';
    return { eligible, attended, notAttended, rateLabel };
  })();

  const reviewTzShort = scheduleForm.timezone.split(' ')[0] || 'PST';
  const reviewDuration = computeLiveSessionDurationMinutes(
    scheduleForm.startTime,
    scheduleForm.endTime
  );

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
                  <span className="font-headline text-headline-sm text-on-surface leading-none whitespace-nowrap">
                    EdvoSkill
                  </span>
                  <span className="font-label text-label-md text-on-surface-muted mt-0.5 whitespace-nowrap">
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
              const active = item.id === 'live-classes';
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleSelectNav(item.id)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-lg text-left transition-colors duration-150 cursor-pointer ${
                    sidebarCollapsed ? 'justify-center' : ''
                  } ${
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
              title="Notifications"
              onClick={() => {
                setMobileSidebarOpen(false);
                onNavigate('/notifications');
              }}
              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card font-label text-label-md cursor-pointer ${
                sidebarCollapsed ? 'justify-center' : ''
              }`}
            >
              <span className="flex items-center gap-3">
                <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                  notifications
                </span>
                {!sidebarCollapsed && <span className="whitespace-nowrap">Notifications</span>}
              </span>
              {!sidebarCollapsed && unreadNotifCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-surface-elevated text-highlight font-label text-label-sm tabular-nums">
                  {unreadNotifCount}
                </span>
              )}
            </button>
            <button
              type="button"
              title="Help & Support"
              onClick={() => {
                setMobileSidebarOpen(false);
                setSupportModalOpen(true);
              }}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card font-label text-label-md text-left cursor-pointer ${
                sidebarCollapsed ? 'justify-center' : ''
              }`}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                help
              </span>
              {!sidebarCollapsed && <span className="whitespace-nowrap">Help &amp; Support</span>}
            </button>
            <button
              type="button"
              title="Profile & Settings"
              onClick={() => {
                setMobileSidebarOpen(false);
                onNavigate('/settings');
              }}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card font-label text-label-md text-left cursor-pointer ${
                sidebarCollapsed ? 'justify-center' : ''
              }`}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                settings
              </span>
              {!sidebarCollapsed && <span className="whitespace-nowrap">Profile &amp; Settings</span>}
            </button>
          </div>
        </div>

        <div className="p-4 border-t border-outline-subtle flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <span className="w-9 h-9 rounded-full bg-primary-container border border-primary/50 text-on-primary-container font-label text-label-md flex items-center justify-center shrink-0">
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
              <nav aria-label="Breadcrumb" className="font-label text-label-md text-on-surface-muted flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigate('/instructor-dashboard')}
                  className="hover:text-on-surface cursor-pointer"
                >
                  Instructor Portal
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-highlight">Live Classes</span>
              </nav>
              <p className="font-headline text-headline-sm text-on-background">
                Live Class Management
              </p>
            </div>
          </div>

          <div className="relative basis-full md:basis-auto md:flex-1 max-w-none md:max-w-md order-3 md:order-2">
            <label htmlFor="lc-header-search" className="sr-only">
              Global search
            </label>
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id="lc-header-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (viewState !== 'default') setViewState('default');
              }}
              placeholder="Search live sessions by title or course..."
              className="w-full pl-10 pr-4 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
            />
          </div>

          <div className="flex items-center gap-2.5 order-2 md:order-3">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => onNavigate('/notifications')}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                notifications
              </span>
              {unreadNotifCount > 0 && (
                <span
                  className="absolute top-2 right-2 w-2 h-2 rounded-full bg-secondary ring-2 ring-surface-card"
                  aria-hidden="true"
                />
              )}
            </button>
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
            <button
              type="button"
              onClick={() => onNavigate('/settings')}
              aria-label="Instructor profile"
              className="inline-flex items-center gap-2 p-1 sm:pr-2.5 rounded-full bg-surface-card border border-outline hover:bg-surface-elevated cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="w-8 h-8 rounded-full bg-primary text-on-primary font-label text-label-sm flex items-center justify-center">
                {instructorInitials}
              </span>
              <span className="hidden sm:inline font-label text-label-md text-on-surface">
                {shortHeaderName}
              </span>
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main
          id="live-class-workspace"
          className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto"
        >
          <div aria-live="polite" className="sr-only">
            {announcerMsg}
          </div>

          {/* Workspace State Bar */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-muted">Workspace View:</span>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Preview live class management states"
            >
              {WORKSPACE_VIEW_STATES.map((item) => {
                const active = viewState === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setViewState(item.id);
                      if (item.id === 'schedule') setScheduleError(null);
                    }}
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

          {/* Toast Notification */}
          {toast && (
            <div
              role="status"
              className="rounded-md bg-surface-elevated border border-secondary/50 px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[20px] text-secondary" aria-hidden="true">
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
              className="flex flex-col gap-6 animate-pulse motion-reduce:animate-none"
              aria-label="Loading live classes"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div key={idx} className="h-24 rounded-lg bg-surface-card border border-outline" />
                ))}
              </div>
              <div className="h-72 rounded-lg bg-surface-card border border-outline" />
            </section>
          )}

          {/* ERROR STATE */}
          {viewState === 'error' && (
            <section className="rounded-lg bg-surface-card border border-error/60 p-10 text-center flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-[40px] text-error" aria-hidden="true">
                cloud_off
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Live Sessions
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                Session scheduling records could not be retrieved right now. Check your connection
                and retry.
              </p>
              <button
                type="button"
                onClick={() => setViewState('default')}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </section>
          )}

          {/* RESTRICTED STATE */}
          {viewState === 'denied' && (
            <section className="rounded-lg bg-surface-card border border-warning/60 p-10 text-center flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-[40px] text-warning" aria-hidden="true">
                lock
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Live Classroom Access Restricted
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                Your account does not have permission to schedule or host live classes for this
                course.
              </p>
              <button
                type="button"
                onClick={() => setViewState('default')}
                className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Return
              </button>
            </section>
          )}

          {/* ========================================================= */}
          {/* VIEW 1: SESSIONS OVERVIEW                                 */}
          {/* ========================================================= */}
          {(viewState === 'default' || viewState === 'empty') && (
            <div className="flex flex-col gap-6">
              {/* Page Header */}
              <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background text-balance">
                    Live Class Management
                  </h1>
                  <p className="font-body text-body-md text-on-surface-muted text-pretty">
                    Schedule, manage, and deliver engaging virtual learning sessions.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label htmlFor="lc-course-select" className="sr-only">
                    Filter by course
                  </label>
                  <select
                    id="lc-course-select"
                    value={courseFilter}
                    onChange={(e) => {
                      setCourseFilter(e.target.value);
                      if (viewState === 'empty') setViewState('default');
                    }}
                    className="px-3 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                  >
                    <option value="all">All Courses</option>
                    {LIVE_MANAGEMENT_COURSES.map((course) => (
                      <option key={course} value={course}>
                        {course}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setViewState('calendar')}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                      calendar_month
                    </span>
                    <span>Calendar View</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setScheduleError(null);
                      setViewState('schedule');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      add
                    </span>
                    <span>Schedule Live Class</span>
                  </button>
                </div>
              </section>

              {/* Four Metric Cards */}
              <section
                aria-label="Live class overview metrics"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Sessions
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-highlight">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        event
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {overviewMetrics.totalSessions}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted">This term</span>
                  </div>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Upcoming Sessions
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-secondary">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        schedule
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {overviewMetrics.upcomingSessions}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      {overviewMetrics.liveNowCount} live right now
                    </span>
                  </div>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Completed Sessions
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-success">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        check_circle
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {overviewMetrics.completedSessions}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted">
                      Recordings archived
                    </span>
                  </div>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Attendance
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        how_to_reg
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {overviewMetrics.totalAttendance}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted">
                      Recorded joins
                    </span>
                  </div>
                </article>
              </section>

              {/* Workspace Tabs & Filters */}
              <section className="rounded-lg bg-surface-card border border-outline flex flex-col">
                <div className="px-4 sm:px-6 pt-4 border-b border-outline flex items-center justify-between gap-4 overflow-x-auto">
                  <div role="tablist" aria-label="Session status tabs" className="flex items-center gap-2 min-w-max">
                    {STATUS_TABS.map((tab) => {
                      const selected = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => {
                            setActiveTab(tab.id);
                            if (viewState === 'empty') setViewState('default');
                          }}
                          className={`px-3.5 py-2.5 border-b-2 font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                            selected
                              ? 'border-primary text-on-surface'
                              : 'border-transparent text-on-surface-muted hover:text-on-surface'
                          }`}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="p-4 sm:px-6 border-b border-outline-subtle bg-surface/60 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3 flex-1">
                    <div className="relative flex-1 min-w-[220px] max-w-sm">
                      <label htmlFor="lc-search" className="sr-only">
                        Search sessions
                      </label>
                      <span
                        className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      >
                        search
                      </span>
                      <input
                        id="lc-search"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          if (viewState === 'empty') setViewState('default');
                        }}
                        placeholder="Search by session title..."
                        className="w-full pl-9 pr-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:outline-none font-body text-body-sm"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="font-label text-label-md text-highlight hover:text-on-surface whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Showing {cardSessions.length} {cardSessions.length === 1 ? 'session' : 'sessions'}
                  </p>
                </div>

                {/* Empty State */}
                {cardSessions.length === 0 ? (
                  <div className="p-12 text-center flex flex-col items-center gap-3">
                    <span className="w-12 h-12 rounded-full bg-surface-elevated border border-outline inline-flex items-center justify-center text-on-surface-muted">
                      <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                        videocam_off
                      </span>
                    </span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      No Scheduled Sessions
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                      No live classes match your current filters. Schedule a new live class or reset
                      filters.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setScheduleError(null);
                          setViewState('schedule');
                        }}
                        className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        + Schedule Live Class
                      </button>
                      {viewState !== 'empty' && (
                        <button
                          type="button"
                          onClick={handleClearFilters}
                          className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Reset Filters
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="p-5 flex flex-col gap-5">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      {activeTab === 'Completed' ? 'Completed Live Classes' : 'Upcoming Live Classes'}
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
                      {cardSessions.map((item) => (
                        <article
                          key={item.id}
                          className="rounded-lg bg-surface border border-outline p-4 flex flex-col justify-between gap-4 h-full"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="w-12 h-12 rounded-md overflow-hidden border border-outline shrink-0">
                                <CourseCoverArt
                                  title={item.title}
                                  category={item.course}
                                  tone={item.tone}
                                  compact
                                  hideOverlay
                                />
                              </div>
                              <div className="min-w-0">
                                <h3 className="font-headline text-title-md text-on-surface leading-snug">
                                  {item.title}
                                </h3>
                                <p className="font-body text-body-sm text-on-surface-muted truncate">
                                  {item.course}
                                </p>
                              </div>
                            </div>
                            {renderStatusBadge(item.status)}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-body-sm text-on-surface-muted tabular-nums">
                            <span>
                              {item.dateLabel} · {item.timeWindowLabel}
                            </span>
                            <span>{item.participants} participants</span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-outline-subtle">
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleOpenDetails(item)}
                                className="px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Details
                              </button>
                              <button
                                type="button"
                                onClick={() => handleCopySessionLink(item)}
                                className="px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Copy Link
                              </button>
                            </div>
                            {item.status !== 'Cancelled' && (
                              <button
                                type="button"
                                onClick={() => handleOpenPreclass(item)}
                                className="px-3.5 py-1.5 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                Start Class
                              </button>
                            )}
                          </div>
                        </article>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              {/* Past Sessions Table */}
              {viewState !== 'empty' && (
                <section className="rounded-lg bg-surface-card border border-outline flex flex-col">
                  <div className="p-5 border-b border-outline">
                    <h2 className="font-headline text-headline-sm text-on-surface">Past Sessions</h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Completed sessions with recorded duration, attendance, and authorized
                      recordings.
                    </p>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-outline bg-surface/40">
                          <th
                            scope="col"
                            className="py-3 px-5 min-w-[240px] font-label text-label-md text-on-surface-muted"
                          >
                            Session
                          </th>
                          <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                            Course
                          </th>
                          <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                            Date
                          </th>
                          <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                            Duration
                          </th>
                          <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                            Attendance
                          </th>
                          <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                            Recording
                          </th>
                          <th
                            scope="col"
                            className="py-3 px-5 min-w-[160px] text-right font-label text-label-md text-on-surface-muted"
                          >
                            Actions
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-subtle">
                        {pastSessions.length === 0 ? (
                          <tr>
                            <td
                              colSpan={7}
                              className="py-6 px-5 text-center font-body text-body-sm text-on-surface-muted"
                            >
                              No completed sessions match the selected course or search filter.
                            </td>
                          </tr>
                        ) : (
                          pastSessions.map((past) => (
                            <tr key={past.id} className="hover:bg-surface/60">
                              <td className="py-3.5 px-5 font-label text-label-md text-on-surface">
                                {past.title}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted">
                                {past.course}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted tabular-nums">
                                {past.dateLabel}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface tabular-nums">
                                {past.durationMinutes} min
                              </td>
                              <td className="py-3.5 px-4 font-label text-label-md text-secondary tabular-nums">
                                {past.participants} / {past.eligibleCount}
                              </td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${
                                    past.recordingAvailable
                                      ? 'bg-secondary/15 text-secondary'
                                      : 'bg-surface border border-outline text-on-surface-muted'
                                  }`}
                                >
                                  {past.recordingAvailable ? 'Available' : 'Not Recorded'}
                                </span>
                              </td>
                              <td className="py-3.5 px-5 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleOpenDetails(past)}
                                  className="whitespace-nowrap shrink-0 px-3 py-1.5 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary/60 font-label text-label-sm cursor-pointer"
                                >
                                  View Attendance
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 2: CALENDAR VIEW                                     */}
          {/* ========================================================= */}
          {viewState === 'calendar' && (
            <section aria-label="Live class calendar" className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setViewState('default')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>Sessions</span>
                  </button>
                  <h1 className="font-headline text-headline-md text-on-background">
                    December 2026
                  </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCalendarDateIso('2026-12-06');
                      notify('Calendar focused on Today (Dec 06, 2026).', 'today');
                    }}
                    className="px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Today
                  </button>
                  <div
                    className="flex items-center gap-1 bg-surface-card p-1 rounded-md border border-outline"
                    role="tablist"
                    aria-label="Calendar view mode"
                  >
                    {CALENDAR_MODES.map((mode) => {
                      const active = calendarMode === mode;
                      return (
                        <button
                          key={mode}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setCalendarMode(mode)}
                          className={`px-2.5 py-1 rounded-sm font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-primary text-on-primary'
                              : 'text-on-surface-muted hover:text-on-surface'
                          }`}
                        >
                          {mode}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {calendarMode === 'Week' && (
                <div className="rounded-lg bg-surface-card border border-outline p-4 grid grid-cols-1 md:grid-cols-7 gap-2">
                  {WEEK_DATES_DEC_2026.map((day) => {
                    const daySessions = sessions.filter(
                      (s) => s.dateIso === day.iso && s.status !== 'Cancelled'
                    );
                    const isFocused = selectedCalendarDateIso === day.iso;
                    return (
                      <div
                        key={day.iso}
                        className={`p-3 rounded-md bg-surface border min-h-[116px] flex flex-col gap-1.5 ${
                          isFocused ? 'border-secondary/60' : 'border-outline-subtle'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => setSelectedCalendarDateIso(day.iso)}
                          className="text-left font-label text-label-sm text-on-surface-muted hover:text-on-surface tabular-nums cursor-pointer"
                        >
                          {day.label}
                        </button>
                        {daySessions.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => handleOpenDetails(ev)}
                            className={`p-2 rounded-sm border text-left cursor-pointer ${
                              ev.status === 'Live Now'
                                ? 'bg-secondary/15 border-secondary/40'
                                : 'bg-primary/15 border-primary/40'
                            }`}
                          >
                            <p
                              className={`font-label text-label-sm tabular-nums ${
                                ev.status === 'Live Now' ? 'text-secondary' : 'text-highlight'
                              }`}
                            >
                              {ev.timeWindowLabel.split('–')[0]} PST
                              {ev.status === 'Live Now' ? ' · Live' : ''}
                            </p>
                            <p className="font-body text-body-sm text-on-surface truncate">
                              {ev.title}
                            </p>
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}

              {calendarMode === 'Month' && (
                <div className="rounded-lg bg-surface-card border border-outline p-4 grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-2">
                  {monthDaysDec2026.map((day) => {
                    const daySessions = sessions.filter(
                      (s) => s.dateIso === day.iso && s.status !== 'Cancelled'
                    );
                    const isSelected = selectedCalendarDateIso === day.iso;
                    return (
                      <div
                        key={day.iso}
                        className={`p-2.5 rounded-md bg-surface border min-h-[92px] flex flex-col gap-1.5 ${
                          isSelected ? 'border-secondary/60' : 'border-outline-subtle'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCalendarDateIso(day.iso);
                            setCalendarMode('Day');
                          }}
                          className="text-left font-label text-label-sm text-on-surface-muted hover:text-on-surface tabular-nums cursor-pointer"
                        >
                          {day.label}
                        </button>
                        {daySessions.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => handleOpenDetails(ev)}
                            className={`p-1.5 rounded-sm border text-left cursor-pointer ${
                              ev.status === 'Live Now'
                                ? 'bg-secondary/15 border-secondary/40'
                                : ev.status === 'Completed'
                                  ? 'bg-success/10 border-success/40'
                                  : 'bg-primary/15 border-primary/40'
                            }`}
                          >
                            <p className="font-label text-label-sm text-highlight truncate">
                              {ev.timeWindowLabel.split('–')[0]}
                            </p>
                            <p className="font-body text-body-sm text-on-surface truncate">
                              {ev.title}
                            </p>
                          </button>
                        ))}
                      </div>
                    );
                  })}
                </div>
              )}

              {calendarMode === 'Day' && (
                <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Schedule for {formatIsoDateLabel(selectedCalendarDateIso)}
                    </h2>
                    <button
                      type="button"
                      onClick={() => {
                        setScheduleForm((prev) => ({
                          ...prev,
                          dateIso: selectedCalendarDateIso,
                        }));
                        setScheduleError(null);
                        setViewState('schedule');
                      }}
                      className="px-3.5 py-2 rounded-md bg-primary text-on-primary font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      + Schedule on This Day
                    </button>
                  </div>
                  {(() => {
                    const dayItems = sessions.filter((s) => s.dateIso === selectedCalendarDateIso);
                    if (dayItems.length === 0) {
                      return (
                        <p className="font-body text-body-sm text-on-surface-muted py-4">
                          No live classes scheduled on {formatIsoDateLabel(selectedCalendarDateIso)}.
                        </p>
                      );
                    }
                    return (
                      <div className="flex flex-col gap-3">
                        {dayItems.map((ev) => (
                          <div
                            key={ev.id}
                            className="p-4 rounded-md bg-surface border border-outline flex flex-wrap items-center justify-between gap-3"
                          >
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-label text-label-md text-on-surface">
                                  {ev.title}
                                </span>
                                {renderStatusBadge(ev.status)}
                              </div>
                              <p className="font-body text-body-sm text-on-surface-muted mt-0.5 tabular-nums">
                                {ev.course} · {ev.timeWindowLabel} · {ev.participants} participants
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleOpenDetails(ev)}
                                className="px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-sm cursor-pointer"
                              >
                                Details &amp; Attendance
                              </button>
                              {ev.status !== 'Cancelled' && (
                                <button
                                  type="button"
                                  onClick={() => handleOpenPreclass(ev)}
                                  className="px-3 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-sm cursor-pointer"
                                >
                                  Start Class
                                </button>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </div>
              )}
            </section>
          )}

          {/* ========================================================= */}
          {/* VIEW 3: SCHEDULE LIVE CLASS WORKFLOW                      */}
          {/* ========================================================= */}
          {viewState === 'schedule' && (
            <section aria-label="Schedule live class form" className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setViewState('default')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>Back</span>
                  </button>
                  <h1 className="font-headline text-headline-md text-on-background">
                    Schedule Live Class
                  </h1>
                </div>
              </div>

              {scheduleError && (
                <div
                  role="alert"
                  className="rounded-md bg-error/10 border border-error/50 px-4 py-3 text-error font-body text-body-sm"
                >
                  {scheduleError}
                </div>
              )}

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
                <div className="xl:col-span-2 flex flex-col gap-5">
                  <section className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Section A — Session Information
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="sm:col-span-2 flex flex-col gap-1.5">
                        <label htmlFor="sc-title" className="font-label text-label-md text-on-surface">
                          Session Title
                        </label>
                        <input
                          id="sc-title"
                          type="text"
                          value={scheduleForm.title}
                          onChange={(e) =>
                            setScheduleForm((prev) => ({ ...prev, title: e.target.value }))
                          }
                          className="w-full px-3.5 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="sc-course" className="font-label text-label-md text-on-surface">
                          Course
                        </label>
                        <select
                          id="sc-course"
                          value={scheduleForm.course}
                          onChange={(e) =>
                            setScheduleForm((prev) => ({ ...prev, course: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                        >
                          <option value="Distributed Databases">Distributed Databases</option>
                          <option value="Full-Stack TypeScript">Full-Stack TypeScript</option>
                          <option value="AI Agents & LLM Systems">AI Agents &amp; LLM Systems</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="sc-module" className="font-label text-label-md text-on-surface">
                          Module Association
                        </label>
                        <input
                          id="sc-module"
                          type="text"
                          value={scheduleForm.moduleLabel}
                          onChange={(e) =>
                            setScheduleForm((prev) => ({ ...prev, moduleLabel: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                        />
                      </div>
                    </div>
                  </section>

                  <section className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Section B — Schedule &amp; Timing
                      </h2>
                      <span
                        className={`font-label text-label-sm px-2.5 py-0.5 rounded-sm ${
                          hasDateConflict
                            ? 'bg-warning/15 text-warning'
                            : 'bg-secondary/15 text-secondary'
                        }`}
                      >
                        {hasDateConflict
                          ? 'Overlaps an existing session start'
                          : 'No conflicts detected'}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="sc-date" className="font-label text-label-md text-on-surface">
                          Date
                        </label>
                        <input
                          id="sc-date"
                          type="date"
                          value={scheduleForm.dateIso}
                          onChange={(e) =>
                            setScheduleForm((prev) => ({ ...prev, dateIso: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums focus:border-primary focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="sc-start" className="font-label text-label-md text-on-surface">
                          Start Time
                        </label>
                        <input
                          id="sc-start"
                          type="time"
                          value={scheduleForm.startTime}
                          onChange={(e) =>
                            setScheduleForm((prev) => ({ ...prev, startTime: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums focus:border-primary focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="sc-end" className="font-label text-label-md text-on-surface">
                          End Time
                        </label>
                        <input
                          id="sc-end"
                          type="time"
                          value={scheduleForm.endTime}
                          onChange={(e) =>
                            setScheduleForm((prev) => ({ ...prev, endTime: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums focus:border-primary focus:outline-none"
                        />
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="sc-tz" className="font-label text-label-md text-on-surface">
                          Time Zone
                        </label>
                        <select
                          id="sc-tz"
                          value={scheduleForm.timezone}
                          onChange={(e) =>
                            setScheduleForm((prev) => ({ ...prev, timezone: e.target.value }))
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                        >
                          <option value="PST (UTC-08:00)">PST (UTC-08:00)</option>
                          <option value="EST (UTC-05:00)">EST (UTC-05:00)</option>
                          <option value="UTC">UTC</option>
                        </select>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Section C &amp; D — Participants &amp; Classroom Settings
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <label className="flex items-center justify-between p-3 rounded-md bg-surface border border-outline cursor-pointer">
                        <span className="font-label text-label-md text-on-surface">
                          Enrolled Students Only
                        </span>
                        <input
                          type="checkbox"
                          checked={scheduleForm.enrolledOnly}
                          onChange={(e) =>
                            setScheduleForm((prev) => ({
                              ...prev,
                              enrolledOnly: e.target.checked,
                            }))
                          }
                          className="rounded text-primary focus:ring-primary"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 rounded-md bg-surface border border-outline cursor-pointer">
                        <span className="font-label text-label-md text-on-surface">
                          Enable Waiting Room
                        </span>
                        <input
                          type="checkbox"
                          checked={scheduleForm.waitingRoom}
                          onChange={(e) =>
                            setScheduleForm((prev) => ({
                              ...prev,
                              waitingRoom: e.target.checked,
                            }))
                          }
                          className="rounded text-primary focus:ring-primary"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 rounded-md bg-surface border border-outline cursor-pointer">
                        <span className="font-label text-label-md text-on-surface">
                          Allow Student Chat &amp; Q&amp;A
                        </span>
                        <input
                          type="checkbox"
                          checked={scheduleForm.allowChatQa}
                          onChange={(e) =>
                            setScheduleForm((prev) => ({
                              ...prev,
                              allowChatQa: e.target.checked,
                            }))
                          }
                          className="rounded text-primary focus:ring-primary"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 rounded-md bg-surface border border-outline cursor-pointer">
                        <span className="font-label text-label-md text-on-surface">
                          Record Session (With Consent)
                        </span>
                        <input
                          type="checkbox"
                          checked={scheduleForm.recordWithConsent}
                          onChange={(e) =>
                            setScheduleForm((prev) => ({
                              ...prev,
                              recordWithConsent: e.target.checked,
                            }))
                          }
                          className="rounded text-primary focus:ring-primary"
                        />
                      </label>
                    </div>
                  </section>
                </div>

                <aside className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4 xl:sticky xl:top-24">
                  <span className="font-label text-label-sm text-highlight">Section E</span>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Review &amp; Schedule
                  </h2>
                  <dl className="flex flex-col gap-2.5 text-body-sm border-y border-outline-subtle py-3">
                    <div className="flex justify-between gap-3">
                      <dt className="text-on-surface-muted">Session</dt>
                      <dd className="text-on-surface font-label text-label-md text-right">
                        {scheduleForm.title.trim() || 'Untitled Session'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-on-surface-muted">Course</dt>
                      <dd className="text-on-surface text-right">{scheduleForm.course}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-on-surface-muted">Date</dt>
                      <dd className="text-on-surface tabular-nums text-right">
                        {formatIsoDateLabel(scheduleForm.dateIso)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-on-surface-muted">Window</dt>
                      <dd className="text-on-surface tabular-nums text-right">
                        {scheduleForm.startTime}–{scheduleForm.endTime} {reviewTzShort}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-on-surface-muted">Duration</dt>
                      <dd className="text-on-surface tabular-nums text-right">
                        {reviewDuration} min
                      </dd>
                    </div>
                  </dl>
                  <button
                    type="button"
                    onClick={handleValidateAndPromptSchedule}
                    className="w-full py-2.5 px-4 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Schedule Live Class
                  </button>
                </aside>
              </div>
            </section>
          )}

          {/* ========================================================= */}
          {/* VIEW 4: SESSION DETAILS & ATTENDANCE                      */}
          {/* ========================================================= */}
          {viewState === 'details' && selectedSession && (
            <section aria-label="Session details and attendance" className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setViewState('default')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>All Sessions</span>
                  </button>
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="font-headline text-headline-md text-on-background">
                        {selectedSession.title}
                      </h1>
                      {renderStatusBadge(selectedSession.status)}
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      {selectedSession.course} · {selectedSession.dateLabel} ·{' '}
                      {selectedSession.timeWindowLabel}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportAttendance}
                    className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Export Attendance
                  </button>
                  {selectedSession.status !== 'Cancelled' && (
                    <button
                      type="button"
                      onClick={() => setViewState('preclass')}
                      className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Start Class
                    </button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-lg bg-surface-card border border-outline p-4">
                  <p className="font-label text-label-sm text-on-surface-muted">Eligible</p>
                  <p className="font-headline text-headline-sm text-on-surface tabular-nums mt-1">
                    {selectedSessionAttendanceStats.eligible}
                  </p>
                </div>
                <div className="rounded-lg bg-surface-card border border-outline p-4">
                  <p className="font-label text-label-sm text-on-surface-muted">Attended</p>
                  <p className="font-headline text-headline-sm text-success tabular-nums mt-1">
                    {selectedSessionAttendanceStats.attended}
                  </p>
                </div>
                <div className="rounded-lg bg-surface-card border border-outline p-4">
                  <p className="font-label text-label-sm text-on-surface-muted">Not Attended</p>
                  <p className="font-headline text-headline-sm text-on-surface-muted tabular-nums mt-1">
                    {selectedSessionAttendanceStats.notAttended}
                  </p>
                </div>
                <div className="rounded-lg bg-surface-card border border-outline p-4">
                  <p className="font-label text-label-sm text-on-surface-muted">Attendance Rate</p>
                  <p className="font-headline text-headline-sm text-secondary tabular-nums mt-1">
                    {selectedSessionAttendanceStats.rateLabel}
                  </p>
                </div>
              </div>

              <section className="rounded-lg bg-surface-card border border-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline bg-surface/40">
                      <th scope="col" className="py-3 px-5 font-label text-label-md text-on-surface-muted">
                        Student
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Student ID
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Joined At
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Left At
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Duration
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-subtle">
                    {selectedSession.attendance.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="py-6 px-5 text-center font-body text-body-sm text-on-surface-muted"
                        >
                          No attendance logs recorded for this session.
                        </td>
                      </tr>
                    ) : (
                      selectedSession.attendance.map((row) => (
                        <tr key={row.id} className="hover:bg-surface/60">
                          <td className="py-3 px-5 font-label text-label-md text-on-surface">
                            {row.studentName}
                          </td>
                          <td className="py-3 px-4 text-body-sm text-on-surface-muted tabular-nums">
                            {row.studentId}
                          </td>
                          <td className="py-3 px-4 text-body-sm text-on-surface tabular-nums">
                            {row.joinedAt}
                          </td>
                          <td className="py-3 px-4 text-body-sm text-on-surface tabular-nums">
                            {row.leftAt}
                          </td>
                          <td
                            className={`py-3 px-4 text-body-sm tabular-nums ${
                              row.status === 'Attended' ? 'text-secondary' : 'text-on-surface-muted'
                            }`}
                          >
                            {row.durationLabel}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${
                                row.status === 'Attended'
                                  ? 'bg-success/15 text-success'
                                  : 'bg-surface border border-outline text-on-surface-muted'
                              }`}
                            >
                              {row.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </section>
            </section>
          )}

          {/* ========================================================= */}
          {/* VIEW 5: PRE-CLASS SETUP                                   */}
          {/* ========================================================= */}
          {viewState === 'preclass' && selectedSession && (
            <section
              aria-label="Pre-class setup"
              className="rounded-lg bg-surface-card border border-outline p-6 max-w-2xl mx-auto w-full flex flex-col gap-5"
            >
              <div>
                <span className="font-label text-label-sm text-secondary">
                  Pre-Class Readiness Check
                </span>
                <h1 className="font-headline text-headline-md text-on-surface mt-1">
                  {selectedSession.title}
                </h1>
                <p className="font-body text-body-sm text-on-surface-muted mt-1">
                  Confirm your audio and camera permissions before joining the Live Classroom for{' '}
                  {selectedSession.course}.
                </p>
              </div>

              <div className="p-4 rounded-md bg-surface border border-outline flex flex-col gap-3">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="font-label text-label-md text-on-surface">
                    Microphone ({micReady ? 'Enabled for host check' : 'Off until you enable'})
                  </span>
                  <input
                    type="checkbox"
                    checked={micReady}
                    onChange={(e) => setMicReady(e.target.checked)}
                    className="rounded text-primary focus:ring-primary"
                  />
                </label>

                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <span className="font-label text-label-md text-on-surface">
                    Camera Preview ({camReady ? 'Ready' : 'Off until you enable'})
                  </span>
                  <input
                    type="checkbox"
                    checked={camReady}
                    onChange={(e) => setCamReady(e.target.checked)}
                    className="rounded text-primary focus:ring-primary"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setViewState('details')}
                  className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Return to Details
                </button>
                <button
                  type="button"
                  onClick={() => onOpenLiveClassroom(selectedSession.classroomSessionId)}
                  className="px-5 py-2 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Join Classroom
                </button>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Confirmation Dialog */}
      {confirmModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lc-confirm-title"
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4 shadow-2xl">
            <h2 id="lc-confirm-title" className="font-headline text-headline-sm text-on-surface">
              Confirm Live Class Schedule?
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              Enrolled students in {scheduleForm.course} will be notified of &ldquo;
              {scheduleForm.title.trim()}&rdquo; on {formatIsoDateLabel(scheduleForm.dateIso)} (
              {scheduleForm.startTime}–{scheduleForm.endTime} {reviewTzShort}).
            </p>
            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                disabled={isSubmittingSchedule}
                onClick={() => setConfirmModalOpen(false)}
                className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSubmittingSchedule}
                onClick={handleConfirmSchedule}
                className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isSubmittingSchedule ? 'Scheduling...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
