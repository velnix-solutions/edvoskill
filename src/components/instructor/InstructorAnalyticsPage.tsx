import React, { useEffect, useMemo, useState } from 'react';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import { CourseCoverArt } from '../courses/CourseArtwork';
import { SupportModal } from '../dashboard/DashboardModals';
import {
  ANALYTICS_COURSE_OPTIONS,
  INITIAL_INSTRUCTOR_ANALYTICS_PAYLOAD,
  buildAnalyticsReportCsv,
  computeAnalyticsSummary,
  filterAnalyticsAttentionStudents,
  filterAnalyticsCourses,
  filterAnalyticsInsights,
  resolveAnalyticsEngagementSeries,
} from '../../data/instructorAnalyticsData';
import {
  INITIAL_INSTRUCTOR_DASHBOARD,
  INSTRUCTOR_NAV_ITEMS,
  canAccessInstructorDashboard,
} from '../../data/instructorDashboardData';
import { getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  AppRoute,
  InstructorAnalyticsDateRange,
  InstructorAnalyticsInterval,
  InstructorAnalyticsPayload,
  InstructorAnalyticsViewState,
  InstructorNavId,
  UserSession,
} from '../../types/edvoskill';

interface InstructorAnalyticsPageProps {
  session: UserSession | null;
  authToken: string | null;
  onNavigate: (route: AppRoute) => void;
  onOpenCourseBuilder: (courseId?: string) => void;
  onOpenStudents: (courseFilter?: string) => void;
  onSignOut: () => void;
}

const ANALYTICS_STATES: { id: InstructorAnalyticsViewState; label: string }[] = [
  { id: 'default', label: 'Overview' },
  { id: 'empty', label: 'No Data' },
  { id: 'loading', label: 'Loading' },
  { id: 'error', label: 'Error' },
  { id: 'denied', label: 'Restricted' },
];

const INTERVAL_OPTIONS: InstructorAnalyticsInterval[] = ['Daily', 'Weekly', 'Monthly'];

function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.\s+/i, '');
  const parts = cleaned.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ER';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const InstructorAnalyticsPage: React.FC<InstructorAnalyticsPageProps> = ({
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
  const [viewState, setViewState] = useState<InstructorAnalyticsViewState>('default');

  const [payload, setPayload] = useState<InstructorAnalyticsPayload>(
    INITIAL_INSTRUCTOR_ANALYTICS_PAYLOAD
  );
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [dateRange, setDateRange] = useState<InstructorAnalyticsDateRange>('30d');
  const [searchQuery, setSearchQuery] = useState('');
  const [comparePrior, setComparePrior] = useState(true);
  const [chartInterval, setChartInterval] = useState<InstructorAnalyticsInterval>('Weekly');
  const [activePointIndex, setActivePointIndex] = useState<number>(6);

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
    fetch('/api/instructor/analytics', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { analytics?: InstructorAnalyticsPayload } | null) => {
        if (!cancelled && data?.analytics) {
          setPayload(data.analytics);
        }
      })
      .catch(() => {
        // Retain seeded baseline offline
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, hasAccess]);

  const filteredCourses = useMemo(
    () => filterAnalyticsCourses(payload.courses, courseFilter, searchQuery),
    [payload.courses, courseFilter, searchQuery]
  );

  const summary = useMemo(
    () => computeAnalyticsSummary(filteredCourses, dateRange),
    [filteredCourses, dateRange]
  );

  const engagementSeries = useMemo(
    () => resolveAnalyticsEngagementSeries(chartInterval, filteredCourses),
    [chartInterval, filteredCourses]
  );

  const filteredAttention = useMemo(
    () => filterAnalyticsAttentionStudents(payload.attentionStudents, courseFilter, searchQuery),
    [payload.attentionStudents, courseFilter, searchQuery]
  );

  const filteredInsights = useMemo(
    () => filterAnalyticsInsights(payload.contentInsights, courseFilter, searchQuery),
    [payload.contentInsights, courseFilter, searchQuery]
  );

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
                ? `You are currently signed in as ${session?.name} (${session?.role}). Switch to an Instructor account to inspect cohort analytics.`
                : 'Sign in with an Instructor account to view course performance and cohort engagement analytics.'}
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
    if (navId === 'analytics') {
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
    } else if (navId === 'live-classes') {
      onNavigate('/live-class-management');
    } else {
      onNavigate('/instructor-dashboard');
    }
  };

  const handleResetFilters = () => {
    setCourseFilter('all');
    setDateRange('30d');
    setSearchQuery('');
    setViewState('default');
  };

  const handleRefresh = async () => {
    if (authToken) {
      try {
        const res = await fetch('/api/instructor/analytics', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { analytics?: InstructorAnalyticsPayload };
          if (data.analytics) setPayload(data.analytics);
        }
      } catch {
        // Keep local dataset
      }
    }
    notify('Analytics telemetry refreshed.');
  };

  const handleExportReport = () => {
    const csv = buildAnalyticsReportCsv(filteredCourses, summary, dateRange);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `edvoskill-instructor-analytics-${dateRange}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    notify('Analytics CSV report exported.', 'download_done');
  };

  // Compute SVG polyline coordinates for the Student Engagement chart
  const maxChartVal = Math.max(
    1,
    ...engagementSeries.map((pt) => Math.max(pt.activeLearners, pt.lessonSessions))
  );
  const xCoords = [50, 135, 220, 305, 390, 475, 560];
  const mapY = (val: number) => Math.round(145 - (val / maxChartVal) * 115);

  const activePolyline = engagementSeries
    .map((pt, idx) => `${xCoords[idx] ?? 560},${mapY(pt.activeLearners)}`)
    .join(' ');
  const sessionPolyline = engagementSeries
    .map((pt, idx) => `${xCoords[idx] ?? 560},${mapY(pt.lessonSessions)}`)
    .join(' ');
  const highlightedPoint = engagementSeries[activePointIndex] || engagementSeries[engagementSeries.length - 1];

  const showNoMatches = viewState === 'default' && filteredCourses.length === 0;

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
              const active = item.id === 'analytics';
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
                <span className="text-highlight">Analytics</span>
              </nav>
              <p className="font-headline text-headline-sm text-on-background">
                Instructor Analytics
              </p>
            </div>
          </div>

          <div className="relative basis-full md:basis-auto md:flex-1 max-w-none md:max-w-md order-3 md:order-2">
            <label htmlFor="ia-header-search" className="sr-only">
              Global search
            </label>
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id="ia-header-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search courses, lessons, or students..."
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
          id="instructor-analytics-workspace"
          className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-7 max-w-[1440px] w-full mx-auto"
        >
          <div aria-live="polite" className="sr-only">
            {announcerMsg}
          </div>

          {/* Workspace State Bar */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-muted">Analytics State:</span>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Preview analytics states"
            >
              {ANALYTICS_STATES.map((item) => {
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

          {/* Toast Banner */}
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
              aria-label="Loading analytics"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((k) => (
                  <div key={k} className="h-28 rounded-lg bg-surface-card border border-outline" />
                ))}
              </div>
              <div className="h-72 rounded-lg bg-surface-card border border-outline" />
            </section>
          )}

          {/* EMPTY STATE */}
          {(viewState === 'empty' || showNoMatches) && (
            <section className="rounded-lg bg-surface-card border border-outline p-10 text-center flex flex-col items-center gap-3">
              <span
                className="material-symbols-outlined text-[40px] text-on-surface-muted"
                aria-hidden="true"
              >
                bar_chart_off
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                No Analytics Data Available
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                No recorded learning or assessment activity matches the selected course and date
                range.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reset Filters
              </button>
            </section>
          )}

          {/* ERROR STATE */}
          {viewState === 'error' && (
            <section className="rounded-lg bg-surface-card border border-error/60 p-10 text-center flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-[40px] text-error" aria-hidden="true">
                cloud_off
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Analytics
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                Analytics telemetry could not be retrieved right now. Please retry.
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
                Analytics Access Restricted
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                Your role does not include institutional analytics access for the requested cohort.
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

          {/* DEFAULT ANALYTICS OVERVIEW */}
          {viewState === 'default' && !showNoMatches && (
            <div className="flex flex-col gap-7">
              {/* Analytics Page Header */}
              <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background text-balance">
                    Instructor Analytics
                  </h1>
                  <p className="font-body text-body-md text-on-surface-muted text-pretty">
                    Understand course performance, track student engagement, and measure learning
                    outcomes.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <label htmlFor="ia-course-filter" className="sr-only">
                    Select course
                  </label>
                  <select
                    id="ia-course-filter"
                    value={courseFilter}
                    onChange={(e) => setCourseFilter(e.target.value)}
                    className="px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                  >
                    <option value="all">All Courses</option>
                    {ANALYTICS_COURSE_OPTIONS.map((title) => (
                      <option key={title} value={title}>
                        {title}
                      </option>
                    ))}
                  </select>

                  <label htmlFor="ia-range-filter" className="sr-only">
                    Select date range
                  </label>
                  <select
                    id="ia-range-filter"
                    value={dateRange}
                    onChange={(e) => {
                      setDateRange(e.target.value as InstructorAnalyticsDateRange);
                      notify('Analytics updated for selected date range.');
                    }}
                    className="px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                  >
                    <option value="7d">Last 7 Days</option>
                    <option value="30d">Last 30 Days</option>
                    <option value="90d">Last 90 Days</option>
                    <option value="all">All Time</option>
                  </select>

                  <button
                    type="button"
                    aria-pressed={comparePrior}
                    onClick={() => setComparePrior((prev) => !prev)}
                    className={`px-3 py-2 rounded-md border font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer ${
                      comparePrior
                        ? 'bg-surface-elevated border-primary/60 text-highlight'
                        : 'bg-surface-card border-outline text-on-surface-muted hover:text-on-surface'
                    }`}
                  >
                    Compare Prior
                  </button>

                  <button
                    type="button"
                    aria-label="Refresh analytics"
                    onClick={handleRefresh}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      refresh
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportReport}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    <span>Export Report</span>
                  </button>
                </div>
              </section>

              {/* Four Key Performance Indicators */}
              <section
                aria-label="Key performance indicators"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Students
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-highlight">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        groups
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {summary.totalStudents}
                    </span>
                    {comparePrior && (
                      <span className="font-label text-label-sm text-success tabular-nums">
                        +{summary.priorDeltaStudents} vs prior
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Authorized course enrollments
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Active Students
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-secondary">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        bolt
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {summary.activeStudents}
                    </span>
                    {comparePrior && (
                      <span className="font-label text-label-sm text-secondary tabular-nums">
                        {summary.activeRatePercent}% rate
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    2+ lesson sessions in period
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Avg. Course Completion
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-primary">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        donut_large
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {summary.avgCompletionPercent}%
                    </span>
                    {comparePrior && (
                      <span className="font-label text-label-sm text-success tabular-nums">
                        +{summary.priorDeltaCompletion}%
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Completed / required lessons
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-3 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Avg. Assessment Score
                    </span>
                    <span className="w-8 h-8 rounded-md bg-surface-elevated border border-outline-subtle inline-flex items-center justify-center text-highlight">
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        grade
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {summary.avgAssessmentScorePercent}%
                    </span>
                    {comparePrior && (
                      <span className="font-label text-label-sm text-on-surface-muted">
                        Released only
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Excludes ungraded attempts
                  </p>
                </article>
              </section>

              {/* Course Performance Overview */}
              <section className="rounded-lg bg-surface-card border border-outline flex flex-col">
                <div className="p-5 border-b border-outline flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Course Performance
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Enrollment, completion rules, and released assessment averages per course.
                    </p>
                  </div>
                </div>

                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-outline bg-surface/40">
                        <th scope="col" className="py-3 px-5 min-w-[240px] font-label text-label-md text-on-surface-muted">
                          Course
                        </th>
                        <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                          Enrolled
                        </th>
                        <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                          Active
                        </th>
                        <th scope="col" className="py-3 px-4 min-w-[160px] font-label text-label-md text-on-surface-muted">
                          Completion Rate
                        </th>
                        <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                          Avg. Score
                        </th>
                        <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                          Engagement
                        </th>
                        <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                          Status
                        </th>
                        <th scope="col" className="py-3 px-5 min-w-[140px] text-right font-label text-label-md text-on-surface-muted">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-subtle">
                      {filteredCourses.map((c) => (
                        <tr key={c.id} className="hover:bg-surface/60">
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-md overflow-hidden border border-outline shrink-0">
                                <CourseCoverArt
                                  title={c.title}
                                  category={c.category}
                                  tone={c.tone}
                                  compact
                                  hideOverlay
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="font-label text-label-md text-on-surface truncate">
                                  {c.title}
                                </p>
                                <p className="font-body text-body-sm text-on-surface-muted truncate">
                                  {c.category}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-body text-body-sm text-on-surface tabular-nums">
                            {c.enrolled}
                          </td>
                          <td className="py-3.5 px-4 font-body text-body-sm text-secondary tabular-nums">
                            {c.active}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <div className="w-24 h-1.5 rounded-full bg-surface">
                                <div
                                  className="h-1.5 rounded-full bg-primary"
                                  style={{ width: `${c.completionRate}%` }}
                                />
                              </div>
                              <span className="font-label text-label-sm text-on-surface tabular-nums">
                                {c.completionRate}%
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-label text-label-md text-on-surface tabular-nums">
                            {c.avgScorePercent}%
                          </td>
                          <td className="py-3.5 px-4 font-label text-label-sm text-highlight">
                            {c.engagementLevel}
                          </td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm whitespace-nowrap">
                              {c.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <button
                              type="button"
                              onClick={() => onOpenCourseBuilder(c.builderCourseId)}
                              className="whitespace-nowrap px-3 py-1.5 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-sm cursor-pointer"
                            >
                              View Course
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Course Cards */}
                <div className="lg:hidden p-4 flex flex-col gap-3">
                  {filteredCourses.map((c) => (
                    <article
                      key={c.id}
                      className="rounded-md bg-surface border border-outline p-4 flex flex-col gap-2.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-label text-label-lg text-on-surface">{c.title}</span>
                        <span className="px-2 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm">
                          {c.status}
                        </span>
                      </div>
                      <div className="flex justify-between font-body text-body-sm text-on-surface-muted tabular-nums">
                        <span>
                          Enrolled: {c.enrolled} · Active: {c.active}
                        </span>
                        <span>Completion: {c.completionRate}%</span>
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="font-label text-label-sm text-highlight tabular-nums">
                          Avg Score: {c.avgScorePercent}% · {c.engagementLevel}
                        </span>
                        <button
                          type="button"
                          onClick={() => onOpenCourseBuilder(c.builderCourseId)}
                          className="px-3 py-1.5 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-sm cursor-pointer"
                        >
                          View Course
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>

              {/* Student Engagement Analytics */}
              <section
                aria-label="Student engagement analytics"
                className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch"
              >
                {/* Chart A: Learning Activity Over Time */}
                <article className="xl:col-span-7 rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4 h-full">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Student Engagement
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Active learners and completed lesson sessions over time.
                      </p>
                    </div>
                    <div
                      className="flex items-center gap-1 bg-surface p-1 rounded-md border border-outline"
                      role="tablist"
                      aria-label="Activity chart interval"
                    >
                      {INTERVAL_OPTIONS.map((opt) => {
                        const selected = chartInterval === opt;
                        return (
                          <button
                            key={opt}
                            type="button"
                            role="tab"
                            aria-selected={selected}
                            onClick={() => setChartInterval(opt)}
                            className={
                              selected
                                ? 'px-2.5 py-1 rounded-sm bg-primary text-on-primary font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer'
                                : 'px-2.5 py-1 rounded-sm text-on-surface-muted hover:text-on-surface font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer'
                            }
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 font-label text-label-sm">
                    <div className="flex items-center gap-5">
                      <span className="inline-flex items-center gap-1.5 text-on-surface">
                        <span className="w-2.5 h-2.5 rounded-full bg-primary" aria-hidden="true" />
                        Active Learners
                      </span>
                      <span className="inline-flex items-center gap-1.5 text-on-surface">
                        <span className="w-2.5 h-2.5 rounded-full bg-secondary" aria-hidden="true" />
                        Lesson Sessions
                      </span>
                    </div>
                    {highlightedPoint && (
                      <span className="font-mono text-label-sm text-on-surface-muted tabular-nums">
                        {highlightedPoint.label}: {highlightedPoint.activeLearners} active ·{' '}
                        {highlightedPoint.lessonSessions} sessions
                      </span>
                    )}
                  </div>

                  <div className="rounded-md bg-surface border border-outline-subtle p-4">
                    <svg
                      viewBox="0 0 600 180"
                      className="w-full h-44"
                      role="img"
                      aria-label={`Learning activity line chart (${chartInterval})`}
                    >
                      <line x1="40" y1="20" x2="580" y2="20" stroke="#1E2942" strokeWidth="1" />
                      <line x1="40" y1="65" x2="580" y2="65" stroke="#1E2942" strokeWidth="1" />
                      <line x1="40" y1="110" x2="580" y2="110" stroke="#1E2942" strokeWidth="1" />
                      <line x1="40" y1="150" x2="580" y2="150" stroke="#293653" strokeWidth="1" />
                      <polyline
                        fill="none"
                        stroke="#19C6D2"
                        strokeWidth="2.5"
                        strokeDasharray="5 4"
                        points={sessionPolyline}
                      />
                      <polyline
                        fill="none"
                        stroke="#7047FF"
                        strokeWidth="3"
                        points={activePolyline}
                      />
                      {engagementSeries.map((pt, idx) => {
                        const cx = xCoords[idx] ?? 560;
                        const cyActive = mapY(pt.activeLearners);
                        const cySessions = mapY(pt.lessonSessions);
                        const isFocus = idx === activePointIndex;
                        return (
                          <g
                            key={pt.label}
                            className="cursor-pointer"
                            onMouseEnter={() => setActivePointIndex(idx)}
                            onClick={() => setActivePointIndex(idx)}
                          >
                            <circle
                              cx={cx}
                              cy={cySessions}
                              r={isFocus ? 4.5 : 3}
                              fill="#19C6D2"
                            />
                            <circle
                              cx={cx}
                              cy={cyActive}
                              r={isFocus ? 5.5 : 3.5}
                              fill={isFocus ? '#A78BFA' : '#7047FF'}
                            />
                            <text
                              x={cx - 10}
                              y="170"
                              fill={isFocus ? '#F1F4FF' : '#A6B1CA'}
                              fontSize="11"
                            >
                              {pt.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </article>

                {/* Chart B: Engagement Distribution */}
                <article className="xl:col-span-5 rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4 h-full">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Engagement Distribution
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Transparent activity tiers based on weekly session counts.
                    </p>
                  </div>
                  <div className="flex flex-col gap-3.5">
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between font-label text-label-md">
                        <span className="text-on-surface">Highly Active (5+ sessions/wk)</span>
                        <span className="text-secondary tabular-nums">
                          {summary.engagementTiers.highlyActiveCount} (
                          {summary.engagementTiers.highlyActivePct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface">
                        <div
                          className="h-2 rounded-full bg-secondary"
                          style={{ width: `${summary.engagementTiers.highlyActivePct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between font-label text-label-md">
                        <span className="text-on-surface">Moderately Active (2–4 sessions/wk)</span>
                        <span className="text-highlight tabular-nums">
                          {summary.engagementTiers.moderateCount} (
                          {summary.engagementTiers.moderatePct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface">
                        <div
                          className="h-2 rounded-full bg-primary"
                          style={{ width: `${summary.engagementTiers.moderatePct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between font-label text-label-md">
                        <span className="text-on-surface">Low Activity (1 session/wk)</span>
                        <span className="text-warning tabular-nums">
                          {summary.engagementTiers.lowCount} ({summary.engagementTiers.lowPct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface">
                        <div
                          className="h-2 rounded-full bg-warning"
                          style={{ width: `${summary.engagementTiers.lowPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between font-label text-label-md">
                        <span className="text-on-surface-muted">Inactive (0 sessions / 14d)</span>
                        <span className="text-on-surface-muted tabular-nums">
                          {summary.engagementTiers.inactiveCount} (
                          {summary.engagementTiers.inactivePct}%)
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface">
                        <div
                          className="h-2 rounded-full bg-outline"
                          style={{ width: `${summary.engagementTiers.inactivePct}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </article>
              </section>

              {/* Learning Progress & Completion + Assessment Performance */}
              <section className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4 h-full">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Learning Progress &amp; Completion
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Cohort breakdown across configured course completion rules.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div className="p-3 rounded-md bg-surface border border-outline-subtle">
                      <p className="font-label text-label-sm text-on-surface-muted">Enrolled</p>
                      <p className="font-headline text-title-md text-on-surface tabular-nums mt-0.5">
                        {summary.totalStudents}
                      </p>
                    </div>
                    <div className="p-3 rounded-md bg-surface border border-outline-subtle">
                      <p className="font-label text-label-sm text-on-surface-muted">Progressing</p>
                      <p className="font-headline text-title-md text-secondary tabular-nums mt-0.5">
                        {summary.progressingCount}
                      </p>
                    </div>
                    <div className="p-3 rounded-md bg-surface border border-outline-subtle">
                      <p className="font-label text-label-sm text-on-surface-muted">Completed</p>
                      <p className="font-headline text-title-md text-success tabular-nums mt-0.5">
                        {summary.completedCount}
                      </p>
                    </div>
                    <div className="p-3 rounded-md bg-surface border border-outline-subtle">
                      <p className="font-label text-label-sm text-on-surface-muted">Not Started</p>
                      <p className="font-headline text-title-md text-on-surface-muted tabular-nums mt-0.5">
                        {summary.notStartedCount}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-3 pt-1">
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between font-body text-body-sm">
                        <span className="text-on-surface">Module 1–2 Foundations</span>
                        <span className="text-on-surface tabular-nums">
                          {summary.moduleCompletion.foundations}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface">
                        <div
                          className="h-2 rounded-full bg-primary"
                          style={{ width: `${summary.moduleCompletion.foundations}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between font-body text-body-sm">
                        <span className="text-on-surface">Module 3–4 Core Architecture</span>
                        <span className="text-on-surface tabular-nums">
                          {summary.moduleCompletion.core}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface">
                        <div
                          className="h-2 rounded-full bg-secondary"
                          style={{ width: `${summary.moduleCompletion.core}%` }}
                        />
                      </div>
                    </div>
                    <div className="flex flex-col gap-1">
                      <div className="flex justify-between font-body text-body-sm">
                        <span className="text-on-surface">Module 5 Capstone &amp; Lab</span>
                        <span className="text-on-surface tabular-nums">
                          {summary.moduleCompletion.capstone}%
                        </span>
                      </div>
                      <div className="w-full h-2 rounded-full bg-surface">
                        <div
                          className="h-2 rounded-full bg-highlight"
                          style={{ width: `${summary.moduleCompletion.capstone}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4 h-full">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Assessment Performance
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      Released results distribution ({summary.completedAttempts} completed attempts ·{' '}
                      {summary.passRatePercent}% pass rate).
                    </p>
                  </div>
                  <div className="rounded-md bg-surface border border-outline-subtle p-4 flex items-end justify-between gap-3 h-44">
                    {summary.scoreBands.map((band) => (
                      <div
                        key={band.label}
                        className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                      >
                        <span className="font-label text-label-sm text-on-surface tabular-nums">
                          {band.count}
                        </span>
                        <div
                          className={`w-full max-w-10 rounded-t-sm ${band.toneClass}`}
                          style={{ height: `${band.heightPercent}%` }}
                        />
                        <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                          {band.label}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {summary.pendingEvaluations} pending evaluations excluded until instructor release.
                  </p>
                </article>
              </section>

              {/* Students Requiring Attention */}
              <section className="rounded-lg bg-surface-card border border-outline flex flex-col">
                <div className="p-5 border-b border-outline flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Students Requiring Attention
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Rule-based support indicators (inactivity &gt; 7 days, overdue submissions, or
                      repeated quiz retakes).
                    </p>
                  </div>
                </div>

                {filteredAttention.length === 0 ? (
                  <div className="p-6 text-center font-body text-body-sm text-on-surface-muted">
                    No students match the current course or search filter.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-outline bg-surface/40">
                          <th scope="col" className="py-3 px-5 font-label text-label-md text-on-surface-muted">
                            Student
                          </th>
                          <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                            Course
                          </th>
                          <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                            Progress
                          </th>
                          <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                            Activity Indicator
                          </th>
                          <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                            Last Activity
                          </th>
                          <th scope="col" className="py-3 px-5 min-w-[165px] text-right font-label text-label-md text-on-surface-muted">
                            Suggested Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-subtle">
                        {filteredAttention.map((item) => (
                          <tr key={item.id} className="hover:bg-surface/60">
                            <td className="py-3.5 px-5 font-label text-label-md text-on-surface">
                              {item.studentName}
                            </td>
                            <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted">
                              {item.course}
                            </td>
                            <td className="py-3.5 px-4 font-label text-label-md text-on-surface tabular-nums">
                              {item.progressPercent}%
                            </td>
                            <td className="py-3.5 px-4">
                              <span
                                className={`px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${
                                  item.indicatorTone === 'error'
                                    ? 'bg-error/15 text-error'
                                    : 'bg-warning/15 text-warning'
                                }`}
                              >
                                {item.indicatorLabel}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted tabular-nums">
                              {item.lastActivityLabel}
                            </td>
                            <td className="py-3.5 px-5 text-right">
                              <button
                                type="button"
                                onClick={() => {
                                  if (item.targetRoute === '/instructor-students') {
                                    onOpenStudents('all');
                                  } else {
                                    onNavigate(item.targetRoute);
                                  }
                                }}
                                className="whitespace-nowrap px-3 py-1.5 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-sm cursor-pointer"
                              >
                                {item.actionLabel}
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              {/* Course Content Insights & Teaching Activity */}
              <section className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-3 h-full">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Course Content Insights
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Lesson engagement metrics (views indicate access frequency, not mastery).
                  </p>
                  <div className="flex flex-col gap-2.5">
                    {filteredInsights.length === 0 ? (
                      <p className="font-body text-body-sm text-on-surface-muted py-3">
                        No lesson insights match the active search query.
                      </p>
                    ) : (
                      filteredInsights.map((insight) => (
                        <div
                          key={insight.id}
                          className="p-3 rounded-md bg-surface border border-outline-subtle flex items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <p className="font-label text-label-md text-on-surface truncate">
                              {insight.lessonTitle}
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted truncate">
                              {insight.subtitle}
                            </p>
                          </div>
                          <span
                            className={`font-label text-label-md tabular-nums whitespace-nowrap shrink-0 ${
                              insight.tone === 'warning' ? 'text-warning' : 'text-secondary'
                            }`}
                          >
                            {insight.completionPercent}% completed
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4 h-full">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Teaching Activity
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Instructor grading throughput and live session activity for the selected period.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="p-3.5 rounded-md bg-surface border border-outline-subtle">
                      <p className="font-label text-label-sm text-on-surface-muted">Evaluated</p>
                      <p className="font-headline text-title-md text-on-surface tabular-nums mt-1">
                        {summary.evaluatedSubmissions} Submissions
                      </p>
                    </div>
                    <div className="p-3.5 rounded-md bg-surface border border-outline-subtle">
                      <p className="font-label text-label-sm text-on-surface-muted">
                        Avg. Turnaround
                      </p>
                      <p className="font-headline text-title-md text-secondary tabular-nums mt-1">
                        {summary.avgTurnaroundHours} hrs
                      </p>
                    </div>
                    <div className="p-3.5 rounded-md bg-surface border border-outline-subtle">
                      <p className="font-label text-label-sm text-on-surface-muted">
                        Live Sessions
                      </p>
                      <p className="font-headline text-title-md text-highlight tabular-nums mt-1">
                        {summary.liveSessionsHosted} Hosted
                      </p>
                    </div>
                  </div>
                </article>
              </section>
            </div>
          )}
        </main>
      </div>

      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
