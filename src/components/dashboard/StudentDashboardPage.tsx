import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AI_COPILOT_PROMPTS,
  DASHBOARD_WEEKLY_BARS,
  DEFAULT_USER_DASHBOARD_STATE,
  RECOMMENDED_DASHBOARD_COURSES,
} from '../../data/dashboardData';
import { formatRoleLabel } from '../../data/roleUtils';
import {
  AppRoute,
  DashboardCourse,
  DashboardNavId,
  DashboardTask,
  LiveClassSession,
  RecommendedCourse,
  UserDashboardState,
  UserSession,
} from '../../types/edvoskill';
import { DashboardHeader } from './DashboardHeader';
import {
  ActiveLessonModal,
  AiCopilotModal,
  LiveClassModal,
  RecommendedPreviewModal,
  SupportModal,
  TaskActionModal,
} from './DashboardModals';
import { DashboardSidebar } from './DashboardSidebar';

interface StudentDashboardPageProps {
  session: UserSession | null;
  authToken: string | null;
  onOpenCourseDetails?: (courseId: string) => void;
  onOpenWorkspace?: (courseId: string) => void;
  onOpenAssessment?: (quizId?: string) => void;
  onOpenAssignments?: (assignmentId?: string) => void;
  onOpenLiveClassroom?: (sessionId?: string) => void;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AJ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const StudentDashboardPage: React.FC<StudentDashboardPageProps> = ({
  session,
  authToken,
  onOpenCourseDetails,
  onOpenWorkspace,
  onOpenAssessment,
  onOpenAssignments,
  onOpenLiveClassroom,
  onNavigate,
  onSignOut,
}) => {
  const [dashboard, setDashboard] = useState<UserDashboardState>(DEFAULT_USER_DASHBOARD_STATE);
  const [isLoading, setIsLoading] = useState(Boolean(authToken));
  const [loadError, setLoadError] = useState(false);

  const [activeNav, setActiveNav] = useState<DashboardNavId>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);

  const [editingGoal, setEditingGoal] = useState(false);
  const [goalInput, setGoalInput] = useState('5');
  const [goalError, setGoalError] = useState('');

  const [activeCourseModal, setActiveCourseModal] = useState<DashboardCourse | null>(null);
  const [activeTaskModal, setActiveTaskModal] = useState<DashboardTask | null>(null);
  const [activeRecommendedModal, setActiveRecommendedModal] = useState<RecommendedCourse | null>(null);
  const [activeLiveClassModal, setActiveLiveClassModal] = useState<LiveClassSession | null>(null);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [aiInitialPrompt, setAiInitialPrompt] = useState<string | undefined>(undefined);
  const [supportModalOpen, setSupportModalOpen] = useState(false);

  const fetchAuthenticatedDashboard = useCallback(async () => {
    if (!authToken) {
      setIsLoading(false);
      setLoadError(false);
      return;
    }

    setIsLoading(true);
    setLoadError(false);
    try {
      const res = await fetch('/api/dashboard', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!res.ok) {
        setLoadError(true);
        return;
      }
      const data = (await res.json()) as { dashboard?: UserDashboardState };
      if (data.dashboard) {
        setDashboard({
          ...DEFAULT_USER_DASHBOARD_STATE,
          ...data.dashboard,
          liveClasses: DEFAULT_USER_DASHBOARD_STATE.liveClasses,
        });
        setGoalInput(String(data.dashboard.weeklyGoalHours));
      }
    } catch {
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    void fetchAuthenticatedDashboard();
  }, [fetchAuthenticatedDashboard]);

  const userName = session?.name || 'Alex Johnson';
  const userEmail = session?.email || 'alex.johnson@student.edu';
  const userRoleLabel = formatRoleLabel(session?.role);
  const userInitials = getInitials(userName);
  const firstName = userName.split(' ')[0] || 'Alex';

  const averageProgress = useMemo(() => {
    if (dashboard.courses.length === 0) return 0;
    const sum = dashboard.courses.reduce(
      (acc, item) => acc + Math.round((item.completedLessons / item.totalLessons) * 100),
      0
    );
    return Math.round(sum / dashboard.courses.length);
  }, [dashboard.courses]);

  const goalPercent = Math.min(
    100,
    Math.round((dashboard.weeklyCompletedHours / Math.max(0.5, dashboard.weeklyGoalHours)) * 100)
  );
  const remainingGoalHours = Math.max(
    0,
    Math.round((dashboard.weeklyGoalHours - dashboard.weeklyCompletedHours) * 10) / 10
  );

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSelectNav = (navId: DashboardNavId) => {
    setActiveNav(navId);
    if (navId === 'dashboard') scrollToSection('dash-top');
    else if (navId === 'courses') scrollToSection('continue-learning');
    else if (navId === 'discover') onNavigate('/courses');
    else if (navId === 'assignments') {
      if (onOpenAssignments) onOpenAssignments('asg-204-srs');
      else onNavigate('/assignments');
    } else if (navId === 'quizzes') {
      if (onOpenAssessment) onOpenAssessment('database-fundamentals-quiz-01');
      else onNavigate('/assessment');
    } else if (navId === 'progress') {
      onNavigate('/progress');
    } else if (navId === 'certificates') onNavigate('/certificates');
    else if (navId === 'live-classes') {
      if (onOpenLiveClassroom) onOpenLiveClassroom('db-normalization-workshop');
      else onNavigate('/live-classroom');
    } else if (navId === 'ai-assistant') {
      onNavigate('/ai-assistant');
    }
  };

  const handleSaveGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = Number(goalInput);
    if (!Number.isFinite(parsed) || parsed < 1 || parsed > 40) {
      setGoalError('Enter a target between 1 and 40 hours.');
      return;
    }
    setGoalError('');
    const rounded = Math.round(parsed * 10) / 10;

    if (authToken) {
      try {
        const res = await fetch('/api/dashboard/goal', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ weeklyGoalHours: rounded }),
        });
        if (res.ok) {
          const data = (await res.json()) as { dashboard?: UserDashboardState };
          if (data.dashboard) {
            setDashboard((prev) => ({ ...prev, ...data.dashboard }));
          }
        }
      } catch {
        // Fallback local update below
      }
    }

    setDashboard((prev) => ({ ...prev, weeklyGoalHours: rounded }));
    setEditingGoal(false);
  };

  const handleAdvanceLesson = async (courseId: string) => {
    if (authToken) {
      try {
        const res = await fetch(`/api/dashboard/courses/${encodeURIComponent(courseId)}/advance`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { dashboard?: UserDashboardState };
          if (data.dashboard) {
            setDashboard((prev) => ({ ...prev, ...data.dashboard }));
            return;
          }
        }
      } catch {
        // Local update fallback
      }
    }

    setDashboard((prev) => {
      const target = prev.courses.find((c) => c.id === courseId);
      if (!target || target.completedLessons >= target.totalLessons) return prev;
      const nextCourses = prev.courses.map((c) =>
        c.id === courseId ? { ...c, completedLessons: c.completedLessons + 1 } : c
      );
      return {
        ...prev,
        courses: nextCourses,
        weeklyCompletedHours: Math.round((prev.weeklyCompletedHours + 0.5) * 10) / 10,
        totalLearningHours: Math.round((prev.totalLearningHours + 0.5) * 10) / 10,
        activity: [
          {
            id: `act-${Date.now()}`,
            icon: 'check_circle',
            iconTone: 'secondary',
            title: `Completed lesson in ${target.title}`,
            meta: `${target.completedLessons + 1}/${target.totalLessons} lessons · Just now`,
          },
          ...prev.activity,
        ],
      };
    });
  };

  const handleCompleteTask = async (taskId: string) => {
    if (authToken) {
      try {
        const res = await fetch(`/api/dashboard/tasks/${encodeURIComponent(taskId)}/complete`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { dashboard?: UserDashboardState };
          if (data.dashboard) {
            setDashboard((prev) => ({ ...prev, ...data.dashboard }));
            return;
          }
        }
      } catch {
        // Local fallback
      }
    }

    setDashboard((prev) => {
      const target = prev.tasks.find((t) => t.id === taskId);
      if (!target || target.status === 'completed') return prev;
      return {
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId ? { ...t, status: 'completed', actionLabel: 'Completed' } : t
        ),
        weeklyCompletedHours: Math.round((prev.weeklyCompletedHours + 0.5) * 10) / 10,
        totalLearningHours: Math.round((prev.totalLearningHours + 0.5) * 10) / 10,
        activity: [
          {
            id: `act-${Date.now()}`,
            icon: 'assignment_turned_in',
            iconTone: 'secondary',
            title: `Completed: ${target.title}`,
            meta: `${target.course} · Just now`,
          },
          ...prev.activity,
        ],
      };
    });
  };

  const handleEnrollRecommended = async (rec: RecommendedCourse) => {
    if (authToken) {
      try {
        const res = await fetch('/api/dashboard/enroll', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ courseId: rec.id }),
        });
        if (res.ok) {
          const data = (await res.json()) as { dashboard?: UserDashboardState };
          if (data.dashboard) {
            setDashboard((prev) => ({ ...prev, ...data.dashboard }));
            return;
          }
        }
      } catch {
        // Local fallback
      }
    }

    setDashboard((prev) => {
      if (prev.courses.some((c) => c.id === rec.id)) return prev;
      const newCourse: DashboardCourse = {
        id: rec.id,
        category: rec.category,
        categoryTone: rec.categoryTone,
        icon: rec.categoryTone === 'primary' ? 'auto_awesome' : 'cloud',
        title: rec.title,
        instructor: rec.instructor,
        completedLessons: 1,
        totalLessons: rec.totalLessons,
        nextLesson: rec.firstLesson,
        accent: rec.categoryTone,
      };
      return {
        ...prev,
        courses: [newCourse, ...prev.courses],
        activity: [
          {
            id: `act-${Date.now()}`,
            icon: 'menu_book',
            iconTone: 'highlight',
            title: `Enrolled in ${rec.title}`,
            meta: `${rec.category} · Just now`,
          },
          ...prev.activity,
        ],
      };
    });
  };

  const breadcrumbMap: Record<DashboardNavId, string> = {
    dashboard: 'Dashboard',
    courses: 'My Courses',
    discover: 'Discover Courses',
    assignments: 'Assignments',
    quizzes: 'Quizzes & Assessments',
    progress: 'Learning Progress',
    'live-classes': 'Live Classes',
    certificates: 'Certificates',
    'ai-assistant': 'AI Assistant',
    notifications: 'Notifications',
    settings: 'Settings',
  };

  return (
    <div id="dash-top" className="min-h-screen flex flex-col lg:flex-row overflow-x-hidden bg-background text-on-background">
      <DashboardSidebar
        activeNav={activeNav}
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
        onSignOut={() => {
          onSignOut();
          onNavigate('/login');
        }}
      />

      {/* Main Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <DashboardHeader
          pageTitle={
            session?.role === 'professional'
              ? 'Professional Dashboard'
              : session?.role === 'institution'
              ? 'Institution Dashboard'
              : session?.role === 'instructor'
              ? 'Instructor Dashboard'
              : 'Student Dashboard'
          }
          breadcrumbLabel={breadcrumbMap[activeNav]}
          userName={userName}
          userEmail={userEmail}
          userInitials={userInitials}
          isAuthenticated={Boolean(session)}
          courses={dashboard.courses}
          recommended={RECOMMENDED_DASHBOARD_COURSES}
          unreadCount={unreadCount}
          notifOpen={notifOpen}
          onToggleNotif={() => setNotifOpen((prev) => !prev)}
          onMarkAllRead={() => setUnreadCount(0)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenAiModal={() => {
            setAiInitialPrompt(undefined);
            setAiModalOpen(true);
          }}
          onOpenHelp={() => setSupportModalOpen(true)}
          onOpenSettings={() => onNavigate('/settings')}
          onSelectCourse={(courseId) => {
            const found = dashboard.courses.find((c) => c.id === courseId);
            if (found) setActiveCourseModal(found);
          }}
          onSelectRecommended={(rec) => setActiveRecommendedModal(rec)}
          onNavigate={onNavigate}
          onSignOut={() => {
            onSignOut();
            onNavigate('/login');
          }}
        />

        {/* Main Dashboard Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-8">
          {isLoading ? (
            <section aria-label="Loading dashboard" className="flex flex-col gap-6">
              <div className="h-36 rounded-xl bg-surface-card border border-outline animate-pulse motion-reduce:animate-none" />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className="h-28 rounded-lg bg-surface-card border border-outline animate-pulse motion-reduce:animate-none"
                  />
                ))}
              </div>
            </section>
          ) : loadError ? (
            <section
              role="alert"
              className="rounded-xl bg-surface-card border border-error/50 p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <span className="material-symbols-outlined text-[24px] text-error shrink-0" aria-hidden="true">
                  error
                </span>
                <div>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Unable to Load Dashboard Data
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    We couldn&apos;t fetch your latest course progress. Check your connection and try again.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void fetchAuthenticatedDashboard()}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-lg cursor-pointer shrink-0"
              >
                Retry
              </button>
            </section>
          ) : (
            <div className="flex flex-col gap-8">
              {/* Section A: Welcome Banner */}
              <section className="rounded-xl bg-surface border border-outline p-6 sm:p-8 banner-glow flex flex-col lg:flex-row lg:items-center justify-between gap-6">
                <div className="flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-3 font-label text-label-md text-secondary">
                    <span className="inline-flex items-center gap-1.5 tabular-nums">
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        local_fire_department
                      </span>
                      {dashboard.streakDays}-Day Learning Streak
                    </span>
                    {session?.role === 'professional' && (
                      <>
                        <span className="text-outline" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-highlight">
                          {session.track || 'Career & Executive Upskilling Track'}
                        </span>
                      </>
                    )}
                    {!session && (
                      <>
                        <span className="text-outline" aria-hidden="true">
                          ·
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigate('/login')}
                          className="text-highlight hover:text-secondary underline cursor-pointer"
                        >
                          Sign in to save progress
                        </button>
                      </>
                    )}
                  </div>
                  <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
                    Welcome Back, {firstName}!
                  </h2>
                  <p className="font-body text-body-md text-on-surface-muted max-w-2xl">
                    {session?.role === 'professional'
                      ? 'Advance your leadership and applied engineering capabilities with industry-verified credentials.'
                      : 'Keep building your knowledge. Your next learning milestone is within reach.'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => scrollToSection('continue-learning')}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-lg transition-colors duration-150 shadow-lg shadow-primary/25 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Continue Learning</span>
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_forward
                    </span>
                  </button>
                  {session?.role === 'professional' && (
                    <button
                      type="button"
                      onClick={() => onNavigate('/certificates')}
                      className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-md bg-surface-card text-on-surface-card border border-outline hover:bg-surface-elevated font-label text-label-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                        workspace_premium
                      </span>
                      <span>Career Credentials</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onNavigate('/courses')}
                    className="inline-flex items-center justify-center px-5 py-2.5 rounded-md bg-surface-card text-on-surface-card border border-outline hover:bg-surface-elevated font-label text-label-lg transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Explore Courses
                  </button>
                </div>
              </section>

              {/* Section B: Learning Overview (4 Metric Cards) */}
              <section aria-label="Learning overview" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <article className="rounded-lg bg-surface-card border border-outline p-5 flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface-muted">Enrolled Courses</span>
                    <span className="font-headline text-headline-lg text-on-surface-card tabular-nums">
                      {dashboard.courses.length}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted">Courses you&apos;re taking</span>
                  </div>
                  <span className="w-10 h-10 rounded-md bg-primary/20 border border-primary/40 text-highlight flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      menu_book
                    </span>
                  </span>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface-muted">Completed Courses</span>
                    <span className="font-headline text-headline-lg text-on-surface-card tabular-nums">
                      {dashboard.completedCoursesCount}
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted">Successfully completed</span>
                  </div>
                  <span className="w-10 h-10 rounded-md bg-secondary-container border border-secondary/30 text-secondary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      school
                    </span>
                  </span>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface-muted">Learning Hours</span>
                    <span className="font-headline text-headline-lg text-on-surface-card tabular-nums">
                      {dashboard.totalLearningHours} hrs
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted">Time spent learning</span>
                  </div>
                  <span className="w-10 h-10 rounded-md bg-surface-elevated border border-outline text-secondary flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      schedule
                    </span>
                  </span>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-1">
                    <span className="font-label text-label-md text-on-surface-muted">Average Progress</span>
                    <span className="font-headline text-headline-lg text-secondary tabular-nums">
                      {averageProgress}%
                    </span>
                    <span className="font-body text-body-sm text-on-surface-muted">Across your courses</span>
                  </div>
                  <span className="w-10 h-10 rounded-md bg-primary/20 border border-primary/40 text-highlight flex items-center justify-center shrink-0">
                    <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                      trending_up
                    </span>
                  </span>
                </article>
              </section>

              {/* Section C: Continue Learning */}
              <section id="continue-learning" className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-headline text-headline-md text-on-background">Continue Learning</h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Pick up right where you left off in your active courses
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => scrollToSection('recommended')}
                    className="font-label text-label-lg text-highlight hover:text-secondary whitespace-nowrap cursor-pointer"
                  >
                    View All
                  </button>
                </div>

                {dashboard.courses.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
                    {dashboard.courses.map((course, index) => {
                      const pct = Math.round((course.completedLessons / course.totalLessons) * 100);
                      const isPrimaryCta = index === 0;
                      return (
                        <article
                          key={course.id}
                          className="rounded-lg bg-surface-card border border-outline hover:border-highlight/60 transition-colors duration-150 overflow-hidden flex flex-col justify-between"
                        >
                          <div>
                            <div className="h-28 bg-surface-elevated border-b border-outline p-4 flex items-end justify-between">
                              <span
                                className={`font-label text-label-md ${
                                  course.categoryTone === 'primary' ? 'text-highlight' : 'text-secondary'
                                }`}
                              >
                                {course.category}
                              </span>
                              <span
                                className={`material-symbols-outlined text-[32px] ${
                                  course.categoryTone === 'primary' ? 'text-highlight/80' : 'text-secondary/80'
                                }`}
                                aria-hidden="true"
                              >
                                {course.icon}
                              </span>
                            </div>
                            <div className="p-5 flex flex-col gap-3">
                              <div>
                                <h3 className="font-title text-title-md text-on-surface-card">{course.title}</h3>
                                <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                                  {course.instructor} · {course.completedLessons}/{course.totalLessons} lessons
                                </p>
                              </div>
                              <div className="flex flex-col gap-1.5">
                                <div className="flex items-center justify-between font-label text-label-md">
                                  <span className="text-on-surface-muted">Progress</span>
                                  <span className="text-secondary tabular-nums">{pct}%</span>
                                </div>
                                <div
                                  className="w-full h-2 rounded-full bg-background overflow-hidden"
                                  role="progressbar"
                                  aria-valuenow={pct}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  aria-label={`${course.title} progress`}
                                >
                                  <div
                                    className={`h-full rounded-full transition-all duration-200 ${
                                      course.accent === 'primary' ? 'bg-primary' : 'bg-secondary'
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                              <p className="font-body text-body-sm text-on-surface-muted">
                                Next: <span className="text-on-surface">{course.nextLesson}</span>
                              </p>
                            </div>
                          </div>
                          <div className="px-5 pb-5">
                            <button
                              type="button"
                              onClick={() => setActiveCourseModal(course)}
                              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md font-label text-label-lg transition-colors duration-150 cursor-pointer ${
                                isPrimaryCta
                                  ? 'bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight'
                                  : 'bg-surface-elevated border border-outline hover:border-primary text-on-surface'
                              }`}
                            >
                              <span>Continue Learning</span>
                              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                play_arrow
                              </span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-lg bg-surface-card border border-outline p-8 text-center flex flex-col items-center gap-3">
                    <span className="material-symbols-outlined text-[36px] text-highlight" aria-hidden="true">
                      menu_book
                    </span>
                    <h3 className="font-headline text-headline-sm text-on-surface">No Active Courses Yet</h3>
                    <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                      Explore the EdvoSkill catalog to enroll in your first course and start tracking progress.
                    </p>
                    <button
                      type="button"
                      onClick={() => onNavigate('/courses')}
                      className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg cursor-pointer"
                    >
                      Discover Courses
                    </button>
                  </div>
                )}
              </section>

              {/* Main 2-Column Analytical & Action Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 8 Columns: Analytics, Tasks, Live Classes */}
                <div className="lg:col-span-8 flex flex-col gap-6">
                  {/* Section D: Learning Progress Analytics */}
                  <section
                    id="analytics"
                    className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-headline text-headline-md text-on-surface-card">
                          Learning Progress Analytics
                        </h2>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          Weekly study distribution and course completion status
                        </p>
                      </div>
                      <span className="font-label text-label-md text-secondary">This Week</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                      {/* Weekly Learning Activity Bar Chart */}
                      <div className="md:col-span-7 flex flex-col gap-3">
                        <div
                          className="flex items-end justify-between gap-2 h-36 pt-4 px-2 rounded-md bg-surface-elevated border border-outline-subtle pb-3"
                          role="img"
                          aria-label="Weekly learning hours bar chart from Monday to Sunday"
                        >
                          {DASHBOARD_WEEKLY_BARS.map((bar) => (
                            <div
                              key={bar.day}
                              className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end"
                              title={`${bar.day}: ${bar.hours} hrs`}
                            >
                              <div
                                className={`w-full max-w-[24px] rounded-sm ${bar.toneClass}`}
                                style={{ height: `${bar.heightPercent}%` }}
                              />
                              <span className="font-label text-label-md text-on-surface-muted">{bar.day}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Course Completion Overview */}
                      <div className="md:col-span-5 flex flex-col gap-3">
                        <div className="p-4 rounded-md bg-surface-elevated border border-outline-subtle flex flex-col gap-3">
                          <span className="font-label text-label-lg text-on-surface">Course Completion</span>
                          <div className="flex flex-col gap-2 text-body-sm">
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-2 text-on-surface-muted">
                                <span className="w-2.5 h-2.5 rounded-full bg-secondary" aria-hidden="true" />
                                Completed
                              </span>
                              <span className="font-label text-label-md text-on-surface tabular-nums">
                                {dashboard.completedCoursesCount}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-2 text-on-surface-muted">
                                <span className="w-2.5 h-2.5 rounded-full bg-primary" aria-hidden="true" />
                                In Progress
                              </span>
                              <span className="font-label text-label-md text-on-surface tabular-nums">
                                {dashboard.courses.length}
                              </span>
                            </div>
                            <div className="flex items-center justify-between">
                              <span className="inline-flex items-center gap-2 text-on-surface-muted">
                                <span className="w-2.5 h-2.5 rounded-full bg-outline" aria-hidden="true" />
                                Not Started
                              </span>
                              <span className="font-label text-label-md text-on-surface tabular-nums">1</span>
                            </div>
                          </div>
                        </div>
                        <p className="font-body text-body-sm text-secondary">
                          You completed more learning sessions this week than last week.
                        </p>
                      </div>
                    </div>
                  </section>

                  {/* Section E: Upcoming Tasks & Deadlines */}
                  <section id="tasks" className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-headline text-headline-md text-on-surface-card">
                        Upcoming Tasks &amp; Deadlines
                      </h2>
                      <span className="font-label text-label-md text-on-surface-muted tabular-nums">
                        {dashboard.tasks.filter((t) => t.status !== 'completed').length} Pending
                      </span>
                    </div>

                    {dashboard.tasks.length > 0 ? (
                      <div className="flex flex-col gap-3">
                        {dashboard.tasks.map((task) => {
                          const borderClass =
                            task.status === 'overdue' ? 'border-error/40' : 'border-outline-subtle';
                          return (
                            <div
                              key={task.id}
                              className={`p-4 rounded-md bg-surface-elevated border ${borderClass} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                            >
                              <div className="flex flex-col gap-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span
                                    className={`font-label text-label-lg ${
                                      task.status === 'completed'
                                        ? 'line-through text-on-surface-muted'
                                        : 'text-on-surface'
                                    }`}
                                  >
                                    {task.title}
                                  </span>
                                  {task.status === 'due-soon' && (
                                    <span className="inline-flex items-center gap-1 font-label text-label-md text-warning">
                                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                        schedule
                                      </span>
                                      Due Soon
                                    </span>
                                  )}
                                  {task.status === 'upcoming' && (
                                    <span className="inline-flex items-center gap-1 font-label text-label-md text-secondary">
                                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                        event
                                      </span>
                                      Upcoming
                                    </span>
                                  )}
                                  {task.status === 'overdue' && (
                                    <span className="inline-flex items-center gap-1 font-label text-label-md text-error">
                                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                        warning
                                      </span>
                                      Overdue
                                    </span>
                                  )}
                                  {task.status === 'completed' && (
                                    <span className="inline-flex items-center gap-1 font-label text-label-md text-success">
                                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                        check_circle
                                      </span>
                                      Completed
                                    </span>
                                  )}
                                </div>
                                <p className="font-body text-body-sm text-on-surface-muted">
                                  {task.course} · {task.dueLabel}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => setActiveTaskModal(task)}
                                className={`px-3.5 py-2 rounded-md font-label text-label-md shrink-0 whitespace-nowrap cursor-pointer transition-colors ${
                                  task.status === 'due-soon'
                                    ? 'bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight'
                                    : 'bg-surface-card border border-outline hover:border-primary text-on-surface'
                                }`}
                              >
                                {task.actionLabel}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="p-6 text-center text-body-sm text-on-surface-muted">
                        You&apos;re all caught up—no upcoming assignments or quizzes.
                      </div>
                    )}
                  </section>

                  {/* Section F: Upcoming Live Classes */}
                  <section
                    id="live-classes"
                    className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4"
                  >
                    <div className="flex items-center justify-between">
                      <h2 className="font-headline text-headline-md text-on-surface-card">
                        Upcoming Live Classes
                      </h2>
                      <span className="font-label text-label-md text-on-surface-muted">This Week</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {dashboard.liveClasses.map((cls) => (
                        <div
                          key={cls.id}
                          className={`p-4 rounded-md bg-surface-elevated border flex flex-col justify-between gap-3 ${
                            cls.isLiveSoon ? 'border-secondary/40' : 'border-outline-subtle'
                          }`}
                        >
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`font-label text-label-md ${
                                  cls.isLiveSoon ? 'text-secondary' : 'text-on-surface-muted'
                                }`}
                              >
                                {cls.statusLabel}
                              </span>
                              <span className="font-label text-label-md text-on-surface-muted tabular-nums">
                                {cls.durationLabel}
                              </span>
                            </div>
                            <h3 className="font-label text-label-lg text-on-surface">{cls.title}</h3>
                            <p className="font-body text-body-sm text-on-surface-muted">{cls.meta}</p>
                          </div>
                          {cls.joinReady ? (
                            <button
                              type="button"
                              onClick={() => setActiveLiveClassModal(cls)}
                              className="w-full py-2 rounded-md bg-secondary text-on-secondary font-label text-label-lg hover:bg-highlight transition-colors duration-150 cursor-pointer"
                            >
                              Join Class
                            </button>
                          ) : (
                            <span className="font-label text-label-md text-on-surface-muted">
                              Join opens 15 min prior
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>
                </div>

                {/* Right 4 Columns: AI Assistant, Learning Goals, Recent Activity */}
                <div className="lg:col-span-4 flex flex-col gap-6">
                  {/* Section G: AI Learning Assistant Card */}
                  <section
                    id="ai-assistant"
                    className="rounded-lg bg-surface-card border border-primary/50 p-6 ai-glow flex flex-col gap-4"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-10 h-10 rounded-md bg-primary text-on-primary flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[22px]" aria-hidden="true">
                          auto_awesome
                        </span>
                      </span>
                      <div>
                        <h2 className="font-title text-title-md text-on-surface">Your AI Learning Companion</h2>
                        <span className="font-label text-label-md text-secondary">EdvoAI Copilot</span>
                      </div>
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Get help understanding difficult topics, explore concepts, and receive guidance throughout your
                      learning journey.
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {AI_COPILOT_PROMPTS.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => {
                            setAiInitialPrompt(item.label);
                            setAiModalOpen(true);
                          }}
                          className="px-2.5 py-1 rounded-md bg-surface-elevated border border-outline hover:border-highlight text-on-surface font-label text-label-md cursor-pointer transition-colors"
                        >
                          {item.label}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setAiInitialPrompt(undefined);
                        setAiModalOpen(true);
                      }}
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-lg transition-colors duration-150 cursor-pointer"
                    >
                      <span>Ask AI Assistant</span>
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        arrow_forward
                      </span>
                    </button>
                  </section>

                  {/* Section I: Learning Goals Widget */}
                  <section
                    id="weekly-goal"
                    className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-title text-title-md text-on-surface-card">Weekly Learning Goal</h2>
                      <button
                        type="button"
                        onClick={() => {
                          setGoalInput(String(dashboard.weeklyGoalHours));
                          setGoalError('');
                          setEditingGoal((prev) => !prev);
                        }}
                        className="shrink-0 font-label text-label-md text-highlight hover:text-secondary underline cursor-pointer"
                      >
                        {editingGoal ? 'Cancel' : 'Edit Goal'}
                      </button>
                    </div>

                    {editingGoal ? (
                      <form onSubmit={(e) => void handleSaveGoal(e)} className="flex flex-col gap-2.5">
                        <label htmlFor="goal-hours-input" className="font-body text-body-sm text-on-surface-muted">
                          Target weekly study hours (1–40)
                        </label>
                        <div className="flex gap-2">
                          <input
                            id="goal-hours-input"
                            type="number"
                            min={1}
                            max={40}
                            step={0.5}
                            value={goalInput}
                            onChange={(e) => setGoalInput(e.target.value)}
                            className="flex-1 px-3 py-2 rounded-md bg-background border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none tabular-nums"
                          />
                          <button
                            type="submit"
                            className="px-3.5 py-2 rounded-md bg-secondary text-on-secondary font-label text-label-md hover:opacity-90 cursor-pointer"
                          >
                            Save
                          </button>
                        </div>
                        {goalError && (
                          <p role="alert" className="font-body text-body-sm text-error">
                            {goalError}
                          </p>
                        )}
                      </form>
                    ) : (
                      <>
                        <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                          Complete {dashboard.weeklyGoalHours} hours of learning this week.
                        </p>
                        <div className="flex items-center justify-between font-label text-label-md">
                          <span className="text-on-surface tabular-nums">
                            {dashboard.weeklyCompletedHours} / {dashboard.weeklyGoalHours.toFixed(1)} hrs
                          </span>
                          <span className="text-secondary tabular-nums">{goalPercent}%</span>
                        </div>
                        <div
                          className="w-full h-2 rounded-full bg-background overflow-hidden"
                          role="progressbar"
                          aria-valuenow={goalPercent}
                          aria-valuemin={0}
                          aria-valuemax={100}
                          aria-label="Weekly learning goal progress"
                        >
                          <div className="h-full bg-secondary rounded-full" style={{ width: `${goalPercent}%` }} />
                        </div>
                        <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                          {remainingGoalHours === 0
                            ? 'Weekly learning goal achieved!'
                            : `${remainingGoalHours} hours remaining to reach your goal`}
                        </p>
                      </>
                    )}
                  </section>

                  {/* Section H: Recent Learning Activity */}
                  <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                    <div className="flex items-center justify-between">
                      <h2 className="font-headline text-headline-sm text-on-surface-card">Recent Activity</h2>
                      <button
                        type="button"
                        onClick={() => onNavigate('/progress')}
                        className="font-label text-label-md text-highlight hover:text-secondary cursor-pointer"
                      >
                        View Analytics
                      </button>
                    </div>
                    <ul className="flex flex-col gap-3">
                      {dashboard.activity.slice(0, 4).map((item, idx) => (
                        <li
                          key={item.id}
                          className={`flex items-start gap-3 ${
                            idx < Math.min(dashboard.activity.length, 4) - 1
                              ? 'pb-3 border-b border-outline-subtle'
                              : ''
                          }`}
                        >
                          <span
                            className={`material-symbols-outlined text-[18px] mt-0.5 ${
                              item.iconTone === 'secondary' ? 'text-secondary' : 'text-highlight'
                            }`}
                            aria-hidden="true"
                          >
                            {item.icon}
                          </span>
                          <div>
                            <p className="font-body text-body-sm text-on-surface">{item.title}</p>
                            <p className="font-body text-body-sm text-on-surface-muted">{item.meta}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </section>
                </div>
              </div>

              {/* Section J: Recommended Courses */}
              <section id="recommended" className="flex flex-col gap-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="font-headline text-headline-md text-on-background">Recommended Courses</h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Curated from the EdvoSkill catalog based on your learning path
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('/courses')}
                    className="font-label text-label-lg text-highlight hover:text-secondary whitespace-nowrap cursor-pointer"
                  >
                    Browse All Courses
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
                  {RECOMMENDED_DASHBOARD_COURSES.map((rec) => {
                    const isEnrolled = dashboard.courses.some((c) => c.id === rec.id);
                    return (
                      <article
                        key={rec.id}
                        className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4"
                      >
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center justify-between gap-2 font-label text-label-md">
                            <span
                              className={rec.categoryTone === 'primary' ? 'text-highlight' : 'text-secondary'}
                            >
                              {rec.category}
                            </span>
                            <span className="text-on-surface-muted">{rec.level}</span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenCourseDetails?.(rec.id)}
                            className="text-left font-label text-label-lg text-on-surface-card hover:text-highlight transition-colors cursor-pointer"
                          >
                            {rec.title}
                          </button>
                          <p className="font-body text-body-sm text-on-surface-muted">{rec.description}</p>
                        </div>
                        <div className="pt-3 border-t border-outline-subtle flex items-center justify-between gap-2">
                          <span className="font-body text-body-sm text-on-surface-muted">
                            {rec.instructor} · {rec.duration}
                          </span>
                          <button
                            type="button"
                            onClick={() => setActiveRecommendedModal(rec)}
                            className="px-3 py-1.5 rounded-md bg-surface-elevated border border-outline hover:border-primary text-on-surface font-label text-label-md cursor-pointer shrink-0 whitespace-nowrap"
                          >
                            {isEnrolled ? 'Enrolled' : 'Preview'}
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Interactive Modals */}
      <ActiveLessonModal
        course={activeCourseModal}
        onAdvanceLesson={(id) => void handleAdvanceLesson(id)}
        onOpenWorkspace={(id) => (onOpenWorkspace ? onOpenWorkspace(id) : onNavigate('/learn'))}
        onClose={() => setActiveCourseModal(null)}
      />
      <TaskActionModal
        task={activeTaskModal}
        onCompleteTask={(id) => void handleCompleteTask(id)}
        onOpenAssessment={(quizId) =>
          onOpenAssessment ? onOpenAssessment(quizId) : onNavigate('/assessment')
        }
        onOpenAssignments={(assignmentId) =>
          onOpenAssignments ? onOpenAssignments(assignmentId) : onNavigate('/assignments')
        }
        onClose={() => setActiveTaskModal(null)}
      />
      <AiCopilotModal
        open={aiModalOpen}
        initialPrompt={aiInitialPrompt}
        onClose={() => setAiModalOpen(false)}
      />
      <RecommendedPreviewModal
        course={activeRecommendedModal}
        alreadyEnrolled={
          activeRecommendedModal
            ? dashboard.courses.some((c) => c.id === activeRecommendedModal.id)
            : false
        }
        onEnroll={(rec) => void handleEnrollRecommended(rec)}
        onClose={() => setActiveRecommendedModal(null)}
      />
      <LiveClassModal
        session={activeLiveClassModal}
        onEnterClassroom={(sessionId) =>
          onOpenLiveClassroom ? onOpenLiveClassroom(sessionId) : onNavigate('/live-classroom')
        }
        onClose={() => setActiveLiveClassModal(null)}
      />
      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
