import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ADMIN_NAV_ITEMS, canAccessAdminDashboard } from '../../data/adminDashboardData';
import {
  ANALYTICS_CATEGORIES,
  ANALYTICS_DATE_RANGE_LABELS,
  ANALYTICS_EXPORT_FORMATS,
  ANALYTICS_INSTITUTIONS,
  ANALYTICS_REPORT_TYPES,
  INITIAL_RECENT_EXPORTS,
  buildPlatformAnalyticsAggregateCsv,
  createGeneratedReportRecord,
  resolveFilteredAnalyticsSnapshot,
} from '../../data/platformAnalyticsData';
import {
  AdminNavId,
  AppRoute,
  PlatformAnalyticsDateRange,
  PlatformAnalyticsExportFormat,
  PlatformAnalyticsInstSortBy,
  PlatformAnalyticsReportRecord,
  PlatformAnalyticsReportType,
  PlatformAnalyticsRoleFilter,
  PlatformAnalyticsSnapshot,
  PlatformAnalyticsWorkspaceView,
  UserSession,
} from '../../types/edvoskill';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import { SupportModal } from '../dashboard/DashboardModals';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface PlatformAnalyticsPageProps {
  session: UserSession | null;
  authToken?: string | null;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

export const PlatformAnalyticsPage: React.FC<PlatformAnalyticsPageProps> = ({
  session,
  authToken,
  onNavigate,
  onSignOut,
}) => {
  const hasAdminAccess = canAccessAdminDashboard(session);

  const [viewState, setViewState] = useState<PlatformAnalyticsWorkspaceView>('default');
  const [dateRange, setDateRange] = useState<PlatformAnalyticsDateRange>('30d');
  const [institutionFilter, setInstitutionFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [roleFilter, setRoleFilter] = useState<PlatformAnalyticsRoleFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [comparePrevious, setComparePrevious] = useState(true);
  const [instSortBy, setInstSortBy] = useState<PlatformAnalyticsInstSortBy>('users');

  const [showUsersLine, setShowUsersLine] = useState(true);
  const [showEnrollmentsLine, setShowEnrollmentsLine] = useState(true);
  const [showCoursesLine, setShowCoursesLine] = useState(true);
  const [hoveredPointIdx, setHoveredPointIdx] = useState<number | null>(null);

  const [reportType, setReportType] = useState<PlatformAnalyticsReportType>(
    'Platform Overview Report'
  );
  const [exportFormat, setExportFormat] = useState<PlatformAnalyticsExportFormat>('CSV');
  const [recentExports, setRecentExports] =
    useState<PlatformAnalyticsReportRecord[]>(INITIAL_RECENT_EXPORTS);
  const [remoteSnapshot, setRemoteSnapshot] = useState<PlatformAnalyticsSnapshot | null>(null);
  const [generatingReport, setGeneratingReport] = useState(false);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; icon: string } | null>(null);

  const reportsSectionRef = useRef<HTMLElement | null>(null);

  const notify = (message: string, icon = 'check_circle') => {
    setToast({ message, icon });
  };

  useEffect(() => {
    if (!hasAdminAccess || !authToken) return;
    let cancelled = false;
    const params = new URLSearchParams({
      dateRange,
      institution: institutionFilter,
      category: categoryFilter,
      role: roleFilter,
      search: searchQuery,
      sortBy: instSortBy,
      partial: viewState === 'partial' ? 'true' : 'false',
    });
    fetch(`/api/admin/analytics?${params.toString()}`, {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { snapshot?: PlatformAnalyticsSnapshot } | null) => {
        if (!cancelled && data?.snapshot) {
          setRemoteSnapshot(data.snapshot);
          if (Array.isArray(data.snapshot.recentExports)) {
            setRecentExports(data.snapshot.recentExports);
          }
        }
      })
      .catch(() => {
        // Keep local computed snapshot on transient error
      });
    return () => {
      cancelled = true;
    };
  }, [
    hasAdminAccess,
    authToken,
    dateRange,
    institutionFilter,
    categoryFilter,
    roleFilter,
    searchQuery,
    instSortBy,
    viewState,
  ]);

  const localSnapshot = useMemo(
    () =>
      resolveFilteredAnalyticsSnapshot({
        dateRange,
        institutionFilter,
        categoryFilter,
        roleFilter,
        searchQuery,
        instSortBy,
        partialMode: viewState === 'partial',
        recentExports,
      }),
    [
      dateRange,
      institutionFilter,
      categoryFilter,
      roleFilter,
      searchQuery,
      instSortBy,
      viewState,
      recentExports,
    ]
  );

  const snapshot = remoteSnapshot
    ? {
        ...remoteSnapshot,
        operations:
          viewState === 'partial'
            ? localSnapshot.operations
            : remoteSnapshot.operations,
        recentExports,
      }
    : localSnapshot;

  if (!hasAdminAccess) {
    return (
      <div className="min-h-screen bg-background text-on-background flex items-center justify-center p-6">
        <section
          role="alert"
          aria-label="Administrator role required"
          className="max-w-lg w-full rounded-lg bg-surface-card border border-warning/40 p-8 flex flex-col items-center text-center gap-4"
        >
          <span className="w-14 h-14 rounded-full bg-warning/15 text-warning inline-flex items-center justify-center">
            <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
              monitoring
            </span>
          </span>
          <div className="space-y-2">
            <h1 className="font-headline text-headline-md text-on-surface">
              Analytics Access Restricted
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Platform-wide telemetry and institutional aggregate reports require an active
              Administrator account.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate(session ? '/dashboard' : '/login')}
            className="px-5 py-2.5 rounded-md bg-primary hover:bg-primary/90 text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap"
          >
            {session ? 'Return to Dashboard' : 'Sign In as Administrator'}
          </button>
        </section>
      </div>
    );
  }

  const adminName = session?.name || 'Marcus Vance';
  const adminInitials = getInitials(adminName);
  const shortAdminName = (() => {
    const parts = adminName.trim().split(/\s+/).filter(Boolean);
    if (parts.length <= 1) return adminName;
    return `${parts[0][0]}. ${parts[parts.length - 1]}`;
  })();

  const handleSidebarNav = (navId: AdminNavId) => {
    setMobileSidebarOpen(false);
    if (navId === 'platform-analytics') {
      setViewState('default');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (navId === 'user-management') {
      onNavigate('/admin-users');
      return;
    }
    if (navId === 'institution-management') {
      onNavigate('/admin-institutions');
      return;
    }
    if (navId === 'program-management') {
      onNavigate('/admin-programs');
      return;
    }
    if (navId === 'payment-management') {
      onNavigate('/admin-payments');
      return;
    }
    if (navId === 'support-management') {
      onNavigate('/admin-support');
      return;
    }
    if (navId === 'system-settings') {
      onNavigate('/admin-settings');
      return;
    }
    if (navId === 'audit-logs') {
      onNavigate('/admin-audit-logs');
      return;
    }
    onNavigate('/admin-dashboard');
  };

  const handleRefresh = async () => {
    if (authToken) {
      try {
        const params = new URLSearchParams({
          dateRange,
          institution: institutionFilter,
          category: categoryFilter,
          role: roleFilter,
          search: searchQuery,
          sortBy: instSortBy,
          partial: viewState === 'partial' ? 'true' : 'false',
        });
        const res = await fetch(`/api/admin/analytics?${params.toString()}`, {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { snapshot?: PlatformAnalyticsSnapshot };
          if (data.snapshot) setRemoteSnapshot(data.snapshot);
        }
      } catch {
        // Keep current snapshot on transient error
      }
    }
    notify('Platform analytics synchronized with latest aggregate records.');
  };

  const handleClearFilters = () => {
    setDateRange('30d');
    setInstitutionFilter('all');
    setCategoryFilter('all');
    setRoleFilter('all');
    setSearchQuery('');
    setInstSortBy('users');
    setViewState('default');
    notify('Analytics filters reset to default 30-day view.');
  };

  const triggerReportDownload = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const handleGenerateReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneratingReport(true);
    let record = createGeneratedReportRecord(reportType, exportFormat, adminName);
    let csvContent = buildPlatformAnalyticsAggregateCsv(reportType, snapshot);

    if (authToken) {
      try {
        const res = await fetch('/api/admin/analytics/export', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            reportType,
            format: exportFormat,
            dateRange,
            institutionFilter,
            categoryFilter,
            roleFilter,
          }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            report?: PlatformAnalyticsReportRecord;
            recentExports?: PlatformAnalyticsReportRecord[];
            content?: string;
          };
          if (data.report) record = data.report;
          if (Array.isArray(data.recentExports)) setRecentExports(data.recentExports);
          if (typeof data.content === 'string') csvContent = data.content;
        }
      } catch {
        // Fall back to local export generation
      }
    } else {
      setRecentExports((prev) => [record, ...prev.slice(0, 4)]);
    }

    const mime = exportFormat === 'CSV' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8';
    triggerReportDownload(csvContent, record.filename, mime);
    setGeneratingReport(false);
    notify(`${reportType} (${exportFormat}) generated and downloaded safely (no PII).`, 'download_done');
  };

  // Build dynamic SVG chart coordinates from growthSeries (6 points)
  const chartCoords = useMemo(() => {
    const pts = snapshot.growthSeries;
    const xPositions = [50, 190, 330, 470, 610, 750];
    const maxUsers = Math.max(...pts.map((p) => p.newUsers), 1);
    const maxEnroll = Math.max(...pts.map((p) => p.newEnrollments), 1);
    const maxCourses = Math.max(...pts.map((p) => p.coursePublications), 1);

    const mapY = (val: number, maxVal: number, minY: number, maxY: number) => {
      const ratio = val / maxVal;
      return Math.round(maxY - ratio * (maxY - minY));
    };

    const userPoints = pts.map((p, idx) => ({
      x: xPositions[idx] ?? 750,
      y: mapY(p.newUsers, maxUsers, 46, 152),
      data: p,
    }));
    const enrollPoints = pts.map((p, idx) => ({
      x: xPositions[idx] ?? 750,
      y: mapY(p.newEnrollments, maxEnroll, 36, 142),
    }));
    const coursePoints = pts.map((p, idx) => ({
      x: xPositions[idx] ?? 750,
      y: mapY(p.coursePublications, maxCourses, 118, 166),
    }));

    return {
      userPoints,
      enrollPoints,
      coursePoints,
      userPolyline: userPoints.map((p) => `${p.x},${p.y}`).join(' '),
      enrollPolyline: enrollPoints.map((p) => `${p.x},${p.y}`).join(' '),
      coursePolyline: coursePoints.map((p) => `${p.x},${p.y}`).join(' '),
    };
  }, [snapshot.growthSeries]);

  const activeHoverPoint =
    hoveredPointIdx !== null ? snapshot.growthSeries[hoveredPointIdx] || null : null;

  return (
    <div className="min-h-screen bg-background text-on-background flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Left Administration Portal Sidebar */}
      <aside
        aria-label="Administration portal sidebar"
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        } shrink-0 bg-surface border-r border-outline flex flex-col justify-between transition-all duration-200 ${
          mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          <div className="h-16 px-5 flex items-center justify-between border-b border-outline">
            <button
              type="button"
              onClick={() => onNavigate('/admin-dashboard')}
              className="flex items-center gap-2.5 text-left cursor-pointer"
              aria-label="EdvoSkill Admin Portal"
            >
              <AuthBrandLogo />
              {!sidebarCollapsed && (
                <span className="font-headline text-[18px] font-bold tracking-tight text-on-surface whitespace-nowrap">
                  EdvoSkill
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden p-1.5 rounded-md text-on-surface-muted hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <div className="px-3 py-4">
            {!sidebarCollapsed && (
              <p className="px-3 mb-2 font-label text-label-sm uppercase tracking-wider text-on-surface-muted">
                Administration Portal
              </p>
            )}
            <nav className="flex flex-col gap-1" aria-label="Admin Portal Sections">
              {ADMIN_NAV_ITEMS.map((item) => {
                const isActive = item.id === 'platform-analytics';
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSidebarNav(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    title={sidebarCollapsed ? item.label : undefined}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-lg transition-colors text-left cursor-pointer whitespace-nowrap ${
                      isActive
                        ? 'bg-primary/15 border border-primary/40 text-on-surface'
                        : 'text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated border border-transparent'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[20px] shrink-0 ${
                        isActive ? 'text-highlight' : ''
                      }`}
                      aria-hidden="true"
                    >
                      {item.icon}
                    </span>
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        <div className="p-3 border-t border-outline flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            className="hidden lg:flex items-center gap-2.5 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated font-label text-label-md transition-colors cursor-pointer whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              {sidebarCollapsed ? 'chevron_right' : 'chevron_left'}
            </span>
            {!sidebarCollapsed && <span>Collapse</span>}
          </button>
          {!sidebarCollapsed && (
            <div className="px-3 py-2 rounded-md bg-surface-card border border-outline-subtle">
              <p className="font-label text-label-sm text-secondary">Telemetry Aggregate</p>
              <p className="font-body text-body-sm text-on-surface-muted mt-0.5 tabular-nums">
                {snapshot.totalUsers.toLocaleString()} Users · {snapshot.totalInstitutions} Orgs
              </p>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header className="sticky top-0 z-30 h-16 bg-surface/95 backdrop-blur-md border-b border-outline px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-md bg-surface-card border border-outline text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                menu
              </span>
            </button>
            <div className="hidden sm:flex items-center gap-2 text-on-surface-muted font-body text-body-sm whitespace-nowrap">
              <span>Administration Portal</span>
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                chevron_right
              </span>
              <span className="text-on-surface font-medium">Platform Analytics</span>
            </div>
          </div>

          <div className="flex-1 max-w-md hidden md:block">
            <label htmlFor="header-analytics-search" className="sr-only">
              Global search analytics
            </label>
            <div className="relative">
              <span
                className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                id="header-analytics-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (viewState === 'empty') setViewState('default');
                }}
                placeholder="Search institutions, courses, or reports..."
                className="w-full pl-9 pr-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('/notifications')}
              aria-label="Notifications"
              className="relative p-2 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                notifications
              </span>
              <span
                className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-secondary"
                aria-hidden="true"
              />
            </button>
            <button
              type="button"
              onClick={() => setSupportModalOpen(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                help
              </span>
              <span>Help</span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-expanded={profileMenuOpen}
                className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-md bg-surface-card border border-outline hover:border-outline/80 cursor-pointer"
              >
                <span className="w-7 h-7 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md inline-flex items-center justify-center shrink-0">
                  {adminInitials}
                </span>
                <span className="hidden sm:flex flex-col text-left leading-tight">
                  <span className="font-label text-label-md text-on-surface whitespace-nowrap">
                    {shortAdminName}
                  </span>
                  <span className="font-body text-[11px] text-secondary whitespace-nowrap">
                    Administrator
                  </span>
                </span>
                <span
                  className="material-symbols-outlined text-[16px] text-on-surface-muted"
                  aria-hidden="true"
                >
                  expand_more
                </span>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-lg bg-surface-elevated border border-outline shadow-lg p-1.5 z-40">
                  <div className="px-3 py-2 border-b border-outline-subtle">
                    <p className="font-label text-label-lg text-on-surface">{adminName}</p>
                    <p className="font-body text-body-sm text-on-surface-muted truncate">
                      {session?.email || 'admin@edvoskill.edu'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onNavigate('/admin-dashboard');
                    }}
                    className="w-full text-left px-3 py-2 rounded-md font-body text-body-sm text-on-surface hover:bg-surface-card flex items-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      dashboard
                    </span>
                    <span>Admin Dashboard</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onNavigate('/settings');
                    }}
                    className="w-full text-left px-3 py-2 rounded-md font-body text-body-sm text-on-surface hover:bg-surface-card flex items-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      settings
                    </span>
                    <span>System Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full text-left px-3 py-2 rounded-md font-body text-body-sm text-error hover:bg-error/10 flex items-center gap-2 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      logout
                    </span>
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto flex flex-col gap-6">
          {/* Workspace State Switcher Bar */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                monitoring
              </span>
              <span className="font-label text-label-md text-on-surface-muted">
                Analytics Workspace View:
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Analytics workspace states">
              {(
                [
                  { id: 'default', label: 'Overview' },
                  { id: 'partial', label: 'Partial Data' },
                  { id: 'empty', label: 'No Data' },
                  { id: 'loading', label: 'Loading' },
                  { id: 'error', label: 'Error' },
                  { id: 'denied', label: 'Restricted' },
                ] as { id: PlatformAnalyticsWorkspaceView; label: string }[]
              ).map((item) => {
                const active = viewState === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setViewState(item.id)}
                    className={`px-2.5 py-1 rounded-DEFAULT font-label text-label-md cursor-pointer whitespace-nowrap transition-colors ${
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

          {/* Live Toast Banner */}
          {toast && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-md bg-surface-elevated border border-secondary/40 px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <span className="material-symbols-outlined text-[20px] text-secondary" aria-hidden="true">
                  {toast.icon}
                </span>
                <p className="font-body text-body-sm text-on-surface">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => setToast(null)}
                aria-label="Dismiss message"
                className="text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
          )}

          {/* Loading Skeleton */}
          {viewState === 'loading' && (
            <section aria-label="Loading analytics" className="flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="h-28 rounded-lg bg-surface-card border border-outline animate-pulse"
                  />
                ))}
              </div>
              <div className="h-80 rounded-lg bg-surface-card border border-outline animate-pulse" />
            </section>
          )}

          {/* Empty State */}
          {viewState === 'empty' && (
            <section
              aria-label="No analytics data available"
              className="rounded-lg bg-surface-card border border-outline p-10 flex flex-col items-center text-center gap-3"
            >
              <span className="w-12 h-12 rounded-full bg-surface-elevated text-on-surface-muted inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  query_stats
                </span>
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                No Analytics Data for Selected Filters
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                No aggregated records match the active reporting period or entity filters. Clear
                filters to restore the default view.
              </p>
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap"
              >
                Reset Filters
              </button>
            </section>
          )}

          {/* Error State */}
          {viewState === 'error' && (
            <section
              aria-label="Analytics error"
              className="rounded-lg bg-surface-card border border-error/40 p-8 flex flex-col items-center text-center gap-3"
            >
              <span className="w-12 h-12 rounded-full bg-error/15 text-error inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  cloud_off
                </span>
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Platform Analytics
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                An aggregation query timed out or failed. Retry to fetch the latest platform
                metrics.
              </p>
              <button
                type="button"
                onClick={() => {
                  setViewState('default');
                  handleRefresh();
                }}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap"
              >
                Retry Query
              </button>
            </section>
          )}

          {/* Restricted View Simulation */}
          {viewState === 'denied' && (
            <section
              aria-label="Restricted analytics access"
              className="rounded-lg bg-surface-card border border-warning/40 p-8 flex flex-col items-center text-center gap-3"
            >
              <span className="w-12 h-12 rounded-full bg-warning/15 text-warning inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  lock
                </span>
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Analytics Access Restricted
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                This simulated administrator scope is restricted to a single institution and cannot
                view platform-wide aggregate reports.
              </p>
              <button
                type="button"
                onClick={() => setViewState('default')}
                className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-lg cursor-pointer whitespace-nowrap"
              >
                Return to Overview
              </button>
            </section>
          )}

          {/* MAIN ANALYTICS WORKSPACE */}
          {(viewState === 'default' || viewState === 'partial') && (
            <div className="flex flex-col gap-6">
              {/* Analytics Page Header & Global Filter Bar */}
              <section className="flex flex-col gap-4">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="flex flex-col gap-1">
                    <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background">
                      Platform Analytics
                    </h1>
                    <p className="font-body text-body-md text-on-surface-muted max-w-2xl">
                      Monitor platform growth, learning engagement, institutional activity, course
                      performance, and operational trends across EdvoSkill.
                    </p>
                    <p className="font-body text-body-sm text-secondary tabular-nums mt-0.5">
                      Reporting Period: {snapshot.periodLabel} · Last refreshed:{' '}
                      {snapshot.refreshedLabel}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={handleRefresh}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        refresh
                      </span>
                      <span>Refresh Data</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        reportsSectionRef.current?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary hover:bg-primary/90 text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        download
                      </span>
                      <span>Export Report</span>
                    </button>
                  </div>
                </div>

                {/* Global Filters Bar */}
                <div className="rounded-lg bg-surface-card border border-outline p-4 flex flex-wrap items-center gap-3">
                  <select
                    aria-label="Date range"
                    value={dateRange}
                    onChange={(e) => {
                      const nextRange = e.target.value as PlatformAnalyticsDateRange;
                      setDateRange(nextRange);
                      notify(`Analytics updated for ${ANALYTICS_DATE_RANGE_LABELS[nextRange]}.`);
                    }}
                    className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                  >
                    <option value="30d">Last 30 Days</option>
                    <option value="today">Today</option>
                    <option value="7d">Last 7 Days</option>
                    <option value="90d">Last 90 Days</option>
                    <option value="12m">Last 12 Months</option>
                    <option value="custom">Custom Range</option>
                  </select>

                  <select
                    aria-label="Filter by institution"
                    value={institutionFilter}
                    onChange={(e) => setInstitutionFilter(e.target.value)}
                    className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                  >
                    <option value="all">All Institutions</option>
                    {ANALYTICS_INSTITUTIONS.map((inst) => (
                      <option key={inst} value={inst}>
                        {inst}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by course category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                  >
                    <option value="all">All Course Categories</option>
                    {ANALYTICS_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by user role"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value as PlatformAnalyticsRoleFilter)}
                    className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                  >
                    <option value="all">All User Roles</option>
                    <option value="Students">Students</option>
                    <option value="Instructors">Instructors</option>
                    <option value="Institution Admins">Institution Admins</option>
                  </select>

                  <label className="inline-flex items-center gap-2 px-3 py-2 rounded-DEFAULT bg-surface border border-outline font-body text-body-sm text-on-surface cursor-pointer whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={comparePrevious}
                      onChange={(e) => setComparePrevious(e.target.checked)}
                      className="rounded text-primary"
                    />
                    <span>Compare Previous Period</span>
                  </label>

                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="ml-auto px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    Clear Filters
                  </button>
                </div>
              </section>

              {/* Six Platform Overview KPI Cards */}
              <section
                aria-label="Platform overview KPI cards"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">Total Users</span>
                    <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                      group
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {snapshot.totalUsers.toLocaleString()}
                  </p>
                  {comparePrevious ? (
                    <p className="font-body text-body-sm text-success tabular-nums">
                      {snapshot.usersDeltaLabel}
                    </p>
                  ) : (
                    <p className="font-body text-body-sm text-on-surface-muted">Verified total</p>
                  )}
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Active Users
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                      bolt
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {snapshot.activeUsers.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-secondary tabular-nums">
                    30d active criterion
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Institutions
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                      apartment
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {snapshot.totalInstitutions}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {snapshot.activeInstitutions} active · {snapshot.pendingInstitutions} pending
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Courses
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                      menu_book
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {snapshot.totalCourses.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {snapshot.publishedCourses} published · {snapshot.draftCourses} draft
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Enrollments
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                      how_to_reg
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {snapshot.totalEnrollments.toLocaleString()}
                  </p>
                  {comparePrevious ? (
                    <p className="font-body text-body-sm text-success tabular-nums">
                      {snapshot.enrollmentsDeltaLabel}
                    </p>
                  ) : (
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Enrollment records
                    </p>
                  )}
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Completion Rate
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-success" aria-hidden="true">
                      verified
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {snapshot.completionRate}%
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Eligible completions
                  </p>
                </article>
              </section>

              {/* Platform Growth & Activity Line Chart */}
              <section
                aria-label="Platform growth and activity"
                className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Platform Growth &amp; Activity
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Toggle event series across the selected reporting window
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={showUsersLine}
                      onClick={() => setShowUsersLine((prev) => !prev)}
                      className={`px-2.5 py-1 rounded-full bg-primary/20 border border-primary text-highlight font-label text-label-sm cursor-pointer whitespace-nowrap transition-opacity ${
                        showUsersLine ? 'opacity-100' : 'opacity-40'
                      }`}
                    >
                      New Users
                    </button>
                    <button
                      type="button"
                      aria-pressed={showEnrollmentsLine}
                      onClick={() => setShowEnrollmentsLine((prev) => !prev)}
                      className={`px-2.5 py-1 rounded-full bg-secondary/15 border border-secondary text-secondary font-label text-label-sm cursor-pointer whitespace-nowrap transition-opacity ${
                        showEnrollmentsLine ? 'opacity-100' : 'opacity-40'
                      }`}
                    >
                      New Enrollments
                    </button>
                    <button
                      type="button"
                      aria-pressed={showCoursesLine}
                      onClick={() => setShowCoursesLine((prev) => !prev)}
                      className={`px-2.5 py-1 rounded-full bg-surface-elevated border border-outline text-on-surface font-label text-label-sm cursor-pointer whitespace-nowrap transition-opacity ${
                        showCoursesLine ? 'opacity-100' : 'opacity-40'
                      }`}
                    >
                      Course Publications
                    </button>
                  </div>
                </div>

                {/* Interactive SVG Line Chart */}
                <div className="rounded-md bg-surface border border-outline-subtle p-4 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 font-body text-body-sm text-on-surface-muted">
                    <span className="tabular-nums">
                      {activeHoverPoint
                        ? `${activeHoverPoint.weekLabel} · New Users: ${activeHoverPoint.newUsers.toLocaleString()} · Enrollments: ${activeHoverPoint.newEnrollments.toLocaleString()} · Course Pubs: ${activeHoverPoint.coursePublications}`
                        : 'Hover or focus a point to inspect period counts'}
                    </span>
                    <span className="tabular-nums">Interval: {snapshot.periodLabel}</span>
                  </div>
                  <svg
                    viewBox="0 0 800 200"
                    className="w-full h-48"
                    role="img"
                    aria-label="Platform growth and activity line chart"
                  >
                    <line x1="40" y1="30" x2="780" y2="30" stroke="#1E2942" strokeWidth="1" />
                    <line x1="40" y1="80" x2="780" y2="80" stroke="#1E2942" strokeWidth="1" />
                    <line x1="40" y1="130" x2="780" y2="130" stroke="#1E2942" strokeWidth="1" />
                    <line x1="40" y1="175" x2="780" y2="175" stroke="#293653" strokeWidth="1" />

                    {showUsersLine && (
                      <polyline
                        fill="none"
                        stroke="#7047FF"
                        strokeWidth="3"
                        points={chartCoords.userPolyline}
                      />
                    )}
                    {showEnrollmentsLine && (
                      <polyline
                        fill="none"
                        stroke="#19C6D2"
                        strokeWidth="3"
                        points={chartCoords.enrollPolyline}
                      />
                    )}
                    {showCoursesLine && (
                      <polyline
                        fill="none"
                        stroke="#A78BFA"
                        strokeWidth="2"
                        strokeDasharray="5,4"
                        points={chartCoords.coursePolyline}
                      />
                    )}

                    {chartCoords.userPoints.map((pt, idx) => (
                      <g key={pt.data.weekLabel}>
                        {showUsersLine && (
                          <circle
                            cx={pt.x}
                            cy={pt.y}
                            r={hoveredPointIdx === idx ? 6 : 4}
                            fill="#7047FF"
                            stroke="#F1F4FF"
                            strokeWidth="1.5"
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredPointIdx(idx)}
                            onMouseLeave={() => setHoveredPointIdx(null)}
                            onClick={() => setHoveredPointIdx(idx)}
                          />
                        )}
                        {showEnrollmentsLine && (
                          <circle
                            cx={chartCoords.enrollPoints[idx].x}
                            cy={chartCoords.enrollPoints[idx].y}
                            r={hoveredPointIdx === idx ? 6 : 4}
                            fill="#19C6D2"
                            stroke="#F1F4FF"
                            strokeWidth="1.5"
                            className="cursor-pointer"
                            onMouseEnter={() => setHoveredPointIdx(idx)}
                            onMouseLeave={() => setHoveredPointIdx(null)}
                            onClick={() => setHoveredPointIdx(idx)}
                          />
                        )}
                        <text x={pt.x} y="194" fill="#A6B1CA" fontSize="11" textAnchor="middle">
                          {pt.data.weekLabel}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>

                {/* Compact Growth Summary */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="rounded-md bg-surface border border-outline-subtle p-3">
                    <span className="font-label text-label-sm text-on-surface-muted">
                      User Registrations
                    </span>
                    <p className="font-headline text-headline-sm text-on-surface tabular-nums mt-0.5">
                      {snapshot.growthSummary.registrations}
                    </p>
                  </div>
                  <div className="rounded-md bg-surface border border-outline-subtle p-3">
                    <span className="font-label text-label-sm text-on-surface-muted">
                      Institution Onboarding
                    </span>
                    <p className="font-headline text-headline-sm text-on-surface tabular-nums mt-0.5">
                      {snapshot.growthSummary.onboarding}
                    </p>
                  </div>
                  <div className="rounded-md bg-surface border border-outline-subtle p-3">
                    <span className="font-label text-label-sm text-on-surface-muted">
                      Course Publications
                    </span>
                    <p className="font-headline text-headline-sm text-on-surface tabular-nums mt-0.5">
                      {snapshot.growthSummary.publications}
                    </p>
                  </div>
                  <div className="rounded-md bg-surface border border-outline-subtle p-3">
                    <span className="font-label text-label-sm text-on-surface-muted">
                      New Enrollments
                    </span>
                    <p className="font-headline text-headline-sm text-secondary tabular-nums mt-0.5">
                      {snapshot.growthSummary.enrollments}
                    </p>
                  </div>
                </div>
              </section>

              {/* User Engagement & Participation */}
              <section
                aria-label="User engagement and participation"
                className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch"
              >
                {/* User Distribution by Role (Donut) */}
                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4 h-full">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      User Distribution by Role
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Approved platform roles across {snapshot.totalUsers.toLocaleString()} accounts
                    </p>
                  </div>
                  <div className="flex items-center gap-5">
                    <svg
                      viewBox="0 0 120 120"
                      className="w-28 h-28 shrink-0"
                      role="img"
                      aria-label="User role distribution donut chart"
                    >
                      <circle cx="60" cy="60" r="44" fill="none" stroke="#1E2942" strokeWidth="14" />
                      <circle
                        cx="60"
                        cy="60"
                        r="44"
                        fill="none"
                        stroke="#7047FF"
                        strokeWidth="14"
                        strokeDasharray="232 276"
                        transform="rotate(-90 60 60)"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="44"
                        fill="none"
                        stroke="#19C6D2"
                        strokeWidth="14"
                        strokeDasharray="32 276"
                        strokeDashoffset="-232"
                        transform="rotate(-90 60 60)"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="44"
                        fill="none"
                        stroke="#A78BFA"
                        strokeWidth="14"
                        strokeDasharray="12 276"
                        strokeDashoffset="-264"
                        transform="rotate(-90 60 60)"
                      />
                    </svg>
                    <div className="flex flex-col gap-2 font-body text-body-sm w-full">
                      {snapshot.roleDistribution.map((roleItem) => (
                        <div key={roleItem.label} className="flex justify-between gap-2">
                          <span className="text-on-surface">{roleItem.label}</span>
                          <span
                            className={`tabular-nums ${
                              roleItem.tone === 'secondary'
                                ? 'text-secondary'
                                : roleItem.tone === 'highlight'
                                  ? 'text-highlight'
                                  : 'text-on-surface-muted'
                            }`}
                          >
                            {roleItem.pct}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </article>

                {/* Active User Windows (DAU/WAU/MAU) */}
                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4 h-full">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      User Activity Windows
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Distinct non-additive active user windows
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div className="rounded-md bg-surface border border-outline-subtle p-3">
                      <span className="font-label text-label-sm text-on-surface-muted">DAU</span>
                      <p className="font-headline text-headline-sm text-on-surface tabular-nums mt-1">
                        {snapshot.activityWindows.dau.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-md bg-surface border border-outline-subtle p-3">
                      <span className="font-label text-label-sm text-on-surface-muted">WAU</span>
                      <p className="font-headline text-headline-sm text-secondary tabular-nums mt-1">
                        {snapshot.activityWindows.wau.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-md bg-surface border border-outline-subtle p-3">
                      <span className="font-label text-label-sm text-on-surface-muted">MAU</span>
                      <p className="font-headline text-headline-sm text-highlight tabular-nums mt-1">
                        {snapshot.activityWindows.mau.toLocaleString()}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5 font-body text-body-sm">
                    <div className="flex justify-between">
                      <span className="text-on-surface-muted">Verified Accounts</span>
                      <span className="text-success tabular-nums">
                        {snapshot.activityWindows.verifiedPct}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-on-surface-muted">Pending Verification</span>
                      <span className="text-warning tabular-nums">
                        {snapshot.activityWindows.pendingPct}%
                      </span>
                    </div>
                  </div>
                </article>

                {/* Engagement Tiers */}
                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4 h-full">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Engagement Tiers
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Based on documented 30-day session frequency
                    </p>
                  </div>
                  <div className="flex flex-col gap-3">
                    {snapshot.engagementTiers.map((tier) => (
                      <div key={tier.label} className="flex flex-col gap-1">
                        <div className="flex justify-between font-body text-body-sm gap-2">
                          <span className="text-on-surface">{tier.label}</span>
                          <span
                            className={`tabular-nums ${
                              tier.tone === 'secondary' ? 'text-secondary' : 'text-highlight'
                            }`}
                          >
                            {tier.pct}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-surface overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              tier.tone === 'secondary'
                                ? 'bg-secondary'
                                : tier.tone === 'primary'
                                  ? 'bg-primary'
                                  : 'bg-highlight'
                            }`}
                            style={{ width: `${tier.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              </section>

              {/* Institutional Performance Section */}
              <section
                aria-label="Institutional performance"
                className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col"
              >
                <div className="p-5 border-b border-outline flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Institutional Performance
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Platform-wide institution participation, enrollment volume, and completion
                      rates
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      aria-label="Compare institutions by metric"
                      value={instSortBy}
                      onChange={(e) => setInstSortBy(e.target.value as PlatformAnalyticsInstSortBy)}
                      className="px-3 py-1.5 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                    >
                      <option value="users">Sort: Associated Users</option>
                      <option value="courses">Sort: Course Count</option>
                      <option value="enrollments">Sort: Enrollment Records</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => onNavigate('/admin-institutions')}
                      className="px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface hover:border-primary/60 font-label text-label-md whitespace-nowrap cursor-pointer"
                    >
                      Manage Institutions
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-outline bg-surface/40">
                        <th
                          scope="col"
                          className="py-3 px-4 min-w-[220px] font-label text-label-md text-on-surface-muted"
                        >
                          Institution
                        </th>
                        <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                          Type
                        </th>
                        <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                          Users
                        </th>
                        <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                          Programs
                        </th>
                        <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                          Courses
                        </th>
                        <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                          Enrollments
                        </th>
                        <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                          Completion
                        </th>
                        <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                          Status
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-subtle">
                      {snapshot.institutions.map((inst) => (
                        <tr key={inst.name} className="hover:bg-surface/60 transition-colors">
                          <td className="py-3 px-4 font-label text-label-md text-on-surface">
                            {inst.name}
                          </td>
                          <td className="py-3 px-4 font-body text-body-sm text-on-surface-muted">
                            {inst.type}
                          </td>
                          <td className="py-3 px-4 font-body text-body-sm text-on-surface tabular-nums">
                            {inst.usersCount.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 font-body text-body-sm text-on-surface tabular-nums">
                            {inst.programsCount}
                          </td>
                          <td className="py-3 px-4 font-body text-body-sm text-on-surface tabular-nums">
                            {inst.coursesCount}
                          </td>
                          <td className="py-3 px-4 font-body text-body-sm text-on-surface tabular-nums">
                            {inst.enrollmentsCount.toLocaleString()}
                          </td>
                          <td className="py-3 px-4 font-body text-body-sm text-success tabular-nums">
                            {inst.completionRate}%
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2.5 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm whitespace-nowrap">
                              {inst.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* Course Performance & Learning Activity */}
              <section
                aria-label="Course performance and enrollment analysis"
                className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col h-full">
                  <div className="p-5 border-b border-outline flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Course Performance &amp; Outcomes
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Top active published courses by enrollment volume
                      </p>
                    </div>
                    <span className="font-label text-label-sm px-2.5 py-1 rounded-full bg-surface-elevated text-highlight tabular-nums whitespace-nowrap">
                      {snapshot.publishedCourses} Published
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-outline bg-surface/40">
                          <th
                            scope="col"
                            className="py-2.5 px-4 min-w-[200px] font-label text-label-md text-on-surface-muted"
                          >
                            Course
                          </th>
                          <th
                            scope="col"
                            className="py-2.5 px-4 font-label text-label-md text-on-surface-muted"
                          >
                            Enrollments
                          </th>
                          <th
                            scope="col"
                            className="py-2.5 px-4 font-label text-label-md text-on-surface-muted"
                          >
                            Completion
                          </th>
                          <th
                            scope="col"
                            className="py-2.5 px-4 font-label text-label-md text-on-surface-muted"
                          >
                            Avg Score
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-subtle font-body text-body-sm">
                        {snapshot.courses.slice(0, 4).map((course) => (
                          <tr key={course.title} className="hover:bg-surface/40">
                            <td className="py-3 px-4">
                              <p className="font-label text-label-md text-on-surface">
                                {course.title}
                              </p>
                              <p className="text-on-surface-muted">
                                {course.institution} · {course.instructor}
                              </p>
                            </td>
                            <td className="py-3 px-4 text-on-surface tabular-nums">
                              {course.enrollmentsCount.toLocaleString()}
                            </td>
                            <td className="py-3 px-4 text-success tabular-nums">
                              {course.completionRate}%
                            </td>
                            <td className="py-3 px-4 text-secondary tabular-nums">
                              {course.avgScore}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4 h-full">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Learning Activity &amp; Assessments
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Aggregated completion and assessment metrics (distinct from unique learners)
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-md bg-surface border border-outline-subtle p-3.5">
                      <span className="font-label text-label-sm text-on-surface-muted">
                        Lessons Completed
                      </span>
                      <p className="font-headline text-headline-sm text-on-surface tabular-nums mt-1">
                        {snapshot.learningActivity.lessonsCompleted.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-md bg-surface border border-outline-subtle p-3.5">
                      <span className="font-label text-label-sm text-on-surface-muted">
                        Assessment Attempts
                      </span>
                      <p className="font-headline text-headline-sm text-secondary tabular-nums mt-1">
                        {snapshot.learningActivity.assessmentAttempts.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-md bg-surface border border-outline-subtle p-3.5">
                      <span className="font-label text-label-sm text-on-surface-muted">
                        Evaluated Submissions
                      </span>
                      <p className="font-headline text-headline-sm text-on-surface tabular-nums mt-1">
                        {snapshot.learningActivity.evaluatedSubmissions.toLocaleString()}
                      </p>
                    </div>
                    <div className="rounded-md bg-surface border border-outline-subtle p-3.5">
                      <span className="font-label text-label-sm text-on-surface-muted">
                        Avg Released Score
                      </span>
                      <p className="font-headline text-headline-sm text-success tabular-nums mt-1">
                        {snapshot.learningActivity.avgReleasedScore}%
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1 font-label text-label-sm">
                    <span className="px-2.5 py-1 rounded-full bg-success/15 text-success tabular-nums whitespace-nowrap">
                      Active Enrollments:{' '}
                      {snapshot.learningActivity.activeEnrollments.toLocaleString()}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-primary/20 text-highlight tabular-nums whitespace-nowrap">
                      Completed: {snapshot.learningActivity.completedEnrollments.toLocaleString()}
                    </span>
                    <span className="px-2.5 py-1 rounded-full bg-warning/15 text-warning tabular-nums whitespace-nowrap">
                      Pending: {snapshot.learningActivity.pendingEnrollments.toLocaleString()}
                    </span>
                  </div>
                </article>
              </section>

              {/* Platform Operations & Report Export Workspace */}
              <section
                id="pa-reports-section"
                ref={reportsSectionRef}
                aria-label="Operational indicators and report generation"
                className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4 h-full">
                  <div className="flex flex-col items-start gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${
                        snapshot.operations.status === 'Unavailable'
                          ? 'bg-warning/15 text-warning'
                          : 'bg-success/15 text-success'
                      }`}
                    >
                      {snapshot.operations.status}
                    </span>
                    <div>
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Platform Operations
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        High-level telemetry indicators
                      </p>
                    </div>
                  </div>

                  {snapshot.operations.status === 'Unavailable' ? (
                    <div className="rounded-md bg-surface border border-outline-subtle p-4 text-center font-body text-body-sm text-on-surface-muted">
                      Operational telemetry integration is temporarily unavailable for this window.
                    </div>
                  ) : (
                    <div className="flex flex-col gap-2.5 font-body text-body-sm">
                      <div className="flex justify-between py-1.5 border-b border-outline-subtle">
                        <span className="text-on-surface-muted">API Request Volume (24h)</span>
                        <span className="text-on-surface tabular-nums">
                          {snapshot.operations.apiVolume24h}
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-outline-subtle">
                        <span className="text-on-surface-muted">Avg API Response Time</span>
                        <span className="text-secondary tabular-nums">
                          {snapshot.operations.avgResponseMs}
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-outline-subtle">
                        <span className="text-on-surface-muted">Background Job Success</span>
                        <span className="text-success tabular-nums">
                          {snapshot.operations.jobSuccessRate}
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <span className="text-on-surface-muted">Storage Utilization</span>
                        <span className="text-on-surface tabular-nums">
                          {snapshot.operations.storageUsed}
                        </span>
                      </div>
                    </div>
                  )}
                </article>

                <article className="lg:col-span-2 rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4 h-full">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Reporting &amp; Export Workspace
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Generate permission-scoped aggregate reports without exposing personal student
                      records
                    </p>
                  </div>

                  <form
                    onSubmit={handleGenerateReport}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-3"
                  >
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="rep-type" className="font-label text-label-md text-on-surface">
                        Report Type
                      </label>
                      <select
                        id="rep-type"
                        value={reportType}
                        onChange={(e) => setReportType(e.target.value as PlatformAnalyticsReportType)}
                        className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                      >
                        {ANALYTICS_REPORT_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="rep-format" className="font-label text-label-md text-on-surface">
                        Output Format
                      </label>
                      <select
                        id="rep-format"
                        value={exportFormat}
                        onChange={(e) =>
                          setExportFormat(e.target.value as PlatformAnalyticsExportFormat)
                        }
                        className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                      >
                        {ANALYTICS_EXPORT_FORMATS.map((fmt) => (
                          <option key={fmt} value={fmt}>
                            {fmt}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex items-end">
                      <button
                        type="submit"
                        disabled={generatingReport}
                        className="w-full px-4 py-2 rounded-DEFAULT bg-primary hover:bg-primary/90 disabled:opacity-60 text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap"
                      >
                        {generatingReport ? 'Generating...' : 'Generate Report'}
                      </button>
                    </div>
                  </form>

                  <div className="flex flex-col gap-2">
                    {recentExports.slice(0, 2).map((exp) => (
                      <div
                        key={exp.id}
                        className="rounded-md bg-surface border border-outline-subtle p-3 flex flex-wrap items-center justify-between gap-2 font-body text-body-sm"
                      >
                        <span className="text-on-surface-muted">
                          Recent Export: <strong className="text-on-surface">{exp.filename}</strong>
                        </span>
                        <span className="text-secondary tabular-nums">
                          Generated {exp.generatedAt}
                        </span>
                      </div>
                    ))}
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
