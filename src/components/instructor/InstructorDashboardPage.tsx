import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  INITIAL_INSTRUCTOR_DASHBOARD,
  INSTRUCTOR_NAV_ITEMS,
  canAccessInstructorDashboard,
  filterInstructorItems,
  markSubmissionReviewed,
  resolveEngagementSeries,
} from '../../data/instructorDashboardData';
import { getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  AppRoute,
  InstructorCourseItem,
  InstructorDashboardData,
  InstructorDashboardViewState,
  InstructorEngagementRange,
  InstructorNavId,
  InstructorReviewItem,
  UserSession,
} from '../../types/edvoskill';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import { CourseCoverArt } from '../courses/CourseArtwork';
import { SupportModal } from '../dashboard/DashboardModals';

interface InstructorDashboardPageProps {
  session: UserSession | null;
  authToken: string | null;
  onNavigate: (route: AppRoute) => void;
  onOpenCourseBuilder?: (courseId?: string) => void;
  onOpenStudents?: (courseFilter?: string) => void;
  onSignOut: () => void;
}

const VIEW_STATES: { id: InstructorDashboardViewState; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'loading', label: 'Loading' },
  { id: 'new-instructor', label: 'New Instructor' },
  { id: 'no-analytics', label: 'Analytics Unavailable' },
  { id: 'error', label: 'Network Error' },
];

const RANGE_OPTIONS: { id: InstructorEngagementRange; label: string }[] = [
  { id: '7d', label: '7 Days' },
  { id: '30d', label: '30 Days' },
  { id: '90d', label: '90 Days' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ER';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const InstructorDashboardPage: React.FC<InstructorDashboardPageProps> = ({
  session,
  authToken,
  onNavigate,
  onOpenCourseBuilder,
  onOpenStudents,
  onSignOut,
}) => {
  const isAuthorizedInstructor = canAccessInstructorDashboard(session);

  const [viewState, setViewState] = useState<InstructorDashboardViewState>('default');
  const [activeNav, setActiveNav] = useState<InstructorNavId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [engagementRange, setEngagementRange] = useState<InstructorEngagementRange>('7d');

  const [dashboardData, setDashboardData] = useState<InstructorDashboardData>(
    INITIAL_INSTRUCTOR_DASHBOARD
  );
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [announcerMsg, setAnnouncerMsg] = useState('');
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Interactive modals
  const [createCourseOpen, setCreateCourseOpen] = useState(false);
  const [newCourseTitle, setNewCourseTitle] = useState('');
  const [newCourseCategory, setNewCourseCategory] = useState('Web Engineering');
  const [createCourseError, setCreateCourseError] = useState<string | null>(null);

  const [scheduleLiveOpen, setScheduleLiveOpen] = useState(false);
  const [newLiveTitle, setNewLiveTitle] = useState('');
  const [newLiveCourse, setNewLiveCourse] = useState('Full-Stack Web Engineering');
  const [newLiveTime, setNewLiveTime] = useState('Dec 11, 2026 • 3:00 PM (45 min)');

  const [reviewingItem, setReviewingItem] = useState<InstructorReviewItem | null>(null);
  const [editingCourse, setEditingCourse] = useState<InstructorCourseItem | null>(null);

  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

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
    fetch('/api/instructor/dashboard', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          payload: {
            dashboard?: Partial<InstructorDashboardData>;
          } | null
        ) => {
          if (!cancelled && payload?.dashboard) {
            setDashboardData((prev) => ({
              ...prev,
              ...payload.dashboard,
            }));
          }
        }
      )
      .catch(() => {
        // Keep seeded instructor state offline
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthorizedInstructor, authToken]);

  const filtered = useMemo(
    () => filterInstructorItems(dashboardData, searchQuery),
    [dashboardData, searchQuery]
  );

  const engagementSeries = useMemo(
    () => resolveEngagementSeries(engagementRange),
    [engagementRange]
  );

  const unreadNotifCount = dashboardData.notifications.filter((n) => n.unread).length;
  const totalPendingEvaluations =
    dashboardData.pendingAssignmentsCount + dashboardData.pendingAssessmentsCount;

  // Strict RBAC Gate: Only authenticated instructor accounts can view the Instructor Dashboard
  if (!isAuthorizedInstructor) {
    const isLoggedInNonInstructor = Boolean(session);
    return (
      <div className="min-h-screen bg-background text-on-background flex flex-col items-center justify-center p-6">
        <div
          id="instructor-access-gate"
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
                ? `Signed in as ${session?.name} (${session?.role}). The Instructor Dashboard is restricted to verified Instructor accounts.`
                : 'The Instructor Dashboard is only available when signed in with an Instructor account.'}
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

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSelectNav = (navId: InstructorNavId) => {
    setActiveNav(navId);
    setMobileSidebarOpen(false);
    if (navId === 'dashboard') window.scrollTo({ top: 0, behavior: 'smooth' });
    else if (navId === 'courses' || navId === 'course-management') scrollToSection('your-courses');
    else if (navId === 'course-builder') {
      if (onOpenCourseBuilder) {
        onOpenCourseBuilder('inst-ts-system-design');
      } else {
        setCreateCourseOpen(true);
      }
    } else if (navId === 'students') {
      if (onOpenStudents) {
        onOpenStudents('all');
      } else {
        scrollToSection('student-engagement');
      }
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
    }
  };

  const handleCreateCourseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const title = newCourseTitle.trim();
    const category = newCourseCategory.trim();
    if (title.length < 3) {
      setCreateCourseError('Please enter a course title of at least 3 characters.');
      return;
    }
    setCreateCourseError(null);

    if (authToken) {
      try {
        const res = await fetch('/api/instructor/courses', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ title, category }),
        });
        if (res.ok) {
          const data = (await res.json()) as { dashboard?: Partial<InstructorDashboardData> };
          if (data.dashboard) {
            setDashboardData((prev) => ({ ...prev, ...data.dashboard }));
          }
        }
      } catch {
        // Fallback cleanly to local state update
      }
    }

    setDashboardData((prev) => {
      if (prev.courses.some((c) => c.title.toLowerCase() === title.toLowerCase())) {
        return prev;
      }
      const nextCourses: InstructorCourseItem[] = [
        {
          id: `inst-course-${Date.now()}`,
          category,
          tone: 'primary',
          status: 'Draft',
          title,
          enrolledCount: 0,
          updatedLabel: 'Updated Just now',
          primaryActionLabel: 'Continue Editing',
          secondaryActionLabel: 'View Course',
        },
        ...prev.courses,
      ];
      return {
        ...prev,
        totalCoursesLabel: String(Number(prev.totalCoursesLabel || 4) + 1),
        coursesBreakdownLabel: `3 Published • ${nextCourses.filter((c) => c.status === 'Draft').length} Draft`,
        courses: nextCourses,
        activities: [
          {
            id: `inst-act-${Date.now()}`,
            icon: 'add_box',
            tone: 'highlight',
            title: `Created draft course: ${title}`,
            meta: `${category} • Just now`,
            actionLabel: 'View',
          },
          ...prev.activities,
        ],
      };
    });

    setNewCourseTitle('');
    setCreateCourseOpen(false);
    setViewState('default');
    setActionFeedback(`Draft course "${title}" created.`);
    setAnnouncerMsg(`Draft course ${title} created.`);
  };

  const handleCompleteReview = async (review: InstructorReviewItem) => {
    if (authToken) {
      try {
        await fetch(`/api/instructor/reviews/${encodeURIComponent(review.id)}/complete`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
      } catch {
        // Update locally even if offline
      }
    }

    setDashboardData((prev) => ({
      ...prev,
      pendingAssignmentsCount:
        review.status !== 'Reviewed' && prev.pendingAssignmentsCount > 0
          ? prev.pendingAssignmentsCount - 1
          : prev.pendingAssignmentsCount,
      reviews: markSubmissionReviewed(prev.reviews, review.id),
      activities: [
        {
          id: `inst-rev-act-${Date.now()}`,
          icon: 'check_circle',
          tone: 'secondary',
          title: `Reviewed ${review.studentName}'s submission`,
          meta: `${review.courseTitle} • Just now`,
          actionLabel: 'View',
        },
        ...prev.activities,
      ],
    }));

    setReviewingItem(null);
    setActionFeedback(`Evaluation recorded for ${review.studentName}.`);
    setAnnouncerMsg(`Evaluation recorded for ${review.studentName}.`);
  };

  const handleScheduleLiveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = newLiveTitle.trim();
    if (title.length < 3) return;
    setDashboardData((prev) => ({
      ...prev,
      liveClasses: [
        {
          id: `live-${Date.now()}`,
          statusLabel: 'Scheduled',
          title,
          scheduleLabel: `${newLiveTime} • ${newLiveCourse}`,
          courseTitle: newLiveCourse,
        },
        ...prev.liveClasses,
      ],
    }));
    setNewLiveTitle('');
    setScheduleLiveOpen(false);
    setActionFeedback(`Scheduled live session "${title}".`);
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
          sidebarCollapsed ? 'w-20' : 'w-[268px]'
        } ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col gap-5 p-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-subtle">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-2.5 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg text-left cursor-pointer"
            >
              <AuthBrandLogo />
              {!sidebarCollapsed && (
                <div className="flex flex-col">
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
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {sidebarCollapsed ? 'chevron_right' : 'chevron_left'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <nav aria-label="Instructor main menu" className="flex flex-col gap-1">
            {INSTRUCTOR_NAV_ITEMS.map((item) => {
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleSelectNav(item.id)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-lg transition-colors duration-150 text-left cursor-pointer ${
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
                  {!sidebarCollapsed && <span className="whitespace-nowrap truncate">{item.label}</span>}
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
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card font-label text-label-md transition-colors duration-150 text-left cursor-pointer ${
                sidebarCollapsed ? 'justify-center' : 'justify-between'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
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
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card font-label text-label-md transition-colors duration-150 text-left cursor-pointer ${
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
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card font-label text-label-md transition-colors duration-150 text-left cursor-pointer ${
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
            <div className="w-9 h-9 rounded-full bg-primary-container border border-primary/50 text-on-primary-container font-label text-label-lg flex items-center justify-center shrink-0">
              {instructorInitials}
            </div>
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
              <nav aria-label="Breadcrumb" className="font-label text-label-md text-on-surface-muted flex items-center gap-1.5">
                <span>Instructor Portal</span>
                <span aria-hidden="true">/</span>
                <span className="text-highlight">Dashboard</span>
              </nav>
              <p className="font-headline text-headline-sm text-on-background">
                Instructor Dashboard
              </p>
            </div>
          </div>

          <div className="relative flex-1 max-w-md order-3 md:order-2 w-full md:w-auto">
            <label htmlFor="inst-header-search" className="sr-only">
              Global search
            </label>
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id="inst-header-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses, students, or submissions..."
              className="w-full pl-10 pr-4 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
            />
          </div>

          <div className="flex items-center gap-2.5 order-2 md:order-3 relative">
            <button
              type="button"
              onClick={() => setCreateCourseOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 h-10 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                add
              </span>
              <span>Create Course</span>
            </button>

            {/* Notifications Dropdown Trigger */}
            <div ref={notifRef} className="relative">
              <button
                type="button"
                aria-expanded={notifOpen}
                aria-label="Notifications"
                onClick={() => {
                  setProfileOpen(false);
                  setNotifOpen((o) => !o);
                }}
                className="relative inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  notifications
                </span>
                {unreadNotifCount > 0 && (
                  <span className="absolute -top-1 -right-1 px-1.5 py-0.5 rounded-full bg-surface border border-secondary text-secondary font-label text-label-sm leading-none tabular-nums">
                    {unreadNotifCount}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 rounded-lg bg-surface-elevated border border-outline shadow-2xl p-4 z-40 flex flex-col gap-3">
                  <div className="flex items-center justify-between pb-2 border-b border-outline-subtle">
                    <span className="font-label text-label-lg text-on-surface">Notifications</span>
                    <button
                      type="button"
                      onClick={() =>
                        setDashboardData((prev) => ({
                          ...prev,
                          notifications: prev.notifications.map((n) => ({ ...n, unread: false })),
                        }))
                      }
                      className="font-label text-label-sm text-highlight hover:underline cursor-pointer"
                    >
                      {unreadNotifCount > 0 ? `${unreadNotifCount} Unread` : 'All Read'}
                    </button>
                  </div>
                  <div className="flex flex-col gap-2.5 font-body text-body-sm">
                    {dashboardData.notifications.map((item) => (
                      <div
                        key={item.id}
                        className="p-2.5 rounded-md bg-surface-card border border-outline-subtle"
                      >
                        <p className="font-label text-label-md text-on-surface">{item.title}</p>
                        <p className="text-on-surface-muted mt-0.5">{item.detail}</p>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigate('/notifications');
                    }}
                    className="w-full py-2 rounded-md bg-primary/15 border border-primary/40 text-highlight hover:bg-primary/25 font-label text-label-md cursor-pointer"
                  >
                    View All Notifications
                  </button>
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

            {/* Profile Dropdown Trigger */}
            <div ref={profileRef} className="relative">
              <button
                type="button"
                aria-expanded={profileOpen}
                aria-label="Instructor profile menu"
                onClick={() => {
                  setNotifOpen(false);
                  setProfileOpen((o) => !o);
                }}
                className="inline-flex items-center gap-2 p-1 pr-2.5 rounded-full bg-surface-card border border-outline hover:bg-surface-elevated cursor-pointer whitespace-nowrap shrink-0"
              >
                <span className="w-8 h-8 rounded-full bg-primary text-on-primary font-label text-label-md flex items-center justify-center">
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
                <div className="absolute right-0 mt-2 w-56 rounded-lg bg-surface-elevated border border-outline shadow-2xl p-2 z-40 flex flex-col gap-1">
                  <div className="px-3 py-2 border-b border-outline-subtle">
                    <p className="font-label text-label-md text-on-surface truncate">{instructorName}</p>
                    <p className="font-body text-body-sm text-on-surface-muted">Senior Instructor</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      onNavigate('/settings');
                    }}
                    className="px-3 py-2 rounded-md font-label text-label-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card text-left cursor-pointer"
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
                    className="px-3 py-2 rounded-md font-label text-label-md text-error hover:bg-surface-card text-left cursor-pointer"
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
          id="instructor-dashboard"
          className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-8 max-w-[1440px] w-full mx-auto"
        >
          <div id="inst-announcer" aria-live="polite" className="sr-only">
            {announcerMsg}
          </div>

          {/* State Preview Switcher */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-muted">Dashboard State:</span>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Preview instructor dashboard states">
              {VIEW_STATES.map((item) => {
                const active = viewState === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setViewState(item.id)}
                    className={`px-2.5 py-1 rounded-md font-label text-label-md whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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

          {actionFeedback && (
            <div
              role="status"
              className="rounded-lg bg-surface-card border border-success/50 px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[20px] text-success shrink-0" aria-hidden="true">
                  check_circle
                </span>
                <p className="font-body text-body-sm text-on-surface">{actionFeedback}</p>
              </div>
              <button
                type="button"
                aria-label="Dismiss status"
                onClick={() => setActionFeedback(null)}
                className="text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          )}

          {/* Loading State */}
          {viewState === 'loading' && (
            <section
              id="inst-loading-view"
              className="flex flex-col gap-6 animate-pulse motion-reduce:animate-none"
              aria-label="Loading instructor dashboard"
            >
              <div className="h-32 rounded-lg bg-surface-card border border-outline" />
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                <div className="h-28 rounded-lg bg-surface-card border border-outline" />
                <div className="h-28 rounded-lg bg-surface-card border border-outline" />
                <div className="h-28 rounded-lg bg-surface-card border border-outline" />
                <div className="h-28 rounded-lg bg-surface-card border border-outline" />
              </div>
              <div className="h-72 rounded-lg bg-surface-card border border-outline" />
            </section>
          )}

          {/* Network Error State */}
          {viewState === 'error' && (
            <section
              id="inst-error-view"
              className="rounded-lg bg-surface-card border border-error/60 p-10 text-center flex flex-col items-center gap-4"
            >
              <span className="material-symbols-outlined text-[40px] text-error" aria-hidden="true">
                cloud_off
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Instructor Dashboard
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                We could not retrieve your courses and evaluation queue right now. Please try again.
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

          {/* New Instructor Empty State */}
          {viewState === 'new-instructor' && (
            <section
              id="inst-new-view"
              className="rounded-lg bg-surface-card border border-outline p-10 text-center flex flex-col items-center gap-4"
            >
              <div className="w-14 h-14 rounded-full bg-primary-container border border-primary/40 flex items-center justify-center text-on-primary-container">
                <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                  school
                </span>
              </div>
              <h2 className="font-headline text-headline-md text-on-surface text-balance">
                Start Building Your Learning Experience
              </h2>
              <p className="font-body text-body-md text-on-surface-muted max-w-lg text-pretty">
                You haven&apos;t created a course yet. Create your first course to begin teaching on
                EdvoSkill.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 mt-1">
                <button
                  type="button"
                  onClick={() => setCreateCourseOpen(true)}
                  className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Create Your First Course
                </button>
                <button
                  type="button"
                  onClick={() => setSupportModalOpen(true)}
                  className="px-5 py-2.5 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Explore Instructor Guide
                </button>
              </div>
            </section>
          )}

          {/* Default / Analytics Unavailable Content */}
          {(viewState === 'default' || viewState === 'no-analytics') && (
            <div id="inst-main-content" className="flex flex-col gap-8">
              {/* Welcome Section */}
              <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-wrap items-center justify-between gap-5">
                <div className="flex flex-col gap-1.5">
                  <span className="font-label text-label-md text-secondary tabular-nums">
                    Sunday, Dec 6, 2026
                  </span>
                  <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background">
                    Welcome Back, {instructorName}
                  </h1>
                  <p className="font-body text-body-md text-on-surface-muted">
                    Here&apos;s an overview of your teaching activities and course performance.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setCreateCourseOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      add_circle
                    </span>
                    <span>Create New Course</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleLiveOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                      videocam
                    </span>
                    <span>Schedule Live Class</span>
                  </button>
                </div>
              </section>

              {/* Key Performance Metrics (4 Cards) */}
              <section
                aria-label="Teaching performance metrics"
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch"
              >
                <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">Total Courses</span>
                    <span className="material-symbols-outlined text-[20px] text-highlight" aria-hidden="true">
                      menu_book
                    </span>
                  </div>
                  <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                    {dashboardData.totalCoursesLabel}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    {dashboardData.coursesBreakdownLabel}
                  </p>
                </div>

                <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">Total Students</span>
                    <span className="material-symbols-outlined text-[20px] text-secondary" aria-hidden="true">
                      groups
                    </span>
                  </div>
                  <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                    {dashboardData.totalStudentsCount}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Across published courses
                  </p>
                </div>

                <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Pending Evaluations
                    </span>
                    <span className="material-symbols-outlined text-[20px] text-warning" aria-hidden="true">
                      rate_review
                    </span>
                  </div>
                  <p
                    id="kpi-pending-evals"
                    className="font-headline text-headline-lg text-on-surface tabular-nums"
                  >
                    {totalPendingEvaluations}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {dashboardData.pendingAssignmentsCount} Assignments •{' '}
                    {dashboardData.pendingAssessmentsCount} Assessments
                  </p>
                </div>

                <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Average Course Rating
                    </span>
                    <span className="material-symbols-outlined text-[20px] text-success" aria-hidden="true">
                      star
                    </span>
                  </div>
                  <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                    {dashboardData.averageRating}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    From {dashboardData.verifiedReviewsCount} verified reviews
                  </p>
                </div>
              </section>

              {/* Quick Actions Panel */}
              <section aria-label="Quick actions" className="flex flex-col gap-3">
                <h2 className="font-label text-label-md text-on-surface-muted uppercase">
                  Quick Actions
                </h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  <button
                    type="button"
                    onClick={() => setCreateCourseOpen(true)}
                    className="rounded-lg bg-surface-card border border-outline hover:border-primary/70 p-4 flex flex-col items-start gap-2 text-left transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px] text-highlight" aria-hidden="true">
                      add_box
                    </span>
                    <span className="font-label text-label-md text-on-surface">Create Course</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/assessment-builder')}
                    className="rounded-lg bg-surface-card border border-outline hover:border-primary/70 p-4 flex flex-col items-start gap-2 text-left transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px] text-secondary" aria-hidden="true">
                      quiz
                    </span>
                    <span className="font-label text-label-md text-on-surface">Build Assessment</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/instructor-assignments')}
                    className="rounded-lg bg-surface-card border border-outline hover:border-primary/70 p-4 flex flex-col items-start gap-2 text-left transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px] text-highlight" aria-hidden="true">
                      assignment_add
                    </span>
                    <span className="font-label text-label-md text-on-surface">Create Assignment</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setScheduleLiveOpen(true)}
                    className="rounded-lg bg-surface-card border border-outline hover:border-primary/70 p-4 flex flex-col items-start gap-2 text-left transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px] text-secondary" aria-hidden="true">
                      videocam
                    </span>
                    <span className="font-label text-label-md text-on-surface">Schedule Live Class</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (onOpenStudents) {
                        onOpenStudents('all');
                      } else {
                        scrollToSection('student-engagement');
                      }
                    }}
                    className="rounded-lg bg-surface-card border border-outline hover:border-primary/70 p-4 flex flex-col items-start gap-2 text-left transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px] text-on-surface" aria-hidden="true">
                      groups
                    </span>
                    <span className="font-label text-label-md text-on-surface">View Students</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('/evaluation-workspace')}
                    className="rounded-lg bg-surface-card border border-outline hover:border-primary/70 p-4 flex flex-col items-start gap-2 text-left transition-colors cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[20px] text-warning" aria-hidden="true">
                      rate_review
                    </span>
                    <span className="font-label text-label-md text-on-surface">Review Submissions</span>
                  </button>
                </div>
              </section>

              {/* Course Overview ("Your Courses") */}
              <section id="your-courses" className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-headline text-headline-md text-on-background">Your Courses</h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Manage published courses, drafts, and student enrollments.
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="font-label text-label-md text-highlight hover:underline cursor-pointer"
                    >
                      View All Courses
                    </button>
                    <button
                      type="button"
                      onClick={() => setCreateCourseOpen(true)}
                      className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Create New Course
                    </button>
                  </div>
                </div>

                {filtered.courses.length === 0 ? (
                  <div className="rounded-lg bg-surface-card border border-outline p-6 text-center font-body text-body-sm text-on-surface-muted">
                    No courses match &ldquo;{searchQuery}&rdquo;.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 items-stretch">
                    {filtered.courses.map((course) => (
                      <article
                        key={course.id}
                        className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col justify-between h-full"
                      >
                        <div>
                          <div className="h-36 w-full overflow-hidden border-b border-outline-subtle">
                            <CourseCoverArt
                              title={course.title}
                              category={course.category}
                              tone={course.tone}
                              compact
                              hideOverlay
                            />
                          </div>
                          <div className="p-5 flex flex-col gap-3">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`font-label text-label-sm uppercase ${
                                  course.tone === 'secondary'
                                    ? 'text-secondary'
                                    : course.status === 'Draft'
                                    ? 'text-on-surface-muted'
                                    : 'text-highlight'
                                }`}
                              >
                                {course.category}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border font-label text-label-sm ${
                                  course.status === 'Published'
                                    ? 'bg-success/15 border-success/40 text-success'
                                    : 'bg-surface border-outline text-on-surface-muted'
                                }`}
                              >
                                {course.status}
                              </span>
                            </div>
                            <h3 className="font-label text-label-lg text-on-surface">{course.title}</h3>
                            <div className="flex items-center justify-between gap-2 font-body text-body-sm text-on-surface-muted tabular-nums">
                              <span>{course.enrolledCount} enrolled</span>
                              <span>{course.updatedLabel}</span>
                            </div>
                          </div>
                        </div>
                        <div className="px-5 py-3 border-t border-outline-subtle flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              if (onOpenCourseBuilder) {
                                onOpenCourseBuilder(course.id);
                              } else {
                                setEditingCourse(course);
                              }
                            }}
                            className="font-label text-label-md text-highlight hover:underline cursor-pointer"
                          >
                            {course.primaryActionLabel}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              if (course.secondaryActionLabel === 'Manage Students' && onOpenStudents) {
                                onOpenStudents(course.title);
                              } else if (onOpenCourseBuilder) {
                                onOpenCourseBuilder(course.id);
                              } else {
                                setActionFeedback(
                                  `Viewing roster for ${course.title} (${course.enrolledCount} enrolled).`
                                );
                              }
                            }}
                            className="font-label text-label-md text-on-surface-muted hover:text-on-surface cursor-pointer"
                          >
                            {course.secondaryActionLabel}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>

              {/* Student Engagement + Requires Your Attention */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                {/* Student Engagement (7 cols) */}
                <section
                  id="student-engagement"
                  className="xl:col-span-7 rounded-lg bg-surface-card border border-outline p-6 flex flex-col justify-between gap-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Student Engagement
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Weekly active lesson completions across your courses
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5" role="group" aria-label="Engagement date range">
                      {RANGE_OPTIONS.map((opt) => {
                        const active = engagementRange === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setEngagementRange(opt.id)}
                            className={`px-2.5 py-1 rounded-md font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer ${
                              active
                                ? 'bg-primary text-on-primary'
                                : 'bg-surface border border-outline text-on-surface-muted hover:text-on-surface'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {viewState === 'no-analytics' ? (
                    <div
                      id="analytics-unavailable-box"
                      className="rounded-md bg-surface border border-outline-subtle p-8 text-center flex flex-col items-center gap-2"
                    >
                      <span
                        className="material-symbols-outlined text-[28px] text-on-surface-muted"
                        aria-hidden="true"
                      >
                        analytics
                      </span>
                      <p className="font-label text-label-lg text-on-surface">
                        Engagement Analytics Unavailable
                      </p>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Telemetry data is temporarily unavailable. Check back shortly.
                      </p>
                    </div>
                  ) : (
                    <div id="engagement-chart-box" className="flex flex-col gap-4">
                      <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4 px-2 rounded-md bg-surface border border-outline-subtle">
                        {engagementSeries.bars.map((bar) => (
                          <div
                            key={bar.label}
                            className="flex flex-col items-center gap-2 h-full justify-end pb-3"
                          >
                            <div
                              className={`w-full max-w-[32px] rounded-t-sm transition-all duration-200 ${
                                bar.accent === 'secondary'
                                  ? 'bg-secondary'
                                  : bar.accent === 'muted'
                                  ? 'bg-primary/60'
                                  : 'bg-primary'
                              }`}
                              style={{ height: `${bar.heightPercent}%` }}
                              title={`${bar.label}: ${bar.completions} completions`}
                            />
                            <span className="font-label text-label-sm text-on-surface-muted">
                              {bar.label}
                            </span>
                          </div>
                        ))}
                      </div>
                      <p className="sr-only">{engagementSeries.summarySr}</p>
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-subtle">
                        <button
                          type="button"
                          onClick={() => {
                            if (onOpenStudents) {
                              onOpenStudents('all');
                            } else {
                              setActionFeedback('Showing cohort progress summary for 148 enrolled students.');
                            }
                          }}
                          className="font-label text-label-md text-on-surface-muted hover:text-on-surface cursor-pointer"
                        >
                          Manage Students
                        </button>
                        <button
                          type="button"
                          onClick={() => onNavigate('/instructor-analytics')}
                          className="font-label text-label-md text-highlight hover:underline cursor-pointer"
                        >
                          View Detailed Analytics
                        </button>
                      </div>
                    </div>
                  )}
                </section>

                {/* Requires Your Attention (5 cols) */}
                <section
                  id="attention-queue"
                  className="xl:col-span-5 rounded-lg bg-surface-card border border-outline p-6 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Requires Your Attention
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Submissions awaiting review
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const firstPending = dashboardData.reviews.find(
                          (r) => r.status !== 'Reviewed'
                        );
                        if (firstPending) setReviewingItem(firstPending);
                      }}
                      className="font-label text-label-md text-highlight hover:underline cursor-pointer"
                    >
                      Review All
                    </button>
                  </div>

                  <div className="flex flex-col gap-3">
                    {filtered.reviews.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-md bg-surface border border-outline-subtle p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-md border font-label text-label-sm ${
                                item.status === 'Overdue'
                                  ? 'bg-surface-card border-error/60 text-error'
                                  : item.status === 'Pending'
                                  ? 'bg-warning/15 border-warning/40 text-warning'
                                  : item.status === 'Reviewed'
                                  ? 'bg-success/15 border-success/40 text-success'
                                  : 'bg-secondary-container border-secondary/30 text-on-secondary-container'
                              }`}
                            >
                              {item.status}
                            </span>
                            <p className="font-label text-label-md text-on-surface truncate">
                              {item.studentName}
                            </p>
                          </div>
                          <p className="font-body text-body-sm text-on-surface-muted truncate mt-1">
                            {item.detail}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setReviewingItem(item)}
                          className={`px-3 py-1.5 rounded-md font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer ${
                            item.status === 'Overdue'
                              ? 'bg-primary text-on-primary'
                              : 'bg-surface-elevated border border-outline text-on-surface hover:border-primary'
                          }`}
                        >
                          {item.status === 'Reviewed' ? 'Reviewed' : 'Review'}
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Upcoming Live Classes + Recent Activity */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                {/* Upcoming Live Classes (6 cols) */}
                <section
                  id="upcoming-live-classes"
                  className="xl:col-span-6 rounded-lg bg-surface-card border border-outline p-6 flex flex-col justify-between gap-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Upcoming Live Classes
                    </h2>
                    <button
                      type="button"
                      onClick={() => onNavigate('/live-class-management')}
                      className="font-label text-label-md text-highlight hover:underline cursor-pointer"
                    >
                      Manage Live Classes
                    </button>
                  </div>

                  <div className="flex flex-col gap-3">
                    {filtered.liveClasses.map((sessionItem) => (
                      <div
                        key={sessionItem.id}
                        className="rounded-md bg-surface border border-outline-subtle p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-secondary-container text-on-secondary-container font-label text-label-sm">
                              {sessionItem.statusLabel}
                            </span>
                            <p className="font-label text-label-lg text-on-surface">
                              {sessionItem.title}
                            </p>
                          </div>
                          <p className="font-body text-body-sm text-on-surface-muted mt-1 tabular-nums">
                            {sessionItem.scheduleLabel}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('/live-class-management')}
                          className="px-3.5 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Manage Session
                        </button>
                      </div>
                    ))}
                  </div>
                </section>

                {/* Recent Activity (6 cols) */}
                <section className="xl:col-span-6 rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                  <h2 className="font-headline text-headline-sm text-on-surface">Recent Activity</h2>
                  <div className="flex flex-col divide-y divide-outline-subtle">
                    {dashboardData.activities.map((act) => (
                      <div
                        key={act.id}
                        className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <span
                            className={`material-symbols-outlined text-[18px] mt-0.5 ${
                              act.tone === 'warning'
                                ? 'text-warning'
                                : act.tone === 'secondary'
                                ? 'text-secondary'
                                : 'text-highlight'
                            }`}
                            aria-hidden="true"
                          >
                            {act.icon}
                          </span>
                          <div>
                            <p className="font-body text-body-sm text-on-surface">{act.title}</p>
                            <p className="font-label text-label-sm text-on-surface-muted mt-0.5 tabular-nums">
                              {act.meta}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => scrollToSection('attention-queue')}
                          className="font-label text-label-md text-highlight hover:underline shrink-0 cursor-pointer"
                        >
                          {act.actionLabel}
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Create Course Modal */}
      {createCourseOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-course-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
          onClick={() => setCreateCourseOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-surface-card border border-outline p-6 shadow-2xl flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="create-course-title" className="font-headline text-headline-sm text-on-surface">
                Create New Course Draft
              </h2>
              <button
                type="button"
                aria-label="Close create course modal"
                onClick={() => setCreateCourseOpen(false)}
                className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <form onSubmit={handleCreateCourseSubmit} className="flex flex-col gap-4" noValidate>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="inst-new-course-title" className="font-label text-label-md text-on-surface">
                  Course Title
                </label>
                <input
                  id="inst-new-course-title"
                  type="text"
                  value={newCourseTitle}
                  onChange={(e) => {
                    setNewCourseTitle(e.target.value);
                    if (createCourseError) setCreateCourseError(null);
                  }}
                  placeholder="Distributed Systems Architecture"
                  className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="inst-new-course-cat" className="font-label text-label-md text-on-surface">
                  Category
                </label>
                <select
                  id="inst-new-course-cat"
                  value={newCourseCategory}
                  onChange={(e) => setNewCourseCategory(e.target.value)}
                  className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                >
                  <option>Web Engineering</option>
                  <option>Artificial Intelligence</option>
                  <option>Software Architecture</option>
                  <option>Data Science</option>
                </select>
              </div>
              {createCourseError && (
                <p role="alert" className="font-body text-body-sm text-error">
                  {createCourseError}
                </p>
              )}
              <div className="flex flex-wrap justify-end gap-2 pt-2 border-t border-outline-subtle">
                <button
                  type="button"
                  onClick={() => setCreateCourseOpen(false)}
                  className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap shrink-0"
                >
                  Cancel
                </button>
                {onOpenCourseBuilder && (
                  <button
                    type="button"
                    onClick={() => {
                      setCreateCourseOpen(false);
                      onOpenCourseBuilder('inst-ts-system-design');
                    }}
                    className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-md cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Open Studio
                  </button>
                )}
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Create Draft
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Schedule Live Session Modal */}
      {scheduleLiveOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="schedule-live-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
          onClick={() => setScheduleLiveOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-surface-card border border-outline p-6 shadow-2xl flex flex-col gap-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 id="schedule-live-title" className="font-headline text-headline-sm text-on-surface">
                Schedule Live Class
              </h2>
              <button
                type="button"
                aria-label="Close live class modal"
                onClick={() => setScheduleLiveOpen(false)}
                className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <form onSubmit={handleScheduleLiveSubmit} className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="live-session-title" className="font-label text-label-md text-on-surface">
                  Session Topic
                </label>
                <input
                  id="live-session-title"
                  type="text"
                  required
                  value={newLiveTitle}
                  onChange={(e) => setNewLiveTitle(e.target.value)}
                  placeholder="GraphQL Schema & Performance Lab"
                  className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface focus:border-primary focus:outline-none font-body text-body-sm"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="live-session-course" className="font-label text-label-md text-on-surface">
                  Course
                </label>
                <select
                  id="live-session-course"
                  value={newLiveCourse}
                  onChange={(e) => setNewLiveCourse(e.target.value)}
                  className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm"
                >
                  {dashboardData.courses.map((c) => (
                    <option key={c.id}>{c.title}</option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="live-session-time" className="font-label text-label-md text-on-surface">
                  Date &amp; Time
                </label>
                <input
                  id="live-session-time"
                  type="text"
                  value={newLiveTime}
                  onChange={(e) => setNewLiveTime(e.target.value)}
                  className="px-3.5 py-2.5 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm tabular-nums"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-outline-subtle">
                <button
                  type="button"
                  onClick={() => setScheduleLiveOpen(false)}
                  className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 cursor-pointer"
                >
                  Schedule Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Submission Review Modal */}
      {reviewingItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="review-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
          onClick={() => setReviewingItem(null)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-surface-card border border-outline p-6 shadow-2xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-label text-label-sm text-secondary uppercase">
                  Evaluation Workspace
                </span>
                <h2 id="review-modal-title" className="font-headline text-headline-sm text-on-surface mt-0.5">
                  {reviewingItem.studentName}
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                  {reviewingItem.detail} • {reviewingItem.submittedLabel}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close review modal"
                onClick={() => setReviewingItem(null)}
                className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="rounded-md bg-surface border border-outline-subtle p-4 font-body text-body-sm text-on-surface-muted">
              Submission includes architecture notes, endpoint tests, and verification checklist
              artifacts ready for grading.
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-outline-subtle">
              <button
                type="button"
                onClick={() => setReviewingItem(null)}
                className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer"
              >
                Close
              </button>
              {reviewingItem.status !== 'Reviewed' && (
                <button
                  type="button"
                  onClick={() => void handleCompleteReview(reviewingItem)}
                  className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 cursor-pointer"
                >
                  Mark as Reviewed
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Course Edit Preview Modal */}
      {editingCourse && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="course-edit-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm"
          onClick={() => setEditingCourse(null)}
        >
          <div
            className="w-full max-w-md rounded-xl bg-surface-card border border-outline p-6 shadow-2xl flex flex-col gap-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-label text-label-sm text-secondary uppercase">
                  {editingCourse.category}
                </span>
                <h2
                  id="course-edit-modal-title"
                  className="font-headline text-headline-sm text-on-surface mt-0.5"
                >
                  {editingCourse.title}
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted mt-0.5 tabular-nums">
                  {editingCourse.status} • {editingCourse.enrolledCount} enrolled •{' '}
                  {editingCourse.updatedLabel}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close course modal"
                onClick={() => setEditingCourse(null)}
                className="w-8 h-8 rounded-md bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface flex items-center justify-center cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-outline-subtle">
              <button
                type="button"
                onClick={() => setEditingCourse(null)}
                className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer"
              >
                Close
              </button>
              {editingCourse.status === 'Draft' && (
                <button
                  type="button"
                  onClick={() => {
                    setDashboardData((prev) => ({
                      ...prev,
                      courses: prev.courses.map((c) =>
                        c.id === editingCourse.id
                          ? {
                              ...c,
                              status: 'Published',
                              updatedLabel: 'Updated Just now',
                              primaryActionLabel: 'Edit Course',
                              secondaryActionLabel: 'Manage Students',
                            }
                          : c
                      ),
                    }));
                    setActionFeedback(`Published "${editingCourse.title}".`);
                    setEditingCourse(null);
                  }}
                  className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 cursor-pointer"
                >
                  Publish Course
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
