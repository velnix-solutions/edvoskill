import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  DEFAULT_USER_DASHBOARD_STATE,
  RECOMMENDED_DASHBOARD_COURSES,
} from '../../data/dashboardData';
import { getPostLoginRoute } from '../../data/instructorDashboardData';
import { formatRoleLabel, getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  INITIAL_NOTIFICATION_PREFERENCES,
  NOTIFICATION_FILTER_TABS,
  computeNotificationSummary,
  filterAndSortNotifications,
  groupNotificationsByTime,
} from '../../data/notificationsData';
import {
  AppRoute,
  DashboardNavId,
  NotificationFilterCategory,
  NotificationPreferenceState,
  NotificationSortOption,
  NotificationWorkspaceState,
  StudentNotification,
  UserDashboardState,
  UserSession,
} from '../../types/edvoskill';
import { DashboardHeader } from '../dashboard/DashboardHeader';
import { AiCopilotModal, SupportModal } from '../dashboard/DashboardModals';
import { DashboardSidebar } from '../dashboard/DashboardSidebar';
import { NotificationPreferencesModal } from './NotificationPreferencesModal';

interface NotificationsPageProps {
  session: UserSession | null;
  authToken: string | null;
  notifications: StudentNotification[];
  onToggleRead: (id: string) => void;
  onMarkAllRead: () => void;
  onOpenCourseDetails: (courseId: string) => void;
  onOpenWorkspace: (courseId?: string) => void;
  onOpenAssessment: (quizId?: string) => void;
  onOpenAssignments: (assignmentId?: string) => void;
  onOpenLiveClassroom: (sessionId?: string) => void;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

const VIEW_STATE_OPTIONS: { id: NotificationWorkspaceState; label: string }[] = [
  { id: 'default', label: 'Default Feed' },
  { id: 'loading', label: 'Loading' },
  { id: 'empty', label: 'Empty State' },
  { id: 'error', label: 'Error' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AJ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getAccentClass(tone: StudentNotification['accentTone']): string {
  if (tone === 'warning') return 'text-warning';
  if (tone === 'highlight') return 'text-highlight';
  return 'text-secondary';
}

export const NotificationsPage: React.FC<NotificationsPageProps> = ({
  session,
  authToken,
  notifications,
  onToggleRead,
  onMarkAllRead,
  onOpenCourseDetails,
  onOpenWorkspace,
  onOpenAssessment,
  onOpenAssignments,
  onOpenLiveClassroom,
  onNavigate,
  onSignOut,
}) => {
  const [workspaceState, setWorkspaceState] = useState<NotificationWorkspaceState>('default');
  const [activeCategory, setActiveCategory] = useState<NotificationFilterCategory>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<NotificationSortOption>('newest');
  const [markingAll, setMarkingAll] = useState(false);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [preferences, setPreferences] = useState<NotificationPreferenceState>(
    INITIAL_NOTIFICATION_PREFERENCES
  );
  const [announcerMsg, setAnnouncerMsg] = useState('');

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [dashboardSnapshot, setDashboardSnapshot] = useState<UserDashboardState>(
    DEFAULT_USER_DASHBOARD_STATE
  );

  const markAllTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (markAllTimerRef.current !== null) {
        window.clearTimeout(markAllTimerRef.current);
      }
    };
  }, []);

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
        // Keep local dashboard snapshot when offline
      });
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  const userName = session?.name || 'Alex Johnson';
  const userEmail = session?.email || 'alex.johnson@edvoskill.edu';
  const userInitials = getInitials(userName);

  const summary = useMemo(() => computeNotificationSummary(notifications), [notifications]);

  const filteredNotifications = useMemo(
    () =>
      filterAndSortNotifications(notifications, {
        category: activeCategory,
        query: searchQuery,
        sortBy,
      }),
    [notifications, activeCategory, searchQuery, sortBy]
  );

  const groupedNotifications = useMemo(
    () => groupNotificationsByTime(filteredNotifications, sortBy),
    [filteredNotifications, sortBy]
  );

  const handleNavSelect = (navId: DashboardNavId) => {
    setMobileSidebarOpen(false);
    if (navId === 'notifications') return;
    if (navId === 'dashboard') onNavigate(getPostLoginRoute(session));
    else if (navId === 'courses') onOpenWorkspace('full-stack-web');
    else if (navId === 'discover') onNavigate('/courses');
    else if (navId === 'assignments') onOpenAssignments('asg-204-srs');
    else if (navId === 'quizzes') onOpenAssessment('database-fundamentals-quiz-01');
    else if (navId === 'progress') onNavigate('/progress');
    else if (navId === 'live-classes') onOpenLiveClassroom('db-normalization-workshop');
    else if (navId === 'certificates') onNavigate('/certificates');
    else if (navId === 'ai-assistant') onNavigate('/ai-assistant');
  };

  const handleNotificationAction = (item: StudentNotification) => {
    if (item.unread) {
      onToggleRead(item.id);
    }
    if (item.targetRoute === '/assignments') {
      onOpenAssignments(item.targetId);
    } else if (item.targetRoute === '/live-classroom') {
      onOpenLiveClassroom(item.targetId);
    } else if (item.targetRoute === '/assessment') {
      onOpenAssessment(item.targetId);
    } else if (item.targetRoute === '/learn') {
      onOpenWorkspace(item.targetId);
    } else {
      onNavigate(item.targetRoute);
    }
  };

  const handleMarkAllAsRead = () => {
    if (markingAll || summary.unreadCount === 0) return;
    setMarkingAll(true);
    markAllTimerRef.current = window.setTimeout(() => {
      onMarkAllRead();
      setMarkingAll(false);
      setAnnouncerMsg('All notifications marked as read.');
    }, 250);
  };

  const handleClearFilters = () => {
    setActiveCategory('all');
    setSearchQuery('');
    setSortBy('newest');
    setAnnouncerMsg('Notification filters cleared.');
  };

  const hasActiveFilter = activeCategory !== 'all' || searchQuery.trim().length > 0;

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col lg:flex-row overflow-x-hidden">
      <DashboardSidebar
        activeNav="notifications"
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        userName={userName}
        userInitials={userInitials}
        userRoleLabel={formatRoleLabel(session?.role)}
        isAuthenticated={Boolean(session)}
        unreadBadgeCount={summary.unreadCount}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectNav={handleNavSelect}
        onOpenNotifications={() => setMobileSidebarOpen(false)}
        onOpenHelp={() => setSupportModalOpen(true)}
        onOpenSettings={() => onNavigate('/settings')}
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <DashboardHeader
          pageTitle="Notifications"
          breadcrumbLabel="Notifications"
          parentCrumb={{ label: getPortalBreadcrumbLabel(session?.role), onClick: () => onNavigate('/dashboard') }}
          userName={userName}
          userEmail={userEmail}
          userInitials={userInitials}
          isAuthenticated={Boolean(session)}
          courses={dashboardSnapshot.courses}
          recommended={RECOMMENDED_DASHBOARD_COURSES}
          unreadCount={summary.unreadCount}
          notifOpen={notifOpen}
          onToggleNotif={() => setNotifOpen((o) => !o)}
          onMarkAllRead={() => {
            onMarkAllRead();
            setAnnouncerMsg('All notifications marked as read.');
          }}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenAiModal={() => setAiModalOpen(true)}
          onOpenHelp={() => setSupportModalOpen(true)}
          onOpenSettings={() => onNavigate('/settings')}
          onSelectCourse={(courseId) => onOpenCourseDetails(courseId)}
          onSelectRecommended={(rec) => onOpenCourseDetails(rec.id)}
          onNavigate={onNavigate}
          onSignOut={onSignOut}
        />

        <main
          id="notifications-workspace"
          className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-8 max-w-[1440px] w-full mx-auto"
        >
          <div aria-live="polite" className="sr-only">
            {announcerMsg}
          </div>

          {/* Workspace State Switcher */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-muted">
              Notifications State:
            </span>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Preview notifications states"
            >
              {VIEW_STATE_OPTIONS.map((opt) => {
                const active = workspaceState === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setWorkspaceState(opt.id);
                      setAnnouncerMsg(`Notifications view updated to ${opt.label}`);
                    }}
                    className={`px-2.5 py-1 rounded-DEFAULT font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setPrefsOpen(true)}
                className="px-2.5 py-1 rounded-DEFAULT bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Preferences
              </button>
            </div>
          </div>

          {/* Loading Skeleton */}
          {workspaceState === 'loading' && (
            <section className="flex flex-col gap-6 animate-pulse" aria-label="Loading notifications">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
              </div>
              <div className="h-12 rounded-lg bg-surface-card border border-outline" />
              <div className="flex flex-col gap-3">
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
                <div className="h-24 rounded-lg bg-surface-card border border-outline" />
              </div>
            </section>
          )}

          {/* Error State */}
          {workspaceState === 'error' && (
            <section className="rounded-lg bg-surface-card border border-error/60 p-10 text-center flex flex-col items-center gap-4">
              <span className="material-symbols-outlined text-[40px] text-error" aria-hidden="true">
                cloud_off
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Notifications
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                We could not retrieve your latest learning notifications right now. Please check your connection and try again.
              </p>
              <button
                type="button"
                onClick={() => setWorkspaceState('default')}
                className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retry
              </button>
            </section>
          )}

          {/* Empty State */}
          {workspaceState === 'empty' && (
            <section className="rounded-lg bg-surface-card border border-outline p-10 text-center flex flex-col items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-primary-container border border-primary/40 flex items-center justify-center text-on-primary-container">
                <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                  notifications_paused
                </span>
              </div>
              <h2 className="font-headline text-headline-sm text-on-surface text-balance">
                You&apos;re All Caught Up!
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                You have no new notifications right now. We&apos;ll let you know when something important happens in your learning journey.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/dashboard')}
                className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Back to Dashboard
              </button>
            </section>
          )}

          {/* Default Feed */}
          {workspaceState === 'default' && (
            <div className="flex flex-col gap-7">
              {/* Page Title & Actions */}
              <section className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-baseline gap-3">
                    <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background text-balance">
                      Your Notifications
                    </h1>
                    <span className="font-label text-label-lg text-highlight tabular-nums">
                      · {summary.unreadCount} Unread
                    </span>
                  </div>
                  <p className="font-body text-body-md text-on-surface-muted max-w-2xl text-pretty">
                    Stay updated with your courses, assignments, assessments, and learning activities.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={markingAll || summary.unreadCount === 0}
                    onClick={handleMarkAllAsRead}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      done_all
                    </span>
                    <span>{markingAll ? 'Marking...' : 'Mark All as Read'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPrefsOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      tune
                    </span>
                    <span>Notification Settings</span>
                  </button>
                </div>
              </section>

              {/* 4 Summary Metrics */}
              <section
                aria-label="Notification summary"
                className="grid grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
              >
                <div className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      All Notifications
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-on-surface-muted"
                      aria-hidden="true"
                    >
                      inbox
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {summary.totalCount}
                  </p>
                </div>

                <div className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">Unread</span>
                    <span
                      className="material-symbols-outlined text-[18px] text-highlight"
                      aria-hidden="true"
                    >
                      mark_email_unread
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {summary.unreadCount}
                  </p>
                </div>

                <div className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Course Updates
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-secondary"
                      aria-hidden="true"
                    >
                      menu_book
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {summary.courseUpdatesCount}
                  </p>
                </div>

                <div className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Important Reminders
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-warning"
                      aria-hidden="true"
                    >
                      notification_important
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {summary.importantRemindersCount}
                  </p>
                </div>
              </section>

              {/* Category Filters & Search Bar */}
              <section
                aria-label="Filter notifications"
                className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-4"
              >
                <div
                  className="flex items-center gap-2 overflow-x-auto pb-1"
                  role="tablist"
                  aria-label="Notification categories"
                >
                  {NOTIFICATION_FILTER_TABS.map((tab) => {
                    const selected = activeCategory === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveCategory(tab.id)}
                        className={`shrink-0 px-3 py-1.5 rounded-DEFAULT font-label text-label-md whitespace-nowrap cursor-pointer transition-colors ${
                          selected
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface border border-outline text-on-surface-muted hover:text-on-surface'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-outline-subtle">
                  <div className="relative flex-1 min-w-[220px] max-w-md">
                    <label htmlFor="notif-search-input" className="sr-only">
                      Search notifications
                    </label>
                    <span
                      className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    >
                      search
                    </span>
                    <input
                      id="notif-search-input"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search notifications..."
                      className="w-full pl-9 pr-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                    />
                  </div>

                  <div className="flex items-center gap-2.5">
                    <label htmlFor="notif-sort" className="sr-only">
                      Sort notifications
                    </label>
                    <select
                      id="notif-sort"
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as NotificationSortOption)}
                      className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 font-body text-body-sm"
                    >
                      <option value="newest">Sort: Newest</option>
                      <option value="oldest">Sort: Oldest</option>
                    </select>
                    {hasActiveFilter && (
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="px-3 py-2 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Clear Filters
                      </button>
                    )}
                  </div>
                </div>
              </section>

              {/* Grouped Feed or No Matching Results */}
              {groupedNotifications.length === 0 ? (
                <section className="rounded-lg bg-surface-card border border-outline p-10 text-center flex flex-col items-center gap-4">
                  <span
                    className="material-symbols-outlined text-[36px] text-on-surface-muted"
                    aria-hidden="true"
                  >
                    filter_list_off
                  </span>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    No Matching Notifications
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                    No notifications match your current category or search query.
                  </p>
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Clear Filters
                  </button>
                </section>
              ) : (
                <section aria-label="Notification feed" className="flex flex-col gap-6">
                  {groupedNotifications.map((bucket) => (
                    <div key={bucket.group} className="flex flex-col gap-3">
                      <h2 className="font-label text-label-lg text-on-surface-muted">
                        {bucket.group}
                      </h2>

                      <div className="flex flex-col gap-3">
                        {bucket.items.map((item) => (
                          <article
                            key={item.id}
                            className={`rounded-lg p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                              item.unread
                                ? 'bg-surface-card border border-primary/50'
                                : 'bg-surface border border-outline-subtle'
                            }`}
                          >
                            <div className="flex items-start gap-3.5 min-w-0">
                              <div className="w-10 h-10 rounded-md bg-surface-elevated border border-outline flex items-center justify-center shrink-0">
                                <span
                                  className={`material-symbols-outlined text-[20px] ${getAccentClass(
                                    item.accentTone
                                  )}`}
                                  aria-hidden="true"
                                >
                                  {item.icon}
                                </span>
                              </div>

                              <div className="flex flex-col gap-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="font-label text-label-lg text-on-surface">
                                    {item.title}
                                  </h3>
                                  <span
                                    className={`inline-flex items-center gap-1 font-label text-label-md ${
                                      item.unread ? 'text-highlight' : 'text-on-surface-muted'
                                    }`}
                                  >
                                    <span
                                      className="material-symbols-outlined text-[14px]"
                                      aria-hidden="true"
                                    >
                                      {item.unread ? 'mark_email_unread' : 'drafts'}
                                    </span>
                                    <span>{item.unread ? 'Unread' : 'Read'}</span>
                                  </span>
                                  {item.priority && (
                                    <>
                                      <span aria-hidden="true" className="text-on-surface-muted">
                                        ·
                                      </span>
                                      <span className="inline-flex items-center gap-1 font-label text-label-md text-warning">
                                        <span
                                          className="material-symbols-outlined text-[14px]"
                                          aria-hidden="true"
                                        >
                                          priority_high
                                        </span>
                                        <span>{item.priority}</span>
                                      </span>
                                    </>
                                  )}
                                </div>
                                <p className="font-body text-body-sm text-on-surface-muted text-pretty">
                                  {item.message}
                                </p>
                                <p className="font-label text-label-sm text-on-surface-muted tabular-nums mt-0.5">
                                  {item.timeLabel}
                                </p>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleNotificationAction(item)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <span>{item.actionLabel}</span>
                              </button>
                              <button
                                type="button"
                                aria-label={item.unread ? 'Mark as read' : 'Mark as unread'}
                                onClick={() => {
                                  onToggleRead(item.id);
                                  setAnnouncerMsg(
                                    item.unread ? 'Marked as read.' : 'Marked as unread.'
                                  );
                                }}
                                className="inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                  {item.unread ? 'mark_email_read' : 'mark_email_unread'}
                                </span>
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    </div>
                  ))}
                </section>
              )}
            </div>
          )}
        </main>
      </div>

      <NotificationPreferencesModal
        open={prefsOpen}
        preferences={preferences}
        onSave={(next) => {
          setPreferences(next);
          setAnnouncerMsg('Notification preferences saved.');
        }}
        onClose={() => setPrefsOpen(false)}
      />

      <AiCopilotModal open={aiModalOpen} onClose={() => setAiModalOpen(false)} />
      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
