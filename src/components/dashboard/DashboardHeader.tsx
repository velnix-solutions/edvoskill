import React, { useEffect, useRef, useState } from 'react';
import { AppRoute, DashboardCourse, RecommendedCourse } from '../../types/edvoskill';

interface DashboardHeaderProps {
  pageTitle?: string;
  breadcrumbLabel: string;
  parentCrumb?: { label: string; onClick: () => void };
  userName: string;
  userEmail: string;
  userInitials: string;
  isAuthenticated: boolean;
  courses: DashboardCourse[];
  recommended: RecommendedCourse[];
  unreadCount: number;
  notifOpen: boolean;
  onToggleNotif: () => void;
  onMarkAllRead: () => void;
  onOpenMobileSidebar: () => void;
  onOpenAiModal: () => void;
  onOpenHelp: () => void;
  onOpenSettings: () => void;
  showAiShortcut?: boolean;
  onSelectCourse: (courseId: string) => void;
  onSelectRecommended: (course: RecommendedCourse) => void;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

export const DashboardHeader: React.FC<DashboardHeaderProps> = ({
  pageTitle = 'Student Dashboard',
  breadcrumbLabel,
  parentCrumb,
  userName,
  userEmail,
  userInitials,
  isAuthenticated,
  courses,
  recommended,
  unreadCount,
  notifOpen,
  onToggleNotif,
  onMarkAllRead,
  onOpenMobileSidebar,
  onOpenAiModal,
  onOpenHelp,
  onOpenSettings,
  showAiShortcut = true,
  onSelectCourse,
  onSelectRecommended,
  onNavigate,
  onSignOut,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement | null>(null);
  const notifContainerRef = useRef<HTMLDivElement | null>(null);
  const profileContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setSearchOpen(false);
      }
      if (profileContainerRef.current && !profileContainerRef.current.contains(target)) {
        setProfileOpen(false);
      }
      if (notifOpen && notifContainerRef.current && !notifContainerRef.current.contains(target)) {
        onToggleNotif();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen, onToggleNotif]);

  const query = searchQuery.trim().toLowerCase();
  const matchedCourses = courses.filter(
    (c) =>
      !query ||
      c.title.toLowerCase().includes(query) ||
      c.nextLesson.toLowerCase().includes(query) ||
      c.category.toLowerCase().includes(query)
  );
  const matchedRecommended = recommended.filter(
    (r) =>
      !query ||
      r.title.toLowerCase().includes(query) ||
      r.category.toLowerCase().includes(query)
  );

  const firstName = userName.split(' ')[0] || 'Alex';

  return (
    <header className="sticky top-0 z-30 bg-background/90 backdrop-blur-md border-b border-outline px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
      {/* Left Section */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          aria-label="Open navigation menu"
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
              onClick={() => onNavigate('/')}
              className="hover:text-on-surface cursor-pointer"
            >
              Home
            </button>
            {parentCrumb && (
              <>
                <span aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={parentCrumb.onClick}
                  className="hover:text-on-surface cursor-pointer"
                >
                  {parentCrumb.label}
                </button>
              </>
            )}
            <span aria-hidden="true">/</span>
            <span className="text-highlight">{breadcrumbLabel}</span>
          </nav>
          <h1 className="font-headline text-headline-sm text-on-background">{pageTitle}</h1>
        </div>
      </div>

      {/* Center Section: Global Course Search */}
      <div ref={searchContainerRef} className="relative w-full md:flex-1 md:max-w-md order-3 md:order-2">
        <label htmlFor="global-search" className="sr-only">
          Search courses, lessons, and topics
        </label>
        <span
          className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        >
          search
        </span>
        <input
          id="global-search"
          type="search"
          value={searchQuery}
          onFocus={() => setSearchOpen(true)}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setSearchOpen(true);
          }}
          placeholder="Search courses, lessons, and topics..."
          className="w-full pl-10 pr-4 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
        />

        {searchOpen && (
          <div className="absolute left-0 right-0 mt-2 rounded-lg bg-surface-elevated border border-outline shadow-2xl p-2 flex flex-col gap-1 z-40">
            <span className="px-2.5 py-1 font-label text-label-md text-on-surface-muted">
              {query ? 'Matching Courses & Lessons' : 'Suggested Topics'}
            </span>
            {matchedCourses.slice(0, 3).map((course) => (
              <button
                key={course.id}
                type="button"
                onClick={() => {
                  onSelectCourse(course.id);
                  setSearchOpen(false);
                }}
                className="px-2.5 py-2 rounded-md hover:bg-surface-card flex items-center justify-between gap-2 text-body-sm text-on-surface text-left cursor-pointer"
              >
                <span className="truncate">
                  {course.title} — {course.nextLesson}
                </span>
                <span className="font-label text-label-md text-secondary shrink-0">Active</span>
              </button>
            ))}
            {matchedRecommended.slice(0, 2).map((rec) => (
              <button
                key={rec.id}
                type="button"
                onClick={() => {
                  onSelectRecommended(rec);
                  setSearchOpen(false);
                }}
                className="px-2.5 py-2 rounded-md hover:bg-surface-card flex items-center justify-between gap-2 text-body-sm text-on-surface text-left cursor-pointer"
              >
                <span className="truncate">{rec.title}</span>
                <span className="font-label text-label-md text-highlight shrink-0">Catalog</span>
              </button>
            ))}
            {matchedCourses.length === 0 && matchedRecommended.length === 0 && (
              <p className="px-2.5 py-2 font-body text-body-sm text-on-surface-muted">
                No matching courses or lessons found.
              </p>
            )}
          </div>
        )}
      </div>

      {/* Right Section: AI Shortcut, Notifications, Help, Profile */}
      <div className="flex items-center gap-2.5 order-2 md:order-3">
        {showAiShortcut && (
          <button
            type="button"
            onClick={onOpenAiModal}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-primary/40 hover:bg-surface-elevated text-highlight font-label text-label-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              auto_awesome
            </span>
            <span>AI Assistant</span>
          </button>
        )}

        {/* Notification Bell */}
        <div ref={notifContainerRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen(false);
              onToggleNotif();
            }}
            aria-label={`Notifications, ${unreadCount} unread`}
            aria-expanded={notifOpen}
            className="relative inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              notifications
            </span>
            {unreadCount > 0 && (
              <span
                className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-secondary text-on-secondary font-label text-label-sm flex items-center justify-center tabular-nums"
                aria-hidden="true"
              >
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-lg bg-surface-elevated border border-outline shadow-2xl p-4 flex flex-col gap-3 z-40">
              <div className="flex items-center justify-between border-b border-outline-subtle pb-2">
                <span className="font-label text-label-lg text-on-surface">Notifications</span>
                {unreadCount > 0 ? (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="font-label text-label-md text-secondary hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                ) : (
                  <span className="font-label text-label-md text-on-surface-muted">All caught up</span>
                )}
              </div>
              <div className="flex flex-col gap-2 text-body-sm">
                <div className="p-2.5 rounded-md bg-surface-card border border-outline-subtle">
                  <p className="text-on-surface font-medium">Assignment 03 due tomorrow</p>
                  <p className="text-on-surface-muted">Full Stack Web Development</p>
                </div>
                <div className="p-2.5 rounded-md bg-surface-card border border-outline-subtle">
                  <p className="text-on-surface font-medium">Live Q&amp;A starts in 25 mins</p>
                  <p className="text-on-surface-muted">Python for Data Science</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onToggleNotif();
                  onNavigate('/notifications');
                }}
                className="w-full py-2 rounded-md bg-primary/15 border border-primary/40 text-highlight hover:bg-primary/25 font-label text-label-md transition-colors cursor-pointer"
              >
                View All Notifications
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={onOpenHelp}
          aria-label="Help and support"
          className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated cursor-pointer"
        >
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
            help
          </span>
        </button>

        {/* Student Avatar & Profile Dropdown */}
        <div ref={profileContainerRef} className="relative">
          <button
            type="button"
            onClick={() => {
              if (notifOpen) onToggleNotif();
              setProfileOpen((prev) => !prev);
            }}
            aria-label="Open student profile menu"
            aria-expanded={profileOpen}
            className="inline-flex items-center gap-2 p-1 pr-2.5 rounded-full bg-surface-card border border-outline hover:bg-surface-elevated cursor-pointer whitespace-nowrap shrink-0"
          >
            <span className="w-8 h-8 rounded-full bg-primary text-on-primary font-label text-label-md flex items-center justify-center">
              {userInitials}
            </span>
            <span className="hidden sm:inline font-label text-label-md text-on-surface">{firstName}</span>
            <span className="material-symbols-outlined text-[16px] text-on-surface-muted" aria-hidden="true">
              expand_more
            </span>
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 rounded-lg bg-surface-elevated border border-outline shadow-2xl p-2 flex flex-col gap-1 z-40">
              <div className="px-3 py-2 border-b border-outline-subtle mb-1">
                <p className="font-label text-label-lg text-on-surface truncate">{userName}</p>
                <p className="font-body text-body-sm text-on-surface-muted truncate">{userEmail}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onOpenSettings();
                }}
                className="px-3 py-2 rounded-md hover:bg-surface-card font-body text-body-sm text-on-surface text-left cursor-pointer"
              >
                Learning Preferences
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onOpenHelp();
                }}
                className="px-3 py-2 rounded-md hover:bg-surface-card font-body text-body-sm text-on-surface text-left cursor-pointer"
              >
                Help &amp; Support
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate('/');
                }}
                className="px-3 py-2 rounded-md hover:bg-surface-card font-body text-body-sm text-on-surface text-left cursor-pointer"
              >
                EdvoSkill Home
              </button>
              <div className="border-t border-outline-subtle my-1" />
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onSignOut();
                  }}
                  className="px-3 py-2 rounded-md hover:bg-surface-card font-label text-label-md text-error text-left cursor-pointer"
                >
                  Sign Out
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    onNavigate('/login');
                  }}
                  className="px-3 py-2 rounded-md hover:bg-surface-card font-label text-label-md text-highlight text-left cursor-pointer"
                >
                  Sign In
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
