import React, { useEffect, useMemo, useState } from 'react';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import { SupportModal } from '../dashboard/DashboardModals';
import {
  ADMIN_DATE_RANGE_LABELS,
  ADMIN_NAV_ITEMS,
  INITIAL_ADMIN_DASHBOARD_PAYLOAD,
  approveInstitutionRow,
  buildAdminOverviewCsv,
  canAccessAdminDashboard,
  cloneAdminDashboardPayload,
  filterAdminDashboardItems,
} from '../../data/adminDashboardData';
import { getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  AdminDashboardPayload,
  AdminDashboardViewState,
  AdminDateRange,
  AdminGrowthInterval,
  AdminGrowthMetric,
  AdminInstitutionRow,
  AdminNavId,
  AppRoute,
  UserSession,
} from '../../types/edvoskill';

interface AdminDashboardPageProps {
  session: UserSession | null;
  authToken: string | null;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

const DASHBOARD_VIEW_STATES: { id: AdminDashboardViewState; label: string }[] = [
  { id: 'default', label: 'Default' },
  { id: 'loading', label: 'Loading' },
  { id: 'empty', label: 'Empty Data' },
  { id: 'error', label: 'Network Error' },
  { id: 'denied', label: 'Permission Denied' },
];

const GROWTH_METRICS: AdminGrowthMetric[] = [
  'New User Registrations',
  'New Course Enrollments',
  'Published Courses',
];

const GROWTH_INTERVALS: AdminGrowthInterval[] = ['Daily', 'Weekly', 'Monthly'];

function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.\s+/i, '');
  const parts = cleaned.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function formatUsd(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({
  session,
  authToken,
  onNavigate,
  onSignOut,
}) => {
  const hasAccess = canAccessAdminDashboard(session);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeNav, setActiveNav] = useState<AdminNavId>('admin-dashboard');
  const [viewState, setViewState] = useState<AdminDashboardViewState>('default');

  const [payload, setPayload] = useState<AdminDashboardPayload>(() =>
    cloneAdminDashboardPayload(INITIAL_ADMIN_DASHBOARD_PAYLOAD)
  );
  const [dateRange, setDateRange] = useState<AdminDateRange>('30d');
  const [searchQuery, setSearchQuery] = useState('');
  const [growthMetric, setGrowthMetric] = useState<AdminGrowthMetric>('New User Registrations');
  const [growthInterval, setGrowthInterval] = useState<AdminGrowthInterval>('Weekly');
  const [activePointIndex, setActivePointIndex] = useState<number>(6);

  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [inspectingInstitution, setInspectingInstitution] = useState<AdminInstitutionRow | null>(
    null
  );
  const [activeOpsPanel, setActiveOpsPanel] = useState<AdminNavId | null>(null);
  const [isApprovingInst, setIsApprovingInst] = useState(false);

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
    fetch('/api/admin/dashboard', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { dashboard?: AdminDashboardPayload } | null) => {
        if (!cancelled && data?.dashboard) {
          setPayload(data.dashboard);
        }
      })
      .catch(() => {
        // Keep seeded payload if request fails transiently
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, hasAccess]);

  const filtered = useMemo(
    () => filterAdminDashboardItems(payload, searchQuery),
    [payload, searchQuery]
  );

  const kpi = payload.kpisByRange[dateRange];
  const seriesPoints = payload.growthSeries[growthMetric][growthInterval];

  // Strict RBAC Gate
  if (!hasAccess) {
    const isLoggedInOtherRole = Boolean(session);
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
              admin_panel_settings
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="font-headline text-headline-md text-on-surface">
              Administrative Access Required
            </h1>
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              {isLoggedInOtherRole
                ? `You are currently signed in as ${session?.name} (${session?.role}). Switch to an Institution Administrator account to access platform governance.`
                : 'Sign in with an Institution Administrator account to monitor platform operations, institutions, and audit logs.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            {isLoggedInOtherRole ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onSignOut();
                    onNavigate('/login');
                  }}
                  className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Switch to Admin Login
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onNavigate(session?.role === 'instructor' ? '/instructor-dashboard' : '/dashboard')
                  }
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
                  Administrator Sign In
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('/signup')}
                  className="px-5 py-2.5 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Create Institution Account
                </button>
              </>
            )}
          </div>
        </div>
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

  const handleSelectSection = (navId: AdminNavId) => {
    setMobileSidebarOpen(false);
    setActiveNav(navId);
    if (navId === 'admin-dashboard') {
      setActiveOpsPanel(null);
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
    if (navId === 'platform-analytics') {
      onNavigate('/admin-analytics');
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
    setViewState('default');
    setActiveOpsPanel(navId);
    const label = ADMIN_NAV_ITEMS.find((i) => i.id === navId)?.label || 'Operations';
    notify(`Opened ${label} workspace view.`, 'tune');
  };

  const handleRefresh = async () => {
    if (authToken) {
      try {
        const res = await fetch('/api/admin/dashboard', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { dashboard?: AdminDashboardPayload };
          if (data.dashboard) setPayload(data.dashboard);
        }
      } catch {
        // Retain local dataset
      }
    }
    notify('Platform overview refreshed.');
  };

  const handleExportOverview = () => {
    const csv = buildAdminOverviewCsv(payload, dateRange);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `edvoskill-admin-overview-${dateRange}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    notify('Administrative overview CSV exported.', 'download_done');
  };

  const handleApproveInstitution = async (inst: AdminInstitutionRow) => {
    if (inst.status === 'Active') return;
    setIsApprovingInst(true);
    let synced = false;

    if (authToken) {
      try {
        const res = await fetch(`/api/admin/institutions/${encodeURIComponent(inst.id)}/approve`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { dashboard?: AdminDashboardPayload };
          if (data.dashboard) {
            setPayload(data.dashboard);
            synced = true;
          }
        }
      } catch {
        // Fallback below
      }
    }

    if (!synced) {
      setPayload((prev) => approveInstitutionRow(prev, inst.id, adminName));
    }

    setIsApprovingInst(false);
    setInspectingInstitution(null);
    notify(`Approved institution "${inst.name}".`, 'verified');
  };

  // Compute SVG polyline coordinates for Growth Chart
  const maxGrowthVal = Math.max(1, ...seriesPoints.map((p) => p.value));
  const minGrowthVal = Math.min(...seriesPoints.map((p) => p.value));
  const growthSpan = Math.max(1, maxGrowthVal - minGrowthVal);
  const xCoords = [40, 130, 220, 310, 400, 490, 570];
  const mapGrowthY = (val: number) => Math.round(114 - ((val - minGrowthVal) / growthSpan) * 84);
  const polylinePoints = seriesPoints
    .map((pt, idx) => `${xCoords[idx] ?? 570},${mapGrowthY(pt.value)}`)
    .join(' ');
  const activePoint = seriesPoints[activePointIndex] || seriesPoints[seriesPoints.length - 1];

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

      {/* Left Administration Portal Navigation Sidebar */}
      <aside
        aria-label="Administration portal navigation"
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
                  <span className="font-label text-label-md text-secondary mt-0.5 whitespace-nowrap">
                    Administration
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

          <nav aria-label="Administration main menu" className="flex flex-col gap-1">
            {ADMIN_NAV_ITEMS.map((item) => {
              const active = activeNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleSelectSection(item.id)}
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
              title="Help & Documentation"
              onClick={() => {
                setMobileSidebarOpen(false);
                setSupportModalOpen(true);
              }}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card font-label text-label-md text-left cursor-pointer ${
                sidebarCollapsed ? 'justify-center' : ''
              }`}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                menu_book
              </span>
              {!sidebarCollapsed && <span className="whitespace-nowrap">Help &amp; Documentation</span>}
            </button>
            <button
              type="button"
              title="Administrator Profile"
              onClick={() => {
                setMobileSidebarOpen(false);
                onNavigate('/settings');
              }}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card font-label text-label-md text-left cursor-pointer ${
                sidebarCollapsed ? 'justify-center' : ''
              }`}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                person
              </span>
              {!sidebarCollapsed && <span className="whitespace-nowrap">Administrator Profile</span>}
            </button>
          </div>
        </div>

        <div className="p-4 border-t border-outline-subtle flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <span className="w-9 h-9 rounded-full bg-primary/20 border border-primary/50 text-highlight font-label text-label-md inline-flex items-center justify-center shrink-0">
              {adminInitials}
            </span>
            {!sidebarCollapsed && (
              <div className="overflow-hidden">
                <p className="font-label text-label-lg text-on-surface truncate">{adminName}</p>
                <p className="font-body text-body-sm text-on-surface-muted truncate">Platform Admin</p>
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
                <span>Administration Portal</span>
                <span aria-hidden="true">/</span>
                <span className="text-highlight">Dashboard</span>
              </nav>
              <p className="font-headline text-headline-sm text-on-background">Admin Dashboard</p>
            </div>
          </div>

          <div className="relative basis-full md:basis-auto md:flex-1 max-w-none md:max-w-md order-3 md:order-2">
            <label htmlFor="ad-header-search" className="sr-only">
              Global search
            </label>
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id="ad-header-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search users, institutions, or audit events..."
              className="w-full pl-10 pr-4 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
            />
          </div>

          <div className="flex items-center gap-2.5 order-2 md:order-3 relative">
            <button
              type="button"
              aria-label="System notifications"
              onClick={() => onNavigate('/notifications')}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                notifications
              </span>
              {payload.alerts.length > 0 && (
                <span
                  className="absolute top-2 right-2 w-2 h-2 rounded-full bg-warning ring-2 ring-surface-card"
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
              aria-expanded={profileMenuOpen}
              aria-label="Administrator profile menu"
              onClick={() => setProfileMenuOpen((open) => !open)}
              className="inline-flex items-center gap-2 p-1 sm:pr-2.5 rounded-full bg-surface-card border border-outline hover:bg-surface-elevated cursor-pointer whitespace-nowrap shrink-0"
            >
              <span className="w-8 h-8 rounded-full bg-primary/20 text-highlight font-label text-label-sm inline-flex items-center justify-center">
                {adminInitials}
              </span>
              <span className="hidden sm:inline font-label text-label-md text-on-surface">
                {shortAdminName}
              </span>
              <span
                className="material-symbols-outlined text-[16px] text-on-surface-muted hidden sm:inline"
                aria-hidden="true"
              >
                expand_more
              </span>
            </button>

            {profileMenuOpen && (
              <div className="absolute right-0 top-12 z-40 w-56 rounded-md bg-surface-elevated border border-outline p-1.5 flex flex-col gap-0.5 shadow-xl">
                <div className="px-3 py-2 border-b border-outline-subtle">
                  <p className="font-label text-label-md text-on-surface">{adminName}</p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Platform Administrator
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onNavigate('/settings');
                  }}
                  className="text-left px-3 py-2 rounded-md text-on-surface hover:bg-surface-card font-label text-label-md cursor-pointer"
                >
                  Administrator Profile
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onNavigate('/settings');
                  }}
                  className="text-left px-3 py-2 rounded-md text-on-surface hover:bg-surface-card font-label text-label-md cursor-pointer"
                >
                  Account &amp; Security
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    setSupportModalOpen(true);
                  }}
                  className="text-left px-3 py-2 rounded-md text-on-surface hover:bg-surface-card font-label text-label-md cursor-pointer"
                >
                  Help &amp; Documentation
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onSignOut();
                    onNavigate('/login');
                  }}
                  className="text-left px-3 py-2 rounded-md text-error hover:bg-surface-card font-label text-label-md cursor-pointer"
                >
                  Sign Out
                </button>
              </div>
            )}
          </div>
        </header>

        {/* Main Workspace */}
        <main
          id="admin-dashboard"
          className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-7 max-w-[1440px] w-full mx-auto"
        >
          <div aria-live="polite" className="sr-only">
            {announcerMsg}
          </div>

          {/* Workspace State Bar */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-muted">Dashboard State:</span>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Preview admin dashboard states"
            >
              {DASHBOARD_VIEW_STATES.map((item) => {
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
              aria-label="Loading admin dashboard"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[0, 1, 2, 3, 4, 5].map((k) => (
                  <div key={k} className="h-28 rounded-lg bg-surface-card border border-outline" />
                ))}
              </div>
              <div className="h-72 rounded-lg bg-surface-card border border-outline" />
            </section>
          )}

          {/* EMPTY STATE */}
          {viewState === 'empty' && (
            <section className="rounded-lg bg-surface-card border border-outline p-10 text-center flex flex-col items-center gap-3">
              <span
                className="material-symbols-outlined text-[40px] text-on-surface-muted"
                aria-hidden="true"
              >
                analytics
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Insufficient Data for Period
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                No platform activity records exist for the selected date range. Adjust your filter
                to view operations.
              </p>
              <button
                type="button"
                onClick={() => {
                  setDateRange('30d');
                  setSearchQuery('');
                  setViewState('default');
                }}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Reset Date Range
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
                Unable to Load Operations
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                Platform telemetry could not be retrieved from the backend. Retry to reconnect.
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

          {/* PERMISSION DENIED STATE */}
          {viewState === 'denied' && (
            <section className="rounded-lg bg-surface-card border border-warning/60 p-10 text-center flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-[40px] text-warning" aria-hidden="true">
                lock
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Administrative Access Restricted
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                Your administrator role does not have permission to view platform-wide financial or
                operational metrics.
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
          {/* DEFAULT ADMIN DASHBOARD                                   */}
          {/* ========================================================= */}
          {viewState === 'default' && (
            <div className="flex flex-col gap-7">
              {/* Dashboard Header */}
              <section className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background text-balance">
                    Admin Dashboard
                  </h1>
                  <p className="font-body text-body-md text-on-surface-muted text-pretty">
                    Monitor platform operations, manage users and institutions, and oversee the
                    EdvoSkill learning ecosystem.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                    {payload.updatedLabel}
                  </span>
                  <label htmlFor="ad-date-range" className="sr-only">
                    Date range
                  </label>
                  <select
                    id="ad-date-range"
                    value={dateRange}
                    onChange={(e) => {
                      const next = e.target.value as AdminDateRange;
                      setDateRange(next);
                      notify(`Dashboard metrics updated for ${ADMIN_DATE_RANGE_LABELS[next]}.`);
                    }}
                    className="px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                  >
                    {(Object.keys(ADMIN_DATE_RANGE_LABELS) as AdminDateRange[]).map((rangeKey) => (
                      <option key={rangeKey} value={rangeKey}>
                        {ADMIN_DATE_RANGE_LABELS[rangeKey]}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    aria-label="Refresh dashboard"
                    onClick={handleRefresh}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      refresh
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleExportOverview}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    <span>Export Overview</span>
                  </button>
                </div>
              </section>

              {/* Contextual Operations Panel when an operational nav/quick action is opened */}
              {activeOpsPanel && (
                <section
                  aria-label="Operational focus panel"
                  className="rounded-lg bg-surface-card border border-primary/40 p-5 flex flex-col gap-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-outline-subtle">
                    <div>
                      <span className="font-label text-label-sm text-secondary">
                        Administration Workspace
                      </span>
                      <h2 className="font-headline text-headline-sm text-on-surface mt-0.5">
                        {ADMIN_NAV_ITEMS.find((i) => i.id === activeOpsPanel)?.label}
                      </h2>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveOpsPanel(null);
                        setActiveNav('admin-dashboard');
                      }}
                      className="px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Close Panel
                    </button>
                  </div>

                  {activeOpsPanel === 'audit-logs' ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-outline bg-surface/40">
                            <th scope="col" className="py-2.5 px-4 font-label text-label-md text-on-surface-muted">
                              Actor
                            </th>
                            <th scope="col" className="py-2.5 px-4 font-label text-label-md text-on-surface-muted">
                              Action
                            </th>
                            <th scope="col" className="py-2.5 px-4 font-label text-label-md text-on-surface-muted">
                              Target
                            </th>
                            <th scope="col" className="py-2.5 px-4 text-right font-label text-label-md text-on-surface-muted">
                              Timestamp
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-subtle">
                          {filtered.auditLogs.map((log) => (
                            <tr key={log.id} className="hover:bg-surface/60">
                              <td className="py-2.5 px-4 font-label text-label-md text-on-surface">
                                {log.actor}
                              </td>
                              <td className="py-2.5 px-4 font-body text-body-sm text-on-surface-muted">
                                {log.action}
                              </td>
                              <td className="py-2.5 px-4 font-body text-body-sm text-highlight">
                                {log.target}
                              </td>
                              <td className="py-2.5 px-4 text-right font-body text-body-sm text-on-surface-muted tabular-nums">
                                {log.timestamp}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : activeOpsPanel === 'institution-management' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {filtered.institutions.map((inst) => (
                        <div
                          key={inst.id}
                          className="p-4 rounded-md bg-surface border border-outline flex items-center justify-between gap-3"
                        >
                          <div>
                            <p className="font-label text-label-lg text-on-surface">{inst.name}</p>
                            <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                              {inst.type} · {inst.domain} · {inst.usersCount.toLocaleString()} users
                            </p>
                          </div>
                          {inst.status === 'Pending' ? (
                            <button
                              type="button"
                              onClick={() => setInspectingInstitution(inst)}
                              className="px-3 py-1.5 rounded-md bg-primary text-on-primary font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Review &amp; Approve
                            </button>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm whitespace-nowrap">
                              Active
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <p className="font-body text-body-sm text-on-surface-muted max-w-2xl">
                        Showing live governance telemetry for{' '}
                        <span className="text-on-surface font-medium">
                          {ADMIN_NAV_ITEMS.find((i) => i.id === activeOpsPanel)?.label}
                        </span>
                        : {kpi.totalUsers.toLocaleString()} accounts across {kpi.totalInstitutions}{' '}
                        institutions ({kpi.pendingInstitutions} pending verification) and{' '}
                        {payload.courseProgramSummary.activePrograms} active academic programs.
                      </p>
                      <button
                        type="button"
                        onClick={handleExportOverview}
                        className="px-3.5 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Export Module CSV
                      </button>
                    </div>
                  )}
                </section>
              )}

              {/* Six KPI Cards */}
              <section
                aria-label="Platform overview KPIs"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-2.5 h-full">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Users
                    </span>
                    <span className="material-symbols-outlined text-[20px] text-highlight" aria-hidden="true">
                      group
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {kpi.totalUsers.toLocaleString()}
                    </span>
                    <span className="font-label text-label-sm text-success tabular-nums">
                      {kpi.usersDeltaLabel}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Registered platform accounts
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-2.5 h-full">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Active Users
                    </span>
                    <span className="material-symbols-outlined text-[20px] text-secondary" aria-hidden="true">
                      bolt
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {kpi.activeUsers.toLocaleString()}
                    </span>
                    <span className="font-label text-label-sm text-secondary tabular-nums">
                      {kpi.activePctLabel}
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    2+ learning or admin sessions
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-2.5 h-full">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Institutions
                    </span>
                    <span className="material-symbols-outlined text-[20px] text-primary" aria-hidden="true">
                      apartment
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {kpi.totalInstitutions}
                    </span>
                    <span className="font-label text-label-sm text-warning tabular-nums">
                      {kpi.pendingInstitutions} pending
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {kpi.activeInstitutions} active · {kpi.pendingInstitutions} awaiting approval
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-2.5 h-full">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Courses
                    </span>
                    <span className="material-symbols-outlined text-[20px] text-highlight" aria-hidden="true">
                      library_books
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {kpi.totalCourses}
                    </span>
                    <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                      {kpi.publishedCourses} published
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {kpi.draftCourses} draft · {kpi.archivedCourses} archived
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-2.5 h-full">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Enrollments
                    </span>
                    <span className="material-symbols-outlined text-[20px] text-secondary" aria-hidden="true">
                      assignment_turned_in
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {kpi.totalEnrollments.toLocaleString()}
                    </span>
                    <span className="font-label text-label-sm text-on-surface-muted">
                      Course records
                    </span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Distinct from unique students
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-2.5 h-full">
                  <div className="flex items-center justify-between">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Platform Revenue
                    </span>
                    <span className="material-symbols-outlined text-[20px] text-success" aria-hidden="true">
                      payments
                    </span>
                  </div>
                  <div className="flex items-baseline gap-2.5">
                    <span className="font-headline text-headline-md text-on-surface tabular-nums">
                      {formatUsd(kpi.revenueUsd)}
                    </span>
                    <span className="font-label text-label-sm text-on-surface-muted">USD</span>
                  </div>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Authorized financial total
                  </p>
                </article>
              </section>

              {/* User Distribution & Platform Growth */}
              <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                {/* User Distribution */}
                <article className="xl:col-span-5 rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4 h-full">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      User Distribution
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      Platform accounts by authorized role ({kpi.totalUsers.toLocaleString()} total).
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row items-center gap-6">
                    <svg
                      viewBox="0 0 120 120"
                      className="w-28 h-28 shrink-0"
                      role="img"
                      aria-label="User role distribution donut chart"
                    >
                      <circle cx="60" cy="60" r="44" fill="none" stroke="#1B2642" strokeWidth="16" />
                      <circle
                        cx="60"
                        cy="60"
                        r="44"
                        fill="none"
                        stroke="#7047FF"
                        strokeWidth="16"
                        strokeDasharray="241 276"
                        transform="rotate(-90 60 60)"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="44"
                        fill="none"
                        stroke="#19C6D2"
                        strokeWidth="16"
                        strokeDasharray="28 276"
                        strokeDashoffset="-241"
                        transform="rotate(-90 60 60)"
                      />
                      <circle
                        cx="60"
                        cy="60"
                        r="44"
                        fill="none"
                        stroke="#A78BFA"
                        strokeWidth="16"
                        strokeDasharray="7 276"
                        strokeDashoffset="-269"
                        transform="rotate(-90 60 60)"
                      />
                    </svg>

                    <div className="flex flex-col gap-2 flex-1 w-full text-body-sm">
                      {payload.roleDistribution.map((item) => (
                        <button
                          key={item.role}
                          type="button"
                          onClick={() => handleSelectSection('user-management')}
                          className="flex items-center justify-between hover:text-highlight cursor-pointer text-left"
                        >
                          <span className="inline-flex items-center gap-2">
                            <span
                              className={`w-2.5 h-2.5 rounded-full ${item.colorClass}`}
                              aria-hidden="true"
                            />
                            {item.role}
                          </span>
                          <span className="font-label text-label-md tabular-nums">
                            {item.count.toLocaleString()} ({item.percentLabel})
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </article>

                {/* Platform Growth & Activity */}
                <article className="xl:col-span-7 rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4 h-full">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Platform Growth &amp; Activity
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Registrations and enrollments over selected interval.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor="growth-metric-select" className="sr-only">
                        Growth metric
                      </label>
                      <select
                        id="growth-metric-select"
                        value={growthMetric}
                        onChange={(e) => setGrowthMetric(e.target.value as AdminGrowthMetric)}
                        className="px-2.5 py-1.5 rounded-md bg-surface border border-outline text-on-surface font-label text-label-sm focus:border-primary focus:outline-none"
                      >
                        {GROWTH_METRICS.map((metric) => (
                          <option key={metric} value={metric}>
                            {metric}
                          </option>
                        ))}
                      </select>

                      <div
                        className="flex items-center gap-1 bg-surface p-1 rounded-md border border-outline"
                        role="tablist"
                        aria-label="Growth chart interval"
                      >
                        {GROWTH_INTERVALS.map((interval) => {
                          const selected = growthInterval === interval;
                          return (
                            <button
                              key={interval}
                              type="button"
                              role="tab"
                              aria-selected={selected}
                              onClick={() => setGrowthInterval(interval)}
                              className={`px-2 py-0.5 rounded-sm font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer ${
                                selected
                                  ? 'bg-primary text-on-primary'
                                  : 'text-on-surface-muted hover:text-on-surface'
                              }`}
                            >
                              {interval}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="rounded-md bg-surface border border-outline-subtle p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between text-body-sm">
                      <span className="font-label text-label-sm text-on-surface-muted">
                        {growthMetric} ({growthInterval})
                      </span>
                      <span className="font-label text-label-sm text-secondary tabular-nums">
                        {activePoint.label}: {activePoint.value.toLocaleString()}
                      </span>
                    </div>
                    <svg
                      viewBox="0 0 600 150"
                      className="w-full h-36"
                      role="img"
                      aria-label="Platform growth line chart"
                    >
                      <line x1="30" y1="20" x2="580" y2="20" stroke="#1E2942" strokeWidth="1" />
                      <line x1="30" y1="70" x2="580" y2="70" stroke="#1E2942" strokeWidth="1" />
                      <line x1="30" y1="120" x2="580" y2="120" stroke="#293653" strokeWidth="1" />
                      <polyline
                        fill="none"
                        stroke="#7047FF"
                        strokeWidth="3"
                        points={polylinePoints}
                      />
                      {seriesPoints.map((pt, idx) => {
                        const cx = xCoords[idx] ?? 570;
                        const cy = mapGrowthY(pt.value);
                        const isFocused = idx === activePointIndex;
                        return (
                          <g key={pt.label}>
                            <circle
                              cx={cx}
                              cy={cy}
                              r={isFocused ? 5.5 : 3.5}
                              fill={isFocused ? '#19C6D2' : '#A78BFA'}
                              className="cursor-pointer"
                              onClick={() => setActivePointIndex(idx)}
                            />
                            <text x={cx - 8} y="140" fill="#A6B1CA" fontSize="11">
                              {pt.label}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>
                </article>
              </section>

              {/* Institution Overview & Course/Program Overview */}
              <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                <article className="xl:col-span-8 rounded-lg bg-surface-card border border-outline flex flex-col">
                  <div className="p-5 border-b border-outline flex items-center justify-between gap-3">
                    <div>
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Institution Overview
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Recently registered and operationally active institutions.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleSelectSection('institution-management')}
                      className="font-label text-label-md text-highlight hover:text-on-surface whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      View All Institutions
                    </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-outline bg-surface/40">
                          <th
                            scope="col"
                            className="py-3 px-5 min-w-[200px] font-label text-label-md text-on-surface-muted"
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
                            Courses
                          </th>
                          <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                            Status
                          </th>
                          <th
                            scope="col"
                            className="py-3 px-5 text-right font-label text-label-md text-on-surface-muted"
                          >
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-outline-subtle">
                        {filtered.institutions.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-6 px-5 text-center font-body text-body-sm text-on-surface-muted"
                            >
                              No institutions match &ldquo;{searchQuery}&rdquo;.
                            </td>
                          </tr>
                        ) : (
                          filtered.institutions.map((inst) => (
                            <tr key={inst.id} className="hover:bg-surface/60">
                              <td className="py-3.5 px-5 font-label text-label-md text-on-surface">
                                {inst.name}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted">
                                {inst.type}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface tabular-nums">
                                {inst.usersCount.toLocaleString()}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface tabular-nums">
                                {inst.coursesCount}
                              </td>
                              <td className="py-3.5 px-4">
                                <span
                                  className={`px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${
                                    inst.status === 'Active'
                                      ? 'bg-success/15 text-success'
                                      : inst.status === 'Pending'
                                        ? 'bg-warning/15 text-warning'
                                        : 'bg-error/15 text-error'
                                  }`}
                                >
                                  {inst.status}
                                </span>
                              </td>
                              <td className="py-3.5 px-5 text-right">
                                <button
                                  type="button"
                                  onClick={() => setInspectingInstitution(inst)}
                                  className="whitespace-nowrap shrink-0 px-3 py-1 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary/60 font-label text-label-sm cursor-pointer"
                                >
                                  {inst.status === 'Pending' ? 'Review' : 'View'}
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </article>

                <article className="xl:col-span-4 rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4">
                  <div>
                    <h2 className="font-headline text-title-md text-on-surface">
                      Course &amp; Program Overview
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted mt-1">
                      Catalog lifecycle and active academic programs.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="p-3 rounded-md bg-surface border border-outline-subtle">
                      <p className="font-label text-label-sm text-on-surface-muted">Published</p>
                      <p className="font-headline text-title-md text-success tabular-nums mt-0.5">
                        {payload.courseProgramSummary.published}
                      </p>
                    </div>
                    <div className="p-3 rounded-md bg-surface border border-outline-subtle">
                      <p className="font-label text-label-sm text-on-surface-muted">Drafts</p>
                      <p className="font-headline text-title-md text-on-surface tabular-nums mt-0.5">
                        {payload.courseProgramSummary.drafts}
                      </p>
                    </div>
                    <div className="p-3 rounded-md bg-surface border border-outline-subtle">
                      <p className="font-label text-label-sm text-on-surface-muted">
                        Pending Approval
                      </p>
                      <p className="font-headline text-title-md text-warning tabular-nums mt-0.5">
                        {payload.courseProgramSummary.pendingApproval}
                      </p>
                    </div>
                    <div className="p-3 rounded-md bg-surface border border-outline-subtle">
                      <p className="font-label text-label-sm text-on-surface-muted">
                        Active Programs
                      </p>
                      <p className="font-headline text-title-md text-secondary tabular-nums mt-0.5">
                        {payload.courseProgramSummary.activePrograms}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-2 border-t border-outline-subtle">
                    <button
                      type="button"
                      onClick={() => handleSelectSection('program-management')}
                      className="px-3 py-1.5 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary/60 font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Manage Programs
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectSection('platform-analytics')}
                      className="px-3 py-1.5 rounded-md bg-surface border border-outline text-highlight hover:border-primary/60 font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Platform Analytics
                    </button>
                  </div>
                </article>
              </section>

              {/* Pending Actions & Alerts + Recent Platform Activity */}
              <section className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-stretch">
                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-3.5 h-full">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Pending Actions &amp; Alerts
                  </h2>
                  {filtered.alerts.length === 0 ? (
                    <p className="font-body text-body-sm text-on-surface-muted">
                      No matching operational alerts.
                    </p>
                  ) : (
                    filtered.alerts.map((alert) => (
                      <div
                        key={alert.id}
                        className={`p-3.5 rounded-md bg-surface border flex items-start justify-between gap-3 ${
                          alert.severity === 'Critical' ? 'border-error/40' : 'border-warning/40'
                        }`}
                      >
                        <div className="flex items-start gap-2.5">
                          <span
                            className={`material-symbols-outlined text-[20px] shrink-0 mt-0.5 ${
                              alert.severity === 'Critical' ? 'text-error' : 'text-warning'
                            }`}
                            aria-hidden="true"
                          >
                            {alert.severity === 'Critical' ? 'error' : 'warning'}
                          </span>
                          <div>
                            <p className="font-label text-label-md text-on-surface">{alert.title}</p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              {alert.subtitle}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleSelectSection(alert.targetNav)}
                          className="shrink-0 font-label text-label-sm text-highlight hover:text-on-surface cursor-pointer"
                        >
                          {alert.actionLabel}
                        </button>
                      </div>
                    ))
                  )}
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-3.5 h-full">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Recent Platform Activity
                  </h2>
                  <div className="flex flex-col gap-2.5">
                    {filtered.recentActivity.length === 0 ? (
                      <p className="font-body text-body-sm text-on-surface-muted">
                        No recent platform activity matches your query.
                      </p>
                    ) : (
                      filtered.recentActivity.map((item) => (
                        <div
                          key={item.id}
                          className="p-3 rounded-md bg-surface border border-outline-subtle flex items-center justify-between gap-2"
                        >
                          <span className="font-body text-body-sm text-on-surface">
                            {item.message}
                          </span>
                          <span className="font-label text-label-sm text-on-surface-muted tabular-nums shrink-0">
                            {item.timeAgo}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </article>
              </section>

              {/* Quick Actions & System Health */}
              <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                <article className="xl:col-span-8 rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                  <h2 className="font-headline text-headline-sm text-on-surface">Quick Actions</h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <button
                      type="button"
                      onClick={() => handleSelectSection('user-management')}
                      className="p-3 rounded-md bg-surface border border-outline hover:border-primary flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer text-left"
                    >
                      <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                        manage_accounts
                      </span>
                      <span>Users</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectSection('institution-management')}
                      className="p-3 rounded-md bg-surface border border-outline hover:border-primary flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer text-left"
                    >
                      <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                        apartment
                      </span>
                      <span>Institutions</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectSection('program-management')}
                      className="p-3 rounded-md bg-surface border border-outline hover:border-primary flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer text-left"
                    >
                      <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                        school
                      </span>
                      <span>Programs</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectSection('platform-analytics')}
                      className="p-3 rounded-md bg-surface border border-outline hover:border-primary flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer text-left"
                    >
                      <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                        monitoring
                      </span>
                      <span>Analytics</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectSection('payment-management')}
                      className="p-3 rounded-md bg-surface border border-outline hover:border-primary flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer text-left"
                    >
                      <span className="material-symbols-outlined text-[18px] text-success" aria-hidden="true">
                        payments
                      </span>
                      <span>Payments</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectSection('support-management')}
                      className="p-3 rounded-md bg-surface border border-outline hover:border-primary flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer text-left"
                    >
                      <span className="material-symbols-outlined text-[18px] text-warning" aria-hidden="true">
                        support_agent
                      </span>
                      <span>Support</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectSection('system-settings')}
                      className="p-3 rounded-md bg-surface border border-outline hover:border-primary flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer text-left"
                    >
                      <span className="material-symbols-outlined text-[18px] text-on-surface-muted" aria-hidden="true">
                        tune
                      </span>
                      <span>Settings</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectSection('audit-logs')}
                      className="p-3 rounded-md bg-surface border border-outline hover:border-primary flex items-center gap-2 font-label text-label-md text-on-surface cursor-pointer text-left"
                    >
                      <span className="material-symbols-outlined text-[18px] text-on-surface-muted" aria-hidden="true">
                        history
                      </span>
                      <span>Audit Logs</span>
                    </button>
                  </div>
                </article>

                <article className="xl:col-span-4 rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      System Health
                    </h2>
                    <span className="font-label text-label-sm text-success">Operational</span>
                  </div>
                  <div className="flex flex-col gap-2 text-body-sm">
                    {payload.systemHealth.map((svc) => (
                      <div key={svc.id} className="flex justify-between">
                        <span className="text-on-surface-muted">{svc.service}</span>
                        <span
                          className={`font-label text-label-sm ${
                            svc.status === 'Operational' ? 'text-success' : 'text-warning'
                          }`}
                        >
                          {svc.status}
                        </span>
                      </div>
                    ))}
                  </div>
                  <p className="font-label text-label-sm text-on-surface-muted tabular-nums">
                    Last checked: 02:30 PST
                  </p>
                </article>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Institution Inspection & Approval Modal */}
      {inspectingInstitution && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="inst-inspect-title"
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="font-label text-label-sm text-secondary">
                  Institution Governance
                </span>
                <h2 id="inst-inspect-title" className="font-headline text-headline-sm text-on-surface mt-0.5">
                  {inspectingInstitution.name}
                </h2>
              </div>
              <span
                className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                  inspectingInstitution.status === 'Active'
                    ? 'bg-success/15 text-success'
                    : 'bg-warning/15 text-warning'
                }`}
              >
                {inspectingInstitution.status}
              </span>
            </div>

            <dl className="flex flex-col gap-2 text-body-sm border-y border-outline-subtle py-3">
              <div className="flex justify-between">
                <dt className="text-on-surface-muted">Type</dt>
                <dd className="text-on-surface">{inspectingInstitution.type}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-on-surface-muted">Primary Domain</dt>
                <dd className="text-on-surface">{inspectingInstitution.domain}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-on-surface-muted">Provisioned Users</dt>
                <dd className="text-on-surface tabular-nums">
                  {inspectingInstitution.usersCount.toLocaleString()}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-on-surface-muted">Published Courses</dt>
                <dd className="text-on-surface tabular-nums">
                  {inspectingInstitution.coursesCount}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-on-surface-muted">Verification</dt>
                <dd className="text-on-surface">{inspectingInstitution.submittedLabel}</dd>
              </div>
            </dl>

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                disabled={isApprovingInst}
                onClick={() => setInspectingInstitution(null)}
                className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Close
              </button>
              {inspectingInstitution.status === 'Pending' && (
                <button
                  type="button"
                  disabled={isApprovingInst}
                  onClick={() => handleApproveInstitution(inspectingInstitution)}
                  className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {isApprovingInst ? 'Approving...' : 'Approve Institution'}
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
