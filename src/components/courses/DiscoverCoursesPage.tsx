import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  CATALOG_COURSES,
  DISCOVER_CATEGORIES,
  POPULAR_SEARCH_TAGS,
} from '../../data/discoverCoursesData';
import { DEFAULT_USER_DASHBOARD_STATE, RECOMMENDED_DASHBOARD_COURSES } from '../../data/dashboardData';
import { formatRoleLabel } from '../../data/roleUtils';
import {
  AppRoute,
  CourseDurationBucket,
  CourseLevel,
  CoursePriceType,
  CourseSortOption,
  DashboardCourse,
  DashboardNavId,
  UserDashboardState,
  UserSession,
} from '../../types/edvoskill';
import { DashboardHeader } from '../dashboard/DashboardHeader';
import { AiCopilotModal, SupportModal } from '../dashboard/DashboardModals';
import { DashboardSidebar } from '../dashboard/DashboardSidebar';
import { CourseFilterSidebar } from './CourseFilterSidebar';

interface DiscoverCoursesPageProps {
  session: UserSession | null;
  authToken: string | null;
  onOpenCourseDetails: (courseId: string) => void;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

const PAGE_SIZE = 8;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AJ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const DiscoverCoursesPage: React.FC<DiscoverCoursesPageProps> = ({
  session,
  authToken,
  onOpenCourseDetails,
  onNavigate,
  onSignOut,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);

  const [isLoadingCatalog, setIsLoadingCatalog] = useState(false);
  const [catalogError, setCatalogError] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedLevel, setSelectedLevel] = useState<'All' | CourseLevel>('All');
  const [selectedTypes, setSelectedTypes] = useState<CoursePriceType[]>([]);
  const [selectedDurations, setSelectedDurations] = useState<CourseDurationBucket[]>([]);
  const [selectedLanguage, setSelectedLanguage] = useState<'All' | 'English' | 'Spanish'>('All');
  const [sortBy, setSortBy] = useState<CourseSortOption>('recommended');
  const [currentPage, setCurrentPage] = useState(1);

  const [enrolledCourses, setEnrolledCourses] = useState<DashboardCourse[]>(
    DEFAULT_USER_DASHBOARD_STATE.courses
  );
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<string[]>(() =>
    DEFAULT_USER_DASHBOARD_STATE.courses.map((c) => c.id)
  );
  const [savedCourseIds, setSavedCourseIds] = useState<string[]>([]);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);

  const syncCatalogAndUserState = useCallback(async () => {
    setIsLoadingCatalog(true);
    setCatalogError(false);
    try {
      const summaryRes = await fetch('/api/courses/summary');
      if (!summaryRes.ok) {
        setCatalogError(true);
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
            setEnrolledCourseIds(data.dashboard.courses.map((c) => c.id));
            setSavedCourseIds(data.dashboard.savedCourseIds || []);
          }
        }
      }
    } catch {
      setCatalogError(true);
    } finally {
      setIsLoadingCatalog(false);
    }
  }, [authToken]);

  useEffect(() => {
    void syncCatalogAndUserState();
  }, [syncCatalogAndUserState]);

  const userName = session?.name || 'Alex Johnson';
  const userEmail = session?.email || 'alex.johnson@student.edu';
  const userRoleLabel = formatRoleLabel(session?.role);
  const userInitials = getInitials(userName);

  const featuredCourses = useMemo(() => CATALOG_COURSES.filter((c) => c.featured), []);
  const recommendedCourses = useMemo(() => CATALOG_COURSES.filter((c) => c.recommended), []);
  const recentlyAddedCourses = useMemo(() => CATALOG_COURSES.filter((c) => c.recentlyAdded), []);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = CATALOG_COURSES.filter((course) => {
      const matchQuery =
        !q ||
        course.title.toLowerCase().includes(q) ||
        course.category.toLowerCase().includes(q) ||
        course.instructor.toLowerCase().includes(q) ||
        course.description.toLowerCase().includes(q);
      const matchCat = !selectedCategory || course.category === selectedCategory;
      const matchLevel = selectedLevel === 'All' || course.level === selectedLevel;
      const matchType = selectedTypes.length === 0 || selectedTypes.includes(course.courseType);
      const matchDur = selectedDurations.length === 0 || selectedDurations.includes(course.durationBucket);
      const matchLang = selectedLanguage === 'All' || course.language === selectedLanguage;
      return matchQuery && matchCat && matchLevel && matchType && matchDur && matchLang;
    });

    if (sortBy === 'recent') {
      return [...list].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
    }
    if (sortBy === 'shortest') {
      return [...list].sort((a, b) => a.durationHours - b.durationHours);
    }
    return list;
  }, [searchQuery, selectedCategory, selectedLevel, selectedTypes, selectedDurations, selectedLanguage, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredCourses.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCourses = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredCourses.slice(start, start + PAGE_SIZE);
  }, [filteredCourses, safePage]);

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSelectedLevel('All');
    setSelectedTypes([]);
    setSelectedDurations([]);
    setSelectedLanguage('All');
    setCurrentPage(1);
  };

  const handleToggleType = (type: CoursePriceType) => {
    setCurrentPage(1);
    setSelectedTypes((prev) => (prev.includes(type) ? prev.filter((t) => t !== type) : [...prev, type]));
  };

  const handleToggleDuration = (dur: CourseDurationBucket) => {
    setCurrentPage(1);
    setSelectedDurations((prev) => (prev.includes(dur) ? prev.filter((d) => d !== dur) : [...prev, dur]));
  };

  const handleToggleSave = async (courseId: string) => {
    if (authToken) {
      try {
        const res = await fetch(`/api/courses/${encodeURIComponent(courseId)}/bookmark`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { savedCourseIds?: string[] };
          if (data.savedCourseIds) {
            setSavedCourseIds(data.savedCourseIds);
            return;
          }
        }
      } catch {
        // Fallback local update below
      }
    }
    setSavedCourseIds((prev) =>
      prev.includes(courseId) ? prev.filter((id) => id !== courseId) : [...prev, courseId]
    );
  };

  const handleSelectNav = (navId: DashboardNavId) => {
    if (navId === 'discover') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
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

  const handleHeroSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setCurrentPage(1);
    const el = document.getElementById('catalog-section');
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  const activeFilterChips: { key: string; label: string; onRemove: () => void }[] = [];
  if (searchQuery.trim()) {
    activeFilterChips.push({
      key: 'query',
      label: `Search: "${searchQuery.trim()}"`,
      onRemove: () => {
        setSearchQuery('');
        setCurrentPage(1);
      },
    });
  }
  if (selectedCategory) {
    activeFilterChips.push({
      key: 'category',
      label: selectedCategory,
      onRemove: () => {
        setSelectedCategory('');
        setCurrentPage(1);
      },
    });
  }
  if (selectedLevel !== 'All') {
    activeFilterChips.push({
      key: 'level',
      label: selectedLevel,
      onRemove: () => {
        setSelectedLevel('All');
        setCurrentPage(1);
      },
    });
  }
  selectedTypes.forEach((t) =>
    activeFilterChips.push({
      key: `type-${t}`,
      label: t,
      onRemove: () => handleToggleType(t),
    })
  );
  selectedDurations.forEach((d) =>
    activeFilterChips.push({
      key: `dur-${d}`,
      label: `${d} hrs`,
      onRemove: () => handleToggleDuration(d),
    })
  );
  if (selectedLanguage !== 'All') {
    activeFilterChips.push({
      key: 'lang',
      label: selectedLanguage,
      onRemove: () => {
        setSelectedLanguage('All');
        setCurrentPage(1);
      },
    });
  }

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
          pageTitle="Discover Courses"
          breadcrumbLabel="Discover Courses"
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
          onSelectCourse={(courseId) => {
            const match = CATALOG_COURSES.find((c) => c.id === courseId);
            if (match) onOpenCourseDetails(match.id);
            else onNavigate('/dashboard');
          }}
          onSelectRecommended={(rec) => {
            onOpenCourseDetails(rec.id);
          }}
          onNavigate={onNavigate}
          onSignOut={() => {
            onSignOut();
            onNavigate('/login');
          }}
        />

        <main id="discovery" className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto flex flex-col gap-10">
          {/* Discovery Hero Section */}
          <section className="rounded-xl bg-surface border border-outline p-6 sm:p-8 hero-glow flex flex-col gap-5">
            <div className="max-w-2xl flex flex-col gap-2">
              <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface text-balance">
                Discover Your Next Learning Journey
              </h2>
              <p className="font-body text-body-md text-on-surface-muted text-pretty">
                Explore expert-led courses, develop valuable skills, and move closer to your learning goals.
              </p>
            </div>

            <form onSubmit={handleHeroSearchSubmit} className="flex flex-col sm:flex-row gap-3 max-w-3xl">
              <div className="relative flex-1">
                <label htmlFor="catalog-search" className="sr-only">
                  What would you like to learn today?
                </label>
                <span
                  className="material-symbols-outlined text-[20px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                >
                  search
                </span>
                <input
                  id="catalog-search"
                  type="search"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="What would you like to learn today?"
                  className="w-full pl-11 pr-4 py-3 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/35 focus:outline-none font-body text-body-md"
                />
              </div>
              <button
                type="submit"
                className="px-6 py-3 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-lg transition-colors duration-150 shadow-lg shadow-primary/25 cursor-pointer shrink-0 whitespace-nowrap"
              >
                Search
              </button>
            </form>

            {/* Popular Search Suggestions */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-label text-label-md text-on-surface-muted mr-1">Popular:</span>
              {POPULAR_SEARCH_TAGS.map((tag) => {
                const active = searchQuery.trim().toLowerCase() === tag.query.toLowerCase();
                return (
                  <button
                    key={tag.label}
                    type="button"
                    onClick={() => {
                      setSearchQuery(active ? '' : tag.query);
                      setCurrentPage(1);
                    }}
                    className={`px-3 py-1 rounded-md border font-label text-label-md cursor-pointer whitespace-nowrap transition-colors ${
                      active
                        ? 'bg-primary text-on-primary border-primary'
                        : 'bg-surface-card border-outline hover:border-highlight text-on-surface'
                    }`}
                  >
                    {tag.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Featured Courses Section */}
          <section className="flex flex-col gap-4">
            <div className="flex flex-col gap-1">
              <h2 className="font-headline text-headline-md text-on-background">Featured Courses</h2>
              <p className="font-body text-body-sm text-on-surface-muted">
                Explore selected learning opportunities from the EdvoSkill catalog.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
              {featuredCourses.map((course) => (
                <article
                  key={course.id}
                  className="rounded-lg bg-surface-card border border-outline hover:border-primary/60 transition-colors duration-150 overflow-hidden flex flex-col justify-between"
                >
                  <div>
                    <div className="h-32 bg-surface-elevated border-b border-outline p-4 flex flex-col justify-between">
                      <span
                        className={`font-label text-label-md ${
                          course.tone === 'primary' ? 'text-highlight' : 'text-secondary'
                        }`}
                      >
                        {course.category}
                      </span>
                      <div className="flex items-center justify-between text-on-surface-muted">
                        <span className="font-label text-label-md text-secondary tabular-nums">
                          {course.featuredTag || `${course.level} · ${course.durationHours} hrs`}
                        </span>
                        <span
                          className={`material-symbols-outlined text-[28px] ${
                            course.tone === 'primary' ? 'text-highlight' : 'text-secondary'
                          }`}
                          aria-hidden="true"
                        >
                          {course.icon}
                        </span>
                      </div>
                    </div>
                    <div className="p-5 flex flex-col gap-2">
                      <h3 className="font-label text-label-lg text-on-surface-card">{course.title}</h3>
                      <p className="font-body text-body-sm text-on-surface-muted">{course.description}</p>
                    </div>
                  </div>
                  <div className="px-5 pb-5 flex items-center justify-between gap-3 pt-3 border-t border-outline-subtle mx-5">
                    <span className="font-body text-body-sm text-on-surface-muted truncate">
                      {course.instructor}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenCourseDetails(course.id)}
                      className="px-3.5 py-1.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0"
                    >
                      View Course
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Explore by Category */}
          <section className="flex flex-col gap-4">
            <h2 className="font-headline text-headline-md text-on-background">Explore by Category</h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 items-stretch">
              {DISCOVER_CATEGORIES.map((cat) => {
                const isSelected = selectedCategory === cat.id;
                const iconBoxClass =
                  cat.tone === 'secondary'
                    ? 'bg-secondary-container text-secondary'
                    : cat.tone === 'neutral'
                    ? 'bg-surface-elevated text-highlight'
                    : 'bg-primary/20 text-highlight';
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(isSelected ? '' : cat.id);
                      setCurrentPage(1);
                      const el = document.getElementById('catalog-section');
                      if (el) el.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`text-left rounded-lg bg-surface-card border p-4 flex flex-col gap-2 transition-colors duration-150 cursor-pointer ${
                      isSelected ? 'border-primary ring-1 ring-primary/50' : 'border-outline hover:border-primary'
                    }`}
                  >
                    <span className={`w-9 h-9 rounded-md flex items-center justify-center ${iconBoxClass}`}>
                      <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                        {cat.icon}
                      </span>
                    </span>
                    <span className="font-label text-label-lg text-on-surface">{cat.label}</span>
                    <span className="font-body text-body-sm text-on-surface-muted">{cat.subtitle}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Filtering + All Available Courses */}
          <section id="catalog-section" className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <CourseFilterSidebar
              mobileOpen={mobileFiltersOpen}
              selectedLevel={selectedLevel}
              selectedTypes={selectedTypes}
              selectedDurations={selectedDurations}
              selectedLanguage={selectedLanguage}
              onChangeLevel={(level) => {
                setSelectedLevel(level);
                setCurrentPage(1);
              }}
              onToggleType={handleToggleType}
              onToggleDuration={handleToggleDuration}
              onChangeLanguage={(lang) => {
                setSelectedLanguage(lang);
                setCurrentPage(1);
              }}
              onClearAll={clearAllFilters}
            />

            {/* Main Course Listing */}
            <div className="lg:col-span-9 flex flex-col gap-5">
              {/* Listing Header & Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-headline text-headline-md text-on-background">Explore All Courses</h2>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Showing {filteredCourses.length} {filteredCourses.length === 1 ? 'course' : 'courses'}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setMobileFiltersOpen((prev) => !prev)}
                    aria-expanded={mobileFiltersOpen}
                    className="lg:hidden inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      tune
                    </span>
                    <span>Filters</span>
                  </button>

                  <label htmlFor="sort-select" className="sr-only">
                    Sort courses
                  </label>
                  <select
                    id="sort-select"
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value as CourseSortOption);
                      setCurrentPage(1);
                    }}
                    className="rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md py-2 px-3 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none"
                  >
                    <option value="recommended">Sort: Recommended</option>
                    <option value="recent">Sort: Recently Added</option>
                    <option value="shortest">Sort: Shortest Duration</option>
                  </select>
                </div>
              </div>

              {/* Active Filter Controls */}
              {activeFilterChips.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {activeFilterChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={chip.onRemove}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-primary-container text-on-primary-container hover:bg-primary hover:text-on-primary font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <span>{chip.label}</span>
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        close
                      </span>
                    </button>
                  ))}
                </div>
              )}

              {/* Catalog States */}
              {isLoadingCatalog ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5" aria-label="Loading courses">
                  {[0, 1, 2, 3].map((idx) => (
                    <div
                      key={idx}
                      className="h-64 rounded-lg bg-surface-card border border-outline animate-pulse motion-reduce:animate-none"
                    />
                  ))}
                </div>
              ) : catalogError ? (
                <div
                  role="alert"
                  className="rounded-lg bg-surface-card border border-error/50 p-6 flex flex-col items-center text-center gap-3"
                >
                  <span className="material-symbols-outlined text-[32px] text-error" aria-hidden="true">
                    error
                  </span>
                  <h3 className="font-headline text-headline-sm text-on-surface">Unable to Load Courses</h3>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Check your connection and try refreshing the catalog.
                  </p>
                  <button
                    type="button"
                    onClick={() => void syncCatalogAndUserState()}
                    className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md cursor-pointer"
                  >
                    Retry
                  </button>
                </div>
              ) : filteredCourses.length === 0 ? (
                <div className="rounded-lg bg-surface-card border border-outline p-10 text-center flex flex-col items-center gap-3">
                  <span className="material-symbols-outlined text-[36px] text-highlight" aria-hidden="true">
                    search_off
                  </span>
                  <h3 className="font-headline text-headline-sm text-on-surface">No Courses Found</h3>
                  <p className="font-body text-body-sm text-on-surface-muted max-w-md text-balance">
                    We couldn&apos;t find courses matching your search. Try another keyword or adjust your filters.
                  </p>
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md cursor-pointer"
                  >
                    Clear Filters
                  </button>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
                    {paginatedCourses.map((course) => {
                      const isSaved = savedCourseIds.includes(course.id);
                      const isEnrolled = enrolledCourseIds.includes(course.id);
                      return (
                        <article
                          key={course.id}
                          className="rounded-lg bg-surface-card border border-outline hover:border-highlight/60 transition-colors duration-150 overflow-hidden flex flex-col justify-between"
                        >
                          <div>
                            <div className="h-28 bg-surface-elevated border-b border-outline p-4 flex items-start justify-between">
                              <span
                                className={`font-label text-label-md ${
                                  course.tone === 'primary' ? 'text-highlight' : 'text-secondary'
                                }`}
                              >
                                {course.category}
                              </span>
                              <button
                                type="button"
                                aria-label={isSaved ? `Remove ${course.title} from saved` : `Save ${course.title}`}
                                aria-pressed={isSaved}
                                onClick={() => void handleToggleSave(course.id)}
                                className={`w-8 h-8 rounded-full bg-surface-card border border-outline flex items-center justify-center cursor-pointer transition-colors ${
                                  isSaved ? 'text-highlight border-highlight/50' : 'text-on-surface-muted hover:text-highlight'
                                }`}
                              >
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                  {isSaved ? 'favorite' : 'favorite_border'}
                                </span>
                              </button>
                            </div>
                            <div className="p-5 flex flex-col gap-2">
                              <h3 className="font-label text-label-lg text-on-surface-card">{course.title}</h3>
                              <p className="font-body text-body-sm text-on-surface-muted">{course.description}</p>
                              <div className="flex flex-wrap items-center gap-2 pt-1 font-label text-label-md text-on-surface-muted tabular-nums">
                                <span>{course.instructor}</span>
                                <span aria-hidden="true">·</span>
                                <span className={course.level === 'Advanced' ? 'text-highlight' : 'text-secondary'}>
                                  {course.level}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span>
                                  {course.durationHours} hrs · {course.lessonsCount} lessons
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="px-5 pb-5 pt-3 border-t border-outline-subtle mx-5 flex items-center justify-between gap-3">
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-headline text-title-md tabular-nums ${
                                  course.courseType === 'Free' ? 'text-secondary' : 'text-on-surface'
                                }`}
                              >
                                {course.priceLabel}
                              </span>
                              {isEnrolled && (
                                <span className="font-label text-label-md text-secondary">· Enrolled</span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => onOpenCourseDetails(course.id)}
                              className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              View Details
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>

                  {/* Pagination */}
                  <nav
                    aria-label="Course catalog pagination"
                    className="pt-4 border-t border-outline-subtle flex flex-wrap items-center justify-between gap-4"
                  >
                    <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      Page {safePage} of {totalPages} · {filteredCourses.length} published courses
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safePage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        className="px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface disabled:bg-surface-elevated disabled:text-on-surface-muted disabled:cursor-not-allowed font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        Previous
                      </button>
                      {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                        <button
                          key={pageNum}
                          type="button"
                          aria-current={pageNum === safePage ? 'page' : undefined}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-8 h-8 rounded-md font-label text-label-md cursor-pointer tabular-nums ${
                            pageNum === safePage
                              ? 'bg-primary text-on-primary'
                              : 'bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated'
                          }`}
                        >
                          {pageNum}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={safePage >= totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        className="px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated disabled:bg-surface-elevated disabled:text-on-surface-muted disabled:cursor-not-allowed font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        Next
                      </button>
                    </div>
                  </nav>
                </>
              )}
            </div>
          </section>

          {/* Recommended for You & Recently Added */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <div className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface-card">Recommended for You</h2>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Discover courses that match your interests and learning journey.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                {recommendedCourses.map((course) => (
                  <div
                    key={course.id}
                    className="p-4 rounded-md bg-surface-elevated border border-outline-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <h3 className="font-label text-label-md sm:text-label-lg text-on-surface truncate">
                        {course.title}
                      </h3>
                      <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                        {course.instructor} · {course.level} · {course.durationHours} hrs
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenCourseDetails(course.id)}
                      className="self-start sm:self-auto px-3 py-1.5 rounded-md bg-primary text-on-primary hover:bg-highlight hover:text-on-highlight font-label text-label-md shrink-0 whitespace-nowrap cursor-pointer"
                    >
                      View Course
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
              <div>
                <h2 className="font-headline text-headline-md text-on-surface-card">Recently Added</h2>
                <p className="font-body text-body-sm text-on-surface-muted">
                  Freshly published courses from EdvoSkill instructors.
                </p>
              </div>
              <div className="flex flex-col gap-3">
                {recentlyAddedCourses.map((course) => (
                  <div
                    key={course.id}
                    className="p-4 rounded-md bg-surface-elevated border border-outline-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <h3 className="font-label text-label-md sm:text-label-lg text-on-surface truncate">
                        {course.title}
                      </h3>
                      <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                        {course.recentLabel || course.publishedAt} · {course.level} · {course.durationHours} hrs
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenCourseDetails(course.id)}
                      className="self-start sm:self-auto px-3 py-1.5 rounded-md bg-surface-card border border-outline hover:border-primary text-on-surface font-label text-label-md shrink-0 whitespace-nowrap cursor-pointer"
                    >
                      View Details
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>
      </div>

      <AiCopilotModal open={aiModalOpen} onClose={() => setAiModalOpen(false)} />
      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
