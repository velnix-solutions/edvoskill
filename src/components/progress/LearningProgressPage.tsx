import React, { useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_USER_DASHBOARD_STATE,
  RECOMMENDED_DASHBOARD_COURSES,
} from '../../data/dashboardData';
import { formatRoleLabel, getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  DATE_RANGE_METRICS,
  DATE_RANGE_OPTIONS,
  PROGRESS_ACHIEVEMENTS,
  PROGRESS_ASSESSMENTS,
  PROGRESS_CONSISTENCY_HEATMAP,
  PROGRESS_COURSES,
  PROGRESS_NEXT_STEPS,
  PROGRESS_SKILLS,
  computeAverageAssessmentScore,
  computeOverallLessonTotals,
} from '../../data/learningProgressData';
import {
  AppRoute,
  DashboardNavId,
  ProgressConsistencyCell,
  ProgressDateRange,
  ProgressGranularity,
  ProgressViewState,
  UserDashboardState,
  UserSession,
} from '../../types/edvoskill';
import { CourseCoverArt } from '../courses/CourseArtwork';
import { DashboardHeader } from '../dashboard/DashboardHeader';
import { AiCopilotModal, SupportModal } from '../dashboard/DashboardModals';
import { DashboardSidebar } from '../dashboard/DashboardSidebar';
import { LearningActivityChart } from './LearningActivityChart';

interface LearningProgressPageProps {
  session: UserSession | null;
  authToken: string | null;
  onOpenCourseDetails: (courseId: string) => void;
  onOpenWorkspace: (courseId: string) => void;
  onOpenAssessment?: (quizId?: string) => void;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

const STATE_OPTIONS: { id: ProgressViewState; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'loading', label: 'Loading' },
  { id: 'no-activity', label: 'No Activity' },
  { id: 'no-courses', label: 'No Courses' },
  { id: 'error', label: 'Error' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AJ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getHeatmapCellStyle(level: ProgressConsistencyCell['level']): string {
  if (level === 0) return 'bg-surface-elevated border-outline-subtle';
  if (level === 1) return 'bg-primary/40 border-outline-subtle';
  if (level === 2) return 'bg-primary/70 border-primary/60';
  if (level === 4) return 'bg-secondary/70 border-secondary/60';
  return 'bg-primary border-primary';
}

export const LearningProgressPage: React.FC<LearningProgressPageProps> = ({
  session,
  authToken,
  onOpenCourseDetails,
  onOpenWorkspace,
  onOpenAssessment,
  onNavigate,
  onSignOut,
}) => {
  const [viewState, setViewState] = useState<ProgressViewState>('default');
  const [dateRange, setDateRange] = useState<ProgressDateRange>('30d');
  const [granularity, setGranularity] = useState<ProgressGranularity>('daily');
  const [selectedCell, setSelectedCell] = useState<ProgressConsistencyCell | null>(null);
  const [announcerMsg, setAnnouncerMsg] = useState('');

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [dashboardSnapshot, setDashboardSnapshot] = useState<UserDashboardState>(
    DEFAULT_USER_DASHBOARD_STATE
  );

  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    fetch('/api/dashboard', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { dashboard?: UserDashboardState } | null) => {
        if (!cancelled && data?.dashboard) {
          setDashboardSnapshot({
            ...DEFAULT_USER_DASHBOARD_STATE,
            ...data.dashboard,
          });
        }
      })
      .catch(() => {
        // Keep analytics baseline if dashboard sync fails transiently
      });
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  const userName = session?.name || 'Alex Johnson';
  const userEmail = session?.email || 'alex.johnson@student.edu';
  const userRoleLabel = formatRoleLabel(session?.role);
  const userInitials = getInitials(userName);

  const rangeMetric = DATE_RANGE_METRICS[dateRange];
  const lessonTotals = useMemo(() => computeOverallLessonTotals(PROGRESS_COURSES), []);
  const assessmentSummary = useMemo(
    () => computeAverageAssessmentScore(PROGRESS_ASSESSMENTS),
    []
  );

  const weeklyTarget = authToken ? dashboardSnapshot.weeklyGoalHours : 10;
  const weeklyDone =
    viewState === 'no-activity'
      ? 0
      : authToken
      ? dashboardSnapshot.weeklyCompletedHours
      : 7;
  const weeklyPercent = Math.min(100, Math.round((weeklyDone / Math.max(0.5, weeklyTarget)) * 100));
  const weeklyRemaining = Math.max(0, Math.round((weeklyTarget - weeklyDone) * 10) / 10);

  const completedCourseCount = PROGRESS_COURSES.filter((c) => c.completed).length;
  const activeCourseCount = PROGRESS_COURSES.length - completedCourseCount;
  const completionRatePercent = Math.round(
    (completedCourseCount / Math.max(1, PROGRESS_COURSES.length)) * 100
  );

  const handleSelectNav = (navId: DashboardNavId) => {
    if (navId === 'progress') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (navId === 'discover') {
      onNavigate('/courses');
      return;
    }
    if (navId === 'assignments') {
      onNavigate('/assignments');
      return;
    }
    if (navId === 'quizzes') {
      onNavigate('/assessment');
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
    if (navId === 'courses') {
      onOpenWorkspace('full-stack-web');
      return;
    }
    onNavigate('/dashboard');
  };

  const handleStateChange = (nextState: ProgressViewState) => {
    setViewState(nextState);
    setAnnouncerMsg(`Analytics view changed to ${nextState}.`);
  };

  const handleDateRangeChange = (nextRange: ProgressDateRange) => {
    setDateRange(nextRange);
    setAnnouncerMsg(`Date filter updated to ${DATE_RANGE_METRICS[nextRange].subtitle}.`);
  };

  const isNoActivity = viewState === 'no-activity';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background text-on-background overflow-x-hidden">
      <DashboardSidebar
        activeNav="progress"
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        userName={userName}
        userRoleLabel={userRoleLabel}
        userInitials={userInitials}
        isAuthenticated={Boolean(authToken)}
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
          pageTitle="Learning Progress"
          breadcrumbLabel="Learning Progress"
          parentCrumb={{ label: getPortalBreadcrumbLabel(session?.role), onClick: () => onNavigate('/dashboard') }}
          userName={userName}
          userEmail={userEmail}
          userInitials={userInitials}
          isAuthenticated={Boolean(authToken)}
          courses={dashboardSnapshot.courses}
          recommended={RECOMMENDED_DASHBOARD_COURSES}
          unreadCount={unreadCount}
          notifOpen={notifOpen}
          onToggleNotif={() => setNotifOpen((prev) => !prev)}
          onMarkAllRead={() => setUnreadCount(0)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenAiModal={() => setAiModalOpen(true)}
          onOpenHelp={() => setSupportModalOpen(true)}
          onOpenSettings={() => onNavigate('/settings')}
          onSelectCourse={(courseId) => onOpenWorkspace(courseId)}
          onSelectRecommended={(rec) => onOpenCourseDetails(rec.id)}
          onNavigate={onNavigate}
          onSignOut={onSignOut}
        />

        <main
          id="progress-workspace"
          className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-8 max-w-[1440px] w-full mx-auto"
        >
          <div id="prog-announcer" aria-live="polite" className="sr-only">
            {announcerMsg}
          </div>

          {/* Analytics State Preview Switcher */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-muted whitespace-nowrap">
              Analytics State:
            </span>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Preview analytics states"
            >
              {STATE_OPTIONS.map((opt) => {
                const active = viewState === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    data-prog-state={opt.id}
                    aria-pressed={active}
                    onClick={() => handleStateChange(opt.id)}
                    className={`px-2.5 py-1 rounded-md font-label text-label-md transition-colors cursor-pointer whitespace-nowrap ${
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
          </div>

          {/* Loading Skeleton State */}
          {viewState === 'loading' && (
            <section
              id="prog-loading-view"
              aria-label="Loading analytics"
              className="flex flex-col gap-6 animate-pulse"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
                {[0, 1, 2, 3].map((slot) => (
                  <div key={slot} className="h-28 rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between">
                    <div className="h-3.5 w-28 rounded bg-surface-elevated" />
                    <div className="h-7 w-20 rounded bg-surface-elevated" />
                    <div className="h-3 w-36 rounded bg-surface-elevated" />
                  </div>
                ))}
              </div>
              <div className="h-72 rounded-lg bg-surface-card border border-outline p-6 flex flex-col justify-between">
                <div className="h-5 w-48 rounded bg-surface-elevated" />
                <div className="h-44 rounded-md bg-surface-elevated/70" />
              </div>
            </section>
          )}

          {/* Error State */}
          {viewState === 'error' && (
            <section
              id="prog-error-view"
              className="rounded-lg bg-surface-card border border-error/60 p-10 text-center flex flex-col items-center gap-4"
            >
              <span className="material-symbols-outlined text-[40px] text-error" aria-hidden="true">
                cloud_off
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Learning Analytics
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                We could not retrieve your learning progress records right now. Please try again.
              </p>
              <button
                type="button"
                onClick={() => handleStateChange('default')}
                className="px-5 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-lg transition-colors cursor-pointer"
              >
                Retry
              </button>
            </section>
          )}

          {/* No Enrolled Courses State */}
          {viewState === 'no-courses' && (
            <section
              id="prog-no-courses-view"
              className="rounded-lg bg-surface-card border border-outline p-10 text-center flex flex-col items-center gap-4"
            >
              <span className="material-symbols-outlined text-[40px] text-highlight" aria-hidden="true">
                school
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                No Enrolled Courses Yet
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                Enroll in a course from the catalog to start tracking your lessons, assessments, and
                study hours.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/courses')}
                className="px-5 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-lg transition-colors cursor-pointer"
              >
                Discover Courses
              </button>
            </section>
          )}

          {/* Main Analytics Content (default & no-activity) */}
          {(viewState === 'default' || viewState === 'no-activity') && (
            <div id="prog-main-content" className="flex flex-col gap-8">
              {/* Overview Header + Date Range Filter */}
              <section className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h2 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background">
                    Your Learning Journey
                  </h2>
                  <p className="font-body text-body-md text-on-surface-muted">
                    Track your progress, understand your performance, and see how far you&apos;ve come.
                  </p>
                </div>
                <div
                  className="flex flex-wrap items-center gap-1.5"
                  role="group"
                  aria-label="Date range filter"
                >
                  {DATE_RANGE_OPTIONS.map((opt) => {
                    const active = dateRange === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        data-range={opt.id}
                        aria-pressed={active}
                        onClick={() => handleDateRangeChange(opt.id)}
                        className={`px-3 py-1.5 rounded-md font-label text-label-md transition-colors cursor-pointer whitespace-nowrap ${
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
              </section>

              {/* No Activity Empty Banner */}
              {isNoActivity && (
                <div
                  id="prog-no-activity-banner"
                  className="rounded-lg bg-surface-card border border-outline p-6 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3">
                    <span
                      className="material-symbols-outlined text-[24px] text-secondary shrink-0"
                      aria-hidden="true"
                    >
                      insights
                    </span>
                    <div>
                      <p className="font-label text-label-lg text-on-surface">
                        No learning activity recorded in this period
                      </p>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Resume a lesson or widen your date range to view study session trends.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenWorkspace('python-data-science')}
                    className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Resume Learning
                  </button>
                </div>
              )}

              {/* Key Performance Metrics (4 Cards) */}
              <section
                aria-label="Key performance metrics"
                className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5"
              >
                <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Enrolled Courses
                    </span>
                    <span
                      className="material-symbols-outlined text-[20px] text-highlight"
                      aria-hidden="true"
                    >
                      menu_book
                    </span>
                  </div>
                  <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                    {PROGRESS_COURSES.length}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {activeCourseCount} active • {completedCourseCount} completed
                  </p>
                </div>

                <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Completed Courses
                    </span>
                    <span
                      className="material-symbols-outlined text-[20px] text-secondary"
                      aria-hidden="true"
                    >
                      verified
                    </span>
                  </div>
                  <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                    {completedCourseCount}
                  </p>
                  <p className="font-body text-body-sm text-secondary tabular-nums">
                    {completionRatePercent}% of enrolled courses
                  </p>
                </div>

                <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Learning Hours
                    </span>
                    <span
                      className="material-symbols-outlined text-[20px] text-highlight"
                      aria-hidden="true"
                    >
                      schedule
                    </span>
                  </div>
                  <p id="metric-hours" className="font-headline text-headline-lg text-on-surface tabular-nums">
                    {isNoActivity ? '0.0 hrs' : rangeMetric.hoursText}
                  </p>
                  <p id="metric-hours-sub" className="font-body text-body-sm text-on-surface-muted">
                    {isNoActivity ? `0 sessions in ${rangeMetric.label}` : rangeMetric.subtitle}
                  </p>
                </div>

                <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Average Assessment Score
                    </span>
                    <span
                      className="material-symbols-outlined text-[20px] text-secondary"
                      aria-hidden="true"
                    >
                      fact_check
                    </span>
                  </div>
                  <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                    {assessmentSummary.averagePercent}%
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Across {assessmentSummary.gradedCount} graded assessments
                  </p>
                </div>
              </section>

              {/* Overall Learning Progress & Weekly Learning Goal */}
              <section
                aria-labelledby="overall-prog-heading"
                className="grid grid-cols-1 lg:grid-cols-2 gap-6"
              >
                <div className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 id="overall-prog-heading" className="font-headline text-headline-sm text-on-surface">
                      Overall Learning Progress
                    </h2>
                    <span className="font-headline text-headline-md text-secondary tabular-nums">
                      {lessonTotals.percent}%
                    </span>
                  </div>
                  <div
                    className="w-full h-3 rounded-full bg-surface-elevated overflow-hidden"
                    role="progressbar"
                    aria-valuenow={lessonTotals.percent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Overall course completion"
                  >
                    <div
                      className="h-full bg-primary rounded-full transition-all duration-300"
                      style={{ width: `${lessonTotals.percent}%` }}
                    />
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {lessonTotals.completedLessons} of {lessonTotals.totalLessons} total lessons
                    completed across enrolled courses.
                  </p>
                </div>

                <div className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Weekly Learning Goal
                    </h2>
                    <span className="font-label text-label-lg text-highlight tabular-nums">
                      {weeklyDone} / {weeklyTarget} hrs
                    </span>
                  </div>
                  <div
                    className="w-full h-3 rounded-full bg-surface-elevated overflow-hidden"
                    role="progressbar"
                    aria-valuenow={weeklyPercent}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-label="Weekly learning goal"
                  >
                    <div
                      className="h-full bg-secondary rounded-full transition-all duration-300"
                      style={{ width: `${weeklyPercent}%` }}
                    />
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Completed: {weeklyDone} Hours • Remaining: {weeklyRemaining} Hours this week
                  </p>
                </div>
              </section>

              {/* Learning Activity Analytics Chart */}
              <LearningActivityChart
                granularity={granularity}
                onChangeGranularity={setGranularity}
                noActivity={isNoActivity}
              />

              {/* Progress by Course */}
              <section aria-labelledby="courses-prog-heading" className="flex flex-col gap-4">
                <h2 id="courses-prog-heading" className="font-headline text-headline-md text-on-background">
                  Progress by Course
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {PROGRESS_COURSES.map((course) => {
                    const pct = Math.round(
                      (course.completedLessons / Math.max(1, course.totalLessons)) * 100
                    );
                    return (
                      <article
                        key={course.id}
                        className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4"
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-20 h-14 rounded-md overflow-hidden border border-outline-subtle shrink-0">
                            <CourseCoverArt
                              title={course.title}
                              category={course.category}
                              tone={course.tone}
                              compact
                              hideOverlay
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-title text-title-md text-on-surface truncate">
                              {course.title}
                            </h3>
                            <p className="font-body text-body-sm text-on-surface-muted tabular-nums mt-0.5">
                              {course.completedLessons} / {course.totalLessons} lessons •{' '}
                              {course.lastActiveLabel}
                            </p>
                          </div>
                          {course.completed ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-success text-on-success font-label text-label-md tabular-nums shrink-0">
                              100%
                            </span>
                          ) : (
                            <span className="font-label text-label-lg text-secondary tabular-nums shrink-0">
                              {pct}%
                            </span>
                          )}
                        </div>

                        <div
                          className="w-full h-2 rounded-full bg-surface-elevated overflow-hidden"
                          role="progressbar"
                          aria-valuenow={pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${course.title} completion`}
                        >
                          <div
                            className={`h-full rounded-full ${
                              course.completed ? 'bg-success' : 'bg-primary'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>

                        <div className="flex justify-end">
                          {course.completed ? (
                            <button
                              type="button"
                              onClick={() => onOpenCourseDetails(course.courseDetailId)}
                              className="px-3.5 py-1.5 rounded-md bg-surface-elevated border border-outline hover:border-primary text-on-surface font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {course.ctaLabel}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenWorkspace(course.courseDetailId)}
                              className="px-3.5 py-1.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
                            >
                              {course.ctaLabel}
                            </button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>

              {/* Assessment Performance & Skills Development */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
                {/* Assessment Performance */}
                <section
                  aria-labelledby="assess-perf-heading"
                  className="xl:col-span-7 rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 id="assess-perf-heading" className="font-headline text-headline-sm text-on-surface">
                      Assessment Performance
                    </h2>
                    <span className="font-label text-label-md text-secondary tabular-nums">
                      {assessmentSummary.gradedCount} Graded • Avg {assessmentSummary.averagePercent}%
                    </span>
                  </div>
                  <div className="overflow-x-auto rounded-md border border-outline-subtle">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-surface-elevated border-b border-outline">
                        <tr>
                          <th className="px-4 py-2.5 font-label text-label-md text-on-surface">
                            Assessment
                          </th>
                          <th className="px-4 py-2.5 font-label text-label-md text-on-surface">
                            Course
                          </th>
                          <th className="px-4 py-2.5 font-label text-label-md text-on-surface">
                            Score
                          </th>
                          <th className="px-4 py-2.5 font-label text-label-md text-on-surface">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-subtle font-body text-body-sm">
                        {PROGRESS_ASSESSMENTS.map((rec) => (
                          <tr key={rec.id} className="hover:bg-surface-elevated/40 transition-colors">
                            <td className="px-4 py-3 font-label text-label-md text-on-surface">
                              {onOpenAssessment && rec.quizId ? (
                                <button
                                  type="button"
                                  onClick={() => onOpenAssessment(rec.quizId)}
                                  className="hover:text-secondary transition-colors text-left cursor-pointer"
                                >
                                  {rec.title}
                                </button>
                              ) : (
                                rec.title
                              )}
                            </td>
                            <td className="px-4 py-3 text-on-surface-muted">{rec.courseName}</td>
                            <td
                              className={`px-4 py-3 tabular-nums ${
                                rec.scorePercent !== null ? 'text-secondary' : 'text-on-surface-muted'
                              }`}
                            >
                              {rec.scorePercent !== null ? `${rec.scorePercent}%` : 'Pending'}
                            </td>
                            <td className="px-4 py-3">
                              {rec.statusLabel === 'Graded' ? (
                                <span className="px-2 py-0.5 rounded-full bg-success text-on-success font-label text-label-md whitespace-nowrap">
                                  Graded
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md whitespace-nowrap">
                                  Under Review
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Skills Development */}
                <section
                  aria-labelledby="skills-heading"
                  className="xl:col-span-5 rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4"
                >
                  <div>
                    <h2 id="skills-heading" className="font-headline text-headline-sm text-on-surface">
                      Skills Development
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                      Coursework activity indicators (not formal competency validation).
                    </p>
                  </div>
                  <div className="flex flex-col gap-3.5">
                    {PROGRESS_SKILLS.map((skill) => (
                      <div key={skill.id} className="flex flex-col gap-1.5">
                        <div className="flex justify-between font-label text-label-md">
                          <span className="text-on-surface">{skill.label}</span>
                          <span className="text-secondary tabular-nums">{skill.percent}%</span>
                        </div>
                        <div
                          className="w-full h-2 rounded-full bg-surface-elevated overflow-hidden"
                          role="progressbar"
                          aria-valuenow={skill.percent}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label={`${skill.label} indicator`}
                        >
                          <div
                            className={`h-full rounded-full ${skill.barToneClass}`}
                            style={{ width: `${skill.percent}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Learning Consistency & Achievements */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Learning Consistency */}
                <section
                  aria-labelledby="consistency-heading"
                  className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 id="consistency-heading" className="font-headline text-headline-sm text-on-surface">
                      Your Learning Consistency
                    </h2>
                    <span className="font-label text-label-md text-secondary tabular-nums">
                      {isNoActivity
                        ? '0 active days • 0 sessions'
                        : `${rangeMetric.activeDays} active days • ${rangeMetric.sessionsCount} sessions`}
                    </span>
                  </div>

                  <div
                    className="grid grid-cols-7 gap-2"
                    role="group"
                    aria-label="2-week study activity heatmap"
                  >
                    {PROGRESS_CONSISTENCY_HEATMAP.map((cell) => {
                      const effectiveLevel = isNoActivity ? 0 : cell.level;
                      const effectiveHours = isNoActivity ? 0 : cell.hours;
                      const label =
                        effectiveHours === 0
                          ? `${cell.dayLabel}: No activity`
                          : `${cell.dayLabel}: ${effectiveHours.toFixed(1)} hrs`;
                      return (
                        <button
                          key={cell.id}
                          type="button"
                          title={label}
                          aria-label={label}
                          onClick={() => setSelectedCell(cell)}
                          onMouseEnter={() => setSelectedCell(cell)}
                          onFocus={() => setSelectedCell(cell)}
                          className={`h-8 rounded-sm border transition-transform hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer ${getHeatmapCellStyle(
                            effectiveLevel
                          )}`}
                        />
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 font-label text-label-md text-on-surface-muted">
                    <span>
                      {selectedCell
                        ? isNoActivity
                          ? `${selectedCell.dayLabel}: 0.0 hrs`
                          : `${selectedCell.dayLabel}: ${selectedCell.hours.toFixed(1)} hrs`
                        : 'Less activity'}
                    </span>
                    <div className="flex items-center gap-1.5" aria-hidden="true">
                      <span className="w-3.5 h-3.5 rounded-sm bg-surface-elevated border border-outline-subtle" />
                      <span className="w-3.5 h-3.5 rounded-sm bg-primary/40" />
                      <span className="w-3.5 h-3.5 rounded-sm bg-primary/70" />
                      <span className="w-3.5 h-3.5 rounded-sm bg-primary" />
                    </div>
                    <span>More activity</span>
                  </div>
                </section>

                {/* Achievements */}
                <section
                  aria-labelledby="achievements-heading"
                  className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4"
                >
                  <h2 id="achievements-heading" className="font-headline text-headline-sm text-on-surface">
                    Your Achievements
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {PROGRESS_ACHIEVEMENTS.map((ach) => (
                      <div
                        key={ach.id}
                        className={`p-3.5 rounded-md bg-surface-elevated border flex items-start gap-3 ${
                          ach.tone === 'secondary' ? 'border-secondary/50' : 'border-primary/50'
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined text-[22px] shrink-0 ${
                            ach.tone === 'secondary' ? 'text-secondary' : 'text-highlight'
                          }`}
                          aria-hidden="true"
                        >
                          {ach.icon}
                        </span>
                        <div>
                          <p className="font-label text-label-lg text-on-surface">{ach.title}</p>
                          <p className="font-body text-body-sm text-on-surface-muted mt-0.5">
                            {ach.earnedLabel}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              </div>

              {/* Recommended Next Steps */}
              <section
                aria-labelledby="recs-heading"
                className="rounded-lg bg-surface-card border border-primary/40 p-6 flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span
                      className="material-symbols-outlined text-[20px] text-highlight"
                      aria-hidden="true"
                    >
                      auto_awesome
                    </span>
                    <h2 id="recs-heading" className="font-headline text-headline-sm text-on-surface">
                      Recommended Next Steps
                    </h2>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-primary-container text-on-primary-container font-label text-label-md">
                    AI-Suggested
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {PROGRESS_NEXT_STEPS.map((step) => (
                    <div
                      key={step.id}
                      className="p-4 rounded-md bg-surface-elevated border border-outline-subtle flex flex-col justify-between gap-3"
                    >
                      <div>
                        <p className="font-label text-label-lg text-on-surface">{step.title}</p>
                        <p className="font-body text-body-sm text-on-surface-muted mt-1">
                          {step.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (step.targetRoute === '/ai-assistant') {
                            onNavigate('/ai-assistant');
                          } else {
                            onOpenWorkspace(step.courseId || 'python-data-science');
                          }
                        }}
                        className={`self-start px-3 py-1.5 rounded-md font-label text-label-md transition-colors cursor-pointer whitespace-nowrap ${
                          step.ctaTone === 'primary'
                            ? 'bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight'
                            : step.ctaTone === 'secondary'
                            ? 'bg-surface-card border border-outline hover:border-secondary text-secondary'
                            : 'bg-surface-card border border-outline hover:border-primary text-on-surface'
                        }`}
                      >
                        {step.ctaLabel}
                      </button>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      <AiCopilotModal open={aiModalOpen} onClose={() => setAiModalOpen(false)} />
      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
