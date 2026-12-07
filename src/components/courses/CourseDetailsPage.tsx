import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { DEFAULT_RELATED_COURSES, resolveCourseDetail } from '../../data/courseDetailsData';
import { DEFAULT_USER_DASHBOARD_STATE, RECOMMENDED_DASHBOARD_COURSES } from '../../data/dashboardData';
import { formatRoleLabel } from '../../data/roleUtils';
import {
  AppRoute,
  CourseLessonItem,
  DashboardCourse,
  DashboardNavId,
  UserDashboardState,
  UserSession,
} from '../../types/edvoskill';
import { DashboardHeader } from '../dashboard/DashboardHeader';
import { AiCopilotModal, SupportModal } from '../dashboard/DashboardModals';
import { DashboardSidebar } from '../dashboard/DashboardSidebar';
import { CourseCoverArt } from './CourseArtwork';
import { CoursePreviewModal } from './CoursePreviewModal';
import { InstructorProfileModal } from './InstructorProfileModal';

interface CourseDetailsPageProps {
  courseId: string;
  session: UserSession | null;
  authToken: string | null;
  onSelectCourseId: (courseId: string) => void;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.\s+/i, '');
  const parts = cleaned.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AJ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const CourseDetailsPage: React.FC<CourseDetailsPageProps> = ({
  courseId,
  session,
  authToken,
  onSelectCourseId,
  onNavigate,
  onSignOut,
}) => {
  const course = useMemo(() => resolveCourseDetail(courseId), [courseId]);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);

  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState(false);

  const [enrolledCourses, setEnrolledCourses] = useState<DashboardCourse[]>(
    DEFAULT_USER_DASHBOARD_STATE.courses
  );
  const [enrolledIds, setEnrolledIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [justConfirmed, setJustConfirmed] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  const [statusAnnouncement, setStatusAnnouncement] = useState('');

  const [expandedModuleIds, setExpandedModuleIds] = useState<string[]>(() =>
    course.modules[0] ? [course.modules[0].id] : []
  );

  const [previewOpen, setPreviewOpen] = useState(false);
  const [activePreviewLesson, setActivePreviewLesson] = useState<CourseLessonItem | null>(null);
  const [instructorModalOpen, setInstructorModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);

  useEffect(() => {
    setExpandedModuleIds(course.modules[0] ? [course.modules[0].id] : []);
    setJustConfirmed(false);
  }, [course.id, course.modules]);

  const syncUserCourseState = useCallback(async () => {
    setIsLoading(true);
    setLoadError(false);
    try {
      const summaryRes = await fetch('/api/courses/summary');
      if (!summaryRes.ok) {
        setLoadError(true);
        return;
      }

      if (authToken) {
        const dashRes = await fetch('/api/dashboard', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (dashRes.ok) {
          const data = (await dashRes.json()) as { dashboard?: UserDashboardState };
          if (data.dashboard) {
            setEnrolledCourses(data.dashboard.courses);
            setEnrolledIds(data.dashboard.courses.map((c) => c.id));
            setSavedIds(data.dashboard.savedCourseIds || []);
          }
        }
      }
    } catch {
      setLoadError(true);
    } finally {
      setIsLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    void syncUserCourseState();
  }, [syncUserCourseState]);

  const isEnrolled = enrolledIds.includes(course.id);
  const isSaved = savedIds.includes(course.id);

  const allPreviewableLessons = useMemo(() => {
    const items: CourseLessonItem[] = [];
    course.modules.forEach((mod) => {
      mod.lessons.forEach((les) => {
        if (les.previewable) items.push(les);
      });
    });
    return items.length > 0 ? items : course.modules[0]?.lessons.slice(0, 2) || [];
  }, [course.modules]);

  const allExpanded =
    course.modules.length > 0 && course.modules.every((m) => expandedModuleIds.includes(m.id));

  const toggleModule = (modId: string) => {
    setExpandedModuleIds((prev) =>
      prev.includes(modId) ? prev.filter((id) => id !== modId) : [...prev, modId]
    );
  };

  const toggleAllModules = () => {
    if (allExpanded) {
      setExpandedModuleIds([]);
    } else {
      setExpandedModuleIds(course.modules.map((m) => m.id));
    }
  };

  const handleToggleWishlist = async () => {
    if (authToken) {
      try {
        const res = await fetch(`/api/courses/${encodeURIComponent(course.id)}/bookmark`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { savedCourseIds?: string[]; saved?: boolean };
          if (data.savedCourseIds) {
            setSavedIds(data.savedCourseIds);
            setStatusAnnouncement(
              data.saved ? 'Course added to your wishlist.' : 'Course removed from your wishlist.'
            );
            return;
          }
        }
      } catch {
        // Fallback local update
      }
    }

    const nextSaved = !isSaved;
    setSavedIds((prev) => (nextSaved ? [...prev, course.id] : prev.filter((id) => id !== course.id)));
    setStatusAnnouncement(
      nextSaved ? 'Course added to your wishlist.' : 'Course removed from your wishlist.'
    );
  };

  const handleEnrollOrContinue = async () => {
    if (isEnrolled) {
      onNavigate('/learn');
      return;
    }

    setIsEnrolling(true);
    try {
      if (authToken) {
        const res = await fetch('/api/dashboard/enroll', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ courseId: course.id }),
        });
        if (res.ok) {
          const data = (await res.json()) as { dashboard?: UserDashboardState };
          if (data.dashboard) {
            setEnrolledCourses(data.dashboard.courses);
            setEnrolledIds(data.dashboard.courses.map((c) => c.id));
          }
        }
      } else {
        setEnrolledIds((prev) => (prev.includes(course.id) ? prev : [...prev, course.id]));
      }
      setJustConfirmed(true);
      setStatusAnnouncement(`Enrollment confirmed for ${course.title}.`);
    } finally {
      setIsEnrolling(false);
    }
  };

  const openLessonPreview = (lesson?: CourseLessonItem) => {
    setActivePreviewLesson(lesson || allPreviewableLessons[0] || null);
    setPreviewOpen(true);
  };

  const handleSelectNav = (navId: DashboardNavId) => {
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

  const userName = session?.name || 'Alex Johnson';
  const userEmail = session?.email || 'alex.johnson@student.edu';
  const userRoleLabel = formatRoleLabel(session?.role);
  const userInitials = getInitials(userName);

  const primaryCtaLabel = isEnrolling
    ? 'Processing...'
    : isEnrolled
    ? justConfirmed
      ? 'Start Learning'
      : 'Continue Learning'
    : 'Enroll Now';

  return (
    <div className="min-h-screen flex flex-col lg:flex-row overflow-x-hidden bg-background text-on-background">
      <DashboardSidebar
        activeNav="discover"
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
          pageTitle="Course Details"
          breadcrumbLabel="Course Details"
          parentCrumb={{ label: 'Discover Courses', onClick: () => onNavigate('/courses') }}
          userName={userName}
          userEmail={userEmail}
          userInitials={userInitials}
          isAuthenticated={Boolean(session)}
          courses={enrolledCourses}
          recommended={RECOMMENDED_DASHBOARD_COURSES}
          unreadCount={unreadCount}
          notifOpen={notifOpen}
          onToggleNotif={() => setNotifOpen((prev) => !prev)}
          onMarkAllRead={() => setUnreadCount(0)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenAiModal={() => setAiModalOpen(true)}
          onOpenHelp={() => setSupportModalOpen(true)}
          onOpenSettings={() => onNavigate('/settings')}
          onSelectCourse={(id) => {
            onSelectCourseId(id);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSelectRecommended={(rec) => {
            onSelectCourseId(rec.id);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onNavigate={onNavigate}
          onSignOut={() => {
            onSignOut();
            onNavigate('/login');
          }}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-12 flex flex-col gap-8 max-w-[1440px] w-full mx-auto">
          {/* Catalog Back Navigation */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/courses')}
              className="inline-flex items-center gap-1.5 font-label text-label-md text-on-surface-muted hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                arrow_back
              </span>
              <span>Back to Catalog</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/dashboard')}
              className="inline-flex items-center gap-1.5 font-label text-label-md text-highlight hover:text-secondary cursor-pointer"
            >
              <span>Student Dashboard</span>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>

          <div aria-live="polite" className="sr-only">
            {statusAnnouncement}
          </div>

          {isLoading ? (
            <section aria-label="Loading course details" className="flex flex-col gap-6">
              <div className="rounded-lg bg-surface-card border border-outline p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 animate-pulse motion-reduce:animate-none">
                <div className="lg:col-span-7 flex flex-col gap-4">
                  <div className="h-5 w-40 rounded bg-surface-elevated" />
                  <div className="h-10 w-5/6 rounded bg-surface-elevated" />
                  <div className="h-5 w-full rounded bg-surface-elevated" />
                </div>
                <div className="lg:col-span-5 h-60 rounded-md bg-surface-elevated" />
              </div>
            </section>
          ) : loadError ? (
            <section
              role="alert"
              className="rounded-lg bg-surface-card border border-error/60 p-10 text-center flex flex-col items-center gap-4"
            >
              <span className="material-symbols-outlined text-[40px] text-error" aria-hidden="true">
                cloud_off
              </span>
              <h2 className="font-headline text-headline-md text-on-surface">
                Unable to Load Course Details
              </h2>
              <p className="font-body text-body-md text-on-surface-muted max-w-md text-pretty">
                We encountered a connection issue while retrieving this course. Please try again.
              </p>
              <button
                type="button"
                onClick={() => void syncUserCourseState()}
                className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg cursor-pointer"
              >
                Retry Request
              </button>
            </section>
          ) : (
            <>
              {/* Course Hero Section */}
              <section
                aria-labelledby="course-title"
                className="rounded-lg bg-surface border border-outline hero-glow p-6 lg:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center"
              >
                {/* Left Column */}
                <div className="lg:col-span-7 flex flex-col gap-5">
                  <div className="flex flex-wrap items-center gap-2.5 font-label text-label-md">
                    <span className="text-highlight">{course.category}</span>
                    <span className="text-outline" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-secondary">{course.level}</span>
                    {isEnrolled && (
                      <>
                        <span className="text-outline" aria-hidden="true">
                          ·
                        </span>
                        <span className="inline-flex items-center gap-1 text-success">
                          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                            check_circle
                          </span>
                          <span>Enrolled</span>
                        </span>
                      </>
                    )}
                  </div>

                  <div className="flex flex-col gap-3">
                    <h1
                      id="course-title"
                      className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-surface text-balance"
                    >
                      {course.title}
                    </h1>
                    <p className="font-body text-body-md text-on-surface-muted max-w-prose text-pretty">
                      {course.subtitle}
                    </p>
                  </div>

                  {/* Compact Metadata Row */}
                  <dl className="flex flex-wrap items-center gap-x-5 gap-y-2.5 pt-1 text-on-surface-muted font-body text-body-sm">
                    <div className="flex items-center gap-1.5">
                      <dt className="sr-only">Instructor</dt>
                      <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                        person
                      </span>
                      <dd className="text-on-surface font-label text-label-md">{course.instructorName}</dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <dt className="sr-only">Estimated duration</dt>
                      <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                        schedule
                      </span>
                      <dd className="tabular-nums">{course.durationLabel}</dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <dt className="sr-only">Total lessons</dt>
                      <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                        play_lesson
                      </span>
                      <dd className="tabular-nums">{course.lessonsLabel}</dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <dt className="sr-only">Language</dt>
                      <span className="material-symbols-outlined text-[18px] text-on-surface-muted" aria-hidden="true">
                        language
                      </span>
                      <dd>{course.language}</dd>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <dt className="sr-only">Last updated</dt>
                      <span className="material-symbols-outlined text-[18px] text-on-surface-muted" aria-hidden="true">
                        update
                      </span>
                      <dd>{course.updatedLabel}</dd>
                    </div>
                  </dl>

                  {/* Hero Actions */}
                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      disabled={isEnrolling}
                      onClick={() => void handleEnrollOrContinue()}
                      className="px-5 py-2.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight disabled:opacity-60 font-label text-label-lg inline-flex items-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {isEnrolled ? 'play_arrow' : 'school'}
                      </span>
                      <span>{primaryCtaLabel}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openLessonPreview()}
                      className="px-4 py-2.5 rounded-md bg-surface-card border border-outline hover:border-primary hover:bg-surface-elevated text-on-surface font-label text-label-lg inline-flex items-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                        play_circle
                      </span>
                      <span>Preview Course</span>
                    </button>

                    <button
                      type="button"
                      aria-pressed={isSaved}
                      onClick={() => void handleToggleWishlist()}
                      className={`px-4 py-2.5 rounded-md bg-surface-card border font-label text-label-lg inline-flex items-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                        isSaved
                          ? 'border-highlight text-highlight'
                          : 'border-outline hover:border-highlight text-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {isSaved ? 'bookmark' : 'bookmark_border'}
                      </span>
                      <span>{isSaved ? 'Saved in Wishlist' : 'Add to Wishlist'}</span>
                    </button>
                  </div>
                </div>

                {/* Right Column — Course Preview Card */}
                <div className="lg:col-span-5">
                  <div className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col">
                    <div className="relative aspect-video bg-surface-elevated">
                      <CourseCoverArt
                        title={course.title}
                        category={course.category}
                        tone={course.tone}
                        compact
                      />
                      <div className="absolute inset-0 bg-background/45 flex flex-col items-center justify-center gap-2.5 p-4 z-20">
                        <button
                          type="button"
                          onClick={() => openLessonPreview()}
                          aria-label={`Play course preview video (${allPreviewableLessons[0]?.duration || '03:45'})`}
                          className="w-14 h-14 rounded-full bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight flex items-center justify-center border border-on-primary/20 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                            play_arrow
                          </span>
                        </button>
                        <span className="px-3 py-1 rounded-md bg-background/85 border border-outline text-on-surface font-label text-label-md tabular-nums">
                          Preview · {allPreviewableLessons[0]?.duration || '03:45'}
                        </span>
                      </div>
                    </div>
                    <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-t border-outline-subtle bg-surface-card">
                      <span className="font-body text-body-sm text-on-surface-muted inline-flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                          workspace_premium
                        </span>
                        <span>Certificate included</span>
                      </span>
                      <span className="font-body text-body-sm text-on-surface-muted inline-flex items-center gap-1.5">
                        <span className="material-symbols-outlined text-[16px] text-highlight" aria-hidden="true">
                          code
                        </span>
                        <span>Guided labs &amp; capstone</span>
                      </span>
                    </div>
                  </div>
                </div>
              </section>

              {/* Main Two-Column Body */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left 8 Columns */}
                <div className="lg:col-span-8 flex flex-col gap-8">
                  {/* What You Will Learn */}
                  <section
                    aria-labelledby="outcomes-heading"
                    className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4"
                  >
                    <h2 id="outcomes-heading" className="font-headline text-headline-md text-on-surface-card">
                      What You&apos;ll Learn
                    </h2>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      {course.outcomes.map((outcome) => (
                        <li key={outcome} className="flex items-start gap-2.5">
                          <span
                            className="material-symbols-outlined text-[20px] text-secondary shrink-0 mt-0.5"
                            aria-hidden="true"
                          >
                            check_circle
                          </span>
                          <span className="font-body text-body-sm text-on-surface">{outcome}</span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  {/* Course Curriculum */}
                  <section
                    aria-labelledby="curriculum-heading"
                    className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-5"
                  >
                    <div className="flex flex-wrap items-end justify-between gap-4">
                      <div className="flex flex-col gap-1">
                        <h2 id="curriculum-heading" className="font-headline text-headline-md text-on-surface-card">
                          Course Curriculum
                        </h2>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          Explore the modules and lessons included in this course.
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-3">
                        <span className="font-label text-label-md text-on-surface-muted tabular-nums">
                          {course.curriculumSummary}
                        </span>
                        <button
                          type="button"
                          onClick={toggleAllModules}
                          className="px-3 py-1.5 rounded-md bg-surface-elevated border border-outline hover:border-primary text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          {allExpanded ? 'Collapse All' : 'Expand All'}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col gap-3">
                      {course.modules.map((mod) => {
                        const isOpen = expandedModuleIds.includes(mod.id);
                        return (
                          <div
                            key={mod.id}
                            className="rounded-md bg-surface-elevated border border-outline overflow-hidden"
                          >
                            <button
                              type="button"
                              aria-expanded={isOpen}
                              aria-controls={`panel-${mod.id}`}
                              onClick={() => toggleModule(mod.id)}
                              className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-surface-card/60 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                            >
                              <div className="flex flex-col gap-0.5 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-label text-label-md text-highlight tabular-nums">
                                    {mod.numberLabel}
                                  </span>
                                  <span className="font-label text-label-lg text-on-surface">{mod.title}</span>
                                </div>
                                <span className="font-body text-body-sm text-on-surface-muted">{mod.summary}</span>
                              </div>
                              <div className="flex items-center gap-3 shrink-0">
                                <span className="hidden sm:inline font-label text-label-md text-on-surface-muted tabular-nums">
                                  {mod.metaLabel}
                                </span>
                                <span
                                  className="material-symbols-outlined text-[20px] text-on-surface-muted"
                                  aria-hidden="true"
                                >
                                  {isOpen ? 'expand_less' : 'expand_more'}
                                </span>
                              </div>
                            </button>

                            {isOpen && (
                              <div
                                id={`panel-${mod.id}`}
                                className="border-t border-outline-subtle divide-y divide-outline-subtle bg-surface"
                              >
                                {mod.lessons.map((lesson, lIdx) => (
                                  <div
                                    key={lesson.id}
                                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                                  >
                                    <div className="flex items-center gap-3 min-w-0">
                                      <span
                                        className={`material-symbols-outlined text-[18px] shrink-0 ${
                                          lesson.previewable || isEnrolled
                                            ? 'text-secondary'
                                            : 'text-on-surface-muted'
                                        }`}
                                        aria-hidden="true"
                                      >
                                        {lesson.icon}
                                      </span>
                                      <div className="min-w-0">
                                        <p className="font-label text-label-lg text-on-surface">{lesson.title}</p>
                                        <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                                          {lesson.kindLabel} · {lesson.duration}
                                        </p>
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      {isEnrolled && mod.numberLabel === 'Module 01' && lIdx === 0 && (
                                        <span className="inline-flex items-center gap-1 font-label text-label-md text-success">
                                          <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                                            check
                                          </span>
                                          <span>Ready</span>
                                        </span>
                                      )}

                                      {lesson.previewable ? (
                                        <button
                                          type="button"
                                          onClick={() => openLessonPreview(lesson)}
                                          className="px-3 py-1 rounded-md bg-secondary-container text-on-secondary-container hover:bg-secondary hover:text-on-secondary font-label text-label-md cursor-pointer transition-colors whitespace-nowrap"
                                        >
                                          Preview
                                        </button>
                                      ) : isEnrolled ? (
                                        <button
                                          type="button"
                                          onClick={() => onNavigate('/learn')}
                                          className="inline-flex items-center gap-1 font-label text-label-md text-secondary hover:text-highlight cursor-pointer whitespace-nowrap"
                                        >
                                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                            play_circle
                                          </span>
                                          <span>Available</span>
                                        </button>
                                      ) : (
                                        <span className="inline-flex items-center gap-1 font-label text-label-md text-on-surface-muted">
                                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                                            lock
                                          </span>
                                          <span>Locked</span>
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* Instructor Information */}
                  <section
                    aria-labelledby="instructor-heading"
                    className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 id="instructor-heading" className="font-headline text-headline-md text-on-surface-card">
                        Meet Your Instructor
                      </h2>
                      <button
                        type="button"
                        onClick={() => setInstructorModalOpen(true)}
                        className="font-label text-label-lg text-highlight hover:text-on-surface inline-flex items-center gap-1 cursor-pointer"
                      >
                        <span>View Instructor Profile</span>
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          arrow_forward
                        </span>
                      </button>
                    </div>
                    <div className="flex flex-col sm:flex-row items-start gap-5">
                      <div className="w-20 h-20 rounded-full bg-primary-container border border-primary/50 text-on-primary-container font-headline text-headline-sm flex items-center justify-center shrink-0">
                        {getInitials(course.instructorName)}
                      </div>
                      <div className="flex flex-col gap-2.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h3 className="font-headline text-headline-sm text-on-surface">{course.instructorName}</h3>
                          <span className="inline-flex items-center gap-1 font-label text-label-md text-secondary">
                            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                              verified
                            </span>
                            <span>Verified Instructor</span>
                          </span>
                        </div>
                        <p className="font-label text-label-lg text-highlight text-balance">
                          {course.instructorRole}
                        </p>
                        <p className="font-body text-body-sm text-on-surface-muted max-w-prose text-pretty">
                          {course.instructorBio}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 pt-1 font-label text-label-md text-on-surface-muted">
                          {course.instructorExpertise.map((tag, idx) => (
                            <React.Fragment key={tag}>
                              {idx > 0 && <span aria-hidden="true">·</span>}
                              <span>{tag}</span>
                            </React.Fragment>
                          ))}
                        </div>
                      </div>
                    </div>
                  </section>

                  {/* Requirements & Who Should Take This Course */}
                  <div className="grid grid-cols-1 2xl:grid-cols-2 gap-6">
                    <section
                      aria-labelledby="requirements-heading"
                      className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4"
                    >
                      <h2 id="requirements-heading" className="font-title text-title-md text-on-surface-card">
                        Requirements
                      </h2>
                      <ul className="flex flex-col gap-2.5">
                        {course.requirements.map((req, idx) => (
                          <li key={req} className="flex items-start gap-2.5 font-body text-body-sm text-on-surface-muted">
                            <span
                              className="material-symbols-outlined text-[18px] text-highlight shrink-0 mt-0.5"
                              aria-hidden="true"
                            >
                              {idx === 0 ? 'laptop_mac' : idx === 1 ? 'wifi' : 'code'}
                            </span>
                            <span>{req}</span>
                          </li>
                        ))}
                      </ul>
                    </section>

                    <section
                      aria-labelledby="audience-heading"
                      className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4"
                    >
                      <h2 id="audience-heading" className="font-title text-title-md text-on-surface-card">
                        Who Should Take This Course?
                      </h2>
                      <ul className="flex flex-col gap-2.5">
                        {course.audiences.map((aud, idx) => (
                          <li key={aud} className="flex items-start gap-2.5 font-body text-body-sm text-on-surface-muted">
                            <span
                              className="material-symbols-outlined text-[18px] text-secondary shrink-0 mt-0.5"
                              aria-hidden="true"
                            >
                              {idx === 0 ? 'group' : idx === 1 ? 'layers' : 'trending_up'}
                            </span>
                            <span>{aud}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  </div>

                  {/* Student Reviews (Neutral Unavailable State) */}
                  <section
                    aria-labelledby="reviews-heading"
                    className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-3"
                  >
                    <h2 id="reviews-heading" className="font-headline text-headline-md text-on-surface-card">
                      Student Reviews
                    </h2>
                    <div className="rounded-md bg-surface-elevated border border-outline-subtle p-5 flex items-start gap-3">
                      <span
                        className="material-symbols-outlined text-[22px] text-on-surface-muted shrink-0 mt-0.5"
                        aria-hidden="true"
                      >
                        rate_review
                      </span>
                      <div className="flex flex-col gap-1">
                        <p className="font-label text-label-lg text-on-surface">Reviews are not yet available</p>
                        <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                          Verified student ratings and written reviews will appear here once learners complete this
                          cohort.
                        </p>
                      </div>
                    </div>
                  </section>
                </div>

                {/* Right 4 Columns: Sticky Course Enrollment Card */}
                <aside aria-label="Course enrollment panel" className="lg:col-span-4 lg:sticky lg:top-20">
                  <div className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col">
                    <div className="h-44 border-b border-outline-subtle">
                      <CourseCoverArt
                        title={course.title}
                        category={course.category}
                        tone={course.tone}
                        compact
                      />
                    </div>
                    <div className="p-6 flex flex-col gap-5">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <p className="font-label text-label-md text-on-surface-muted">Course Enrollment</p>
                          <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                            {course.priceLabel}
                          </p>
                        </div>
                        <span
                          className={`font-label text-label-md inline-flex items-center gap-1 ${
                            isEnrolled ? 'text-success' : 'text-secondary'
                          }`}
                        >
                          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                            {isEnrolled ? 'verified' : 'lock_open'}
                          </span>
                          <span>{isEnrolled ? (justConfirmed ? 'Confirmed' : 'Enrolled') : 'Open'}</span>
                        </span>
                      </div>

                      {isEnrolled && (
                        <div className="rounded-md p-3.5 border border-success/50 bg-surface-elevated flex items-start gap-2.5 text-on-surface">
                          <span
                            className="material-symbols-outlined text-[18px] text-success shrink-0 mt-0.5"
                            aria-hidden="true"
                          >
                            {justConfirmed ? 'verified' : 'check_circle'}
                          </span>
                          <div className="flex flex-col gap-0.5">
                            <p className="font-label text-label-lg">
                              {justConfirmed ? 'Enrollment confirmed' : 'You are enrolled'}
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              {justConfirmed
                                ? 'Your registration is complete. Start Learning to open your workspace.'
                                : 'All course modules are unlocked in your Student Dashboard.'}
                            </p>
                          </div>
                        </div>
                      )}

                      <div className="flex flex-col gap-2.5">
                        <button
                          type="button"
                          disabled={isEnrolling}
                          onClick={() => void handleEnrollOrContinue()}
                          className="w-full px-4 py-3 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight disabled:opacity-60 font-label text-label-lg inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                            {isEnrolled ? 'play_arrow' : 'school'}
                          </span>
                          <span>{primaryCtaLabel}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => openLessonPreview()}
                          className="w-full px-4 py-2.5 rounded-md bg-surface-elevated border border-outline hover:border-primary text-on-surface font-label text-label-lg inline-flex items-center justify-center gap-2 transition-colors duration-150 cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                        >
                          <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                            play_circle
                          </span>
                          <span>Preview Course</span>
                        </button>
                      </div>

                      <div className="pt-4 border-t border-outline-subtle flex flex-col gap-2.5">
                        <p className="font-label text-label-md text-on-surface">This course includes:</p>
                        <ul className="flex flex-col gap-2 font-body text-body-sm text-on-surface-muted">
                          <li className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                              all_inclusive
                            </span>
                            <span>Self-paced access to all modules</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                              terminal
                            </span>
                            <span>Hands-on labs and final capstone</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                              auto_awesome
                            </span>
                            <span>AI Learning Assistant study support</span>
                          </li>
                          <li className="flex items-center gap-2">
                            <span className="material-symbols-outlined text-[16px] text-secondary" aria-hidden="true">
                              workspace_premium
                            </span>
                            <span>Certificate of completion</span>
                          </li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </aside>
              </div>

              {/* Related Courses */}
              <section aria-labelledby="related-heading" className="flex flex-col gap-4 pt-2">
                <div className="flex items-center justify-between gap-3">
                  <h2
                    id="related-heading"
                    className="font-title text-title-md sm:font-headline sm:text-headline-md text-on-background"
                  >
                    You May Also Like
                  </h2>
                  <button
                    type="button"
                    onClick={() => onNavigate('/courses')}
                    className="font-label text-label-lg text-highlight hover:text-on-surface shrink-0 cursor-pointer"
                  >
                    Explore Catalog
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
                  {DEFAULT_RELATED_COURSES.filter((r) => r.id !== course.id).map((rel) => (
                    <article
                      key={rel.id}
                      className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col justify-between h-full"
                    >
                      <div>
                        <div className="h-44 border-b border-outline-subtle">
                          <CourseCoverArt
                            title={rel.title}
                            category={rel.category}
                            tone={rel.tone}
                            compact
                          />
                        </div>
                        <div className="p-5 flex flex-col gap-2">
                          <div className="flex flex-wrap items-center gap-2 font-label text-label-md">
                            <span className={rel.tone === 'primary' ? 'text-highlight' : 'text-secondary'}>
                              {rel.category}
                            </span>
                            <span className="text-outline" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-secondary tabular-nums">
                              {rel.level} · {rel.durationLabel}
                            </span>
                          </div>
                          <h3 className="font-label text-label-lg sm:font-title sm:text-title-md text-on-surface-card">
                            {rel.title}
                          </h3>
                          <p className="font-body text-body-sm text-on-surface-muted">{rel.subtitle}</p>
                        </div>
                      </div>
                      <div className="px-5 pb-5 pt-3 border-t border-outline-subtle mx-5 flex items-center justify-between gap-3">
                        <span
                          className={`font-label text-label-lg tabular-nums ${
                            rel.priceLabel === 'Free' ? 'text-secondary' : 'text-on-surface'
                          }`}
                        >
                          {rel.priceLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            onSelectCourseId(rel.id);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="px-3.5 py-1.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors duration-150 cursor-pointer whitespace-nowrap"
                        >
                          View Course
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      {/* Mobile Sticky Bottom Enrollment Bar */}
      {!isLoading && !loadError && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-surface border-t border-outline px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="font-label text-label-lg text-on-surface truncate">{course.title}</p>
            <p className="font-label text-label-md text-secondary tabular-nums">{course.priceLabel}</p>
          </div>
          <button
            type="button"
            disabled={isEnrolling}
            onClick={() => void handleEnrollOrContinue()}
            className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md shrink-0 whitespace-nowrap cursor-pointer"
          >
            {primaryCtaLabel}
          </button>
        </div>
      )}

      <CoursePreviewModal
        open={previewOpen}
        courseTitle={course.title}
        category={course.category}
        tone={course.tone}
        previewLessons={allPreviewableLessons}
        initialLesson={activePreviewLesson}
        isEnrolled={isEnrolled}
        onSelectLesson={(lesson) => setActivePreviewLesson(lesson)}
        onEnrollOrContinue={() => void handleEnrollOrContinue()}
        onClose={() => setPreviewOpen(false)}
      />

      <InstructorProfileModal
        open={instructorModalOpen}
        instructorName={course.instructorName}
        instructorRole={course.instructorRole}
        instructorBio={course.instructorBio}
        expertise={course.instructorExpertise}
        onSelectCourse={(id) => {
          onSelectCourseId(id);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onClose={() => setInstructorModalOpen(false)}
      />

      <AiCopilotModal open={aiModalOpen} onClose={() => setAiModalOpen(false)} />
      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
