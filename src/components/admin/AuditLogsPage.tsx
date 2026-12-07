import React, { useEffect, useMemo, useState } from 'react';
import { ADMIN_NAV_ITEMS, canAccessAdminDashboard } from '../../data/adminDashboardData';
import {
  AUDIT_CATEGORIES,
  AUDIT_EXPORT_FORMATS,
  buildAuditLogsCsv,
  cloneAdminAuditLogsPayload,
  computeAuditOverviewMetrics,
  filterAuditEvents,
  recordAuditExportEvent,
} from '../../data/auditLogsData';
import {
  AdminAuditCategoryTab,
  AdminAuditDateRange,
  AdminAuditEventRecord,
  AdminAuditExportFormat,
  AdminAuditLogsPayload,
  AdminAuditLogsView,
  AdminAuditResult,
  AdminAuditSeverity,
  AdminNavId,
  AppRoute,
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

const DATE_RANGE_LABELS: Record<AdminAuditDateRange, string> = {
  '30d': 'Range: Last 30 Days',
  today: 'Range: Today',
  '7d': 'Range: Last 7 Days',
  '90d': 'Range: Last 90 Days',
};

interface AuditLogsPageProps {
  session: UserSession | null;
  authToken?: string | null;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

export const AuditLogsPage: React.FC<AuditLogsPageProps> = ({
  session,
  authToken,
  onNavigate,
  onSignOut,
}) => {
  const hasAdminAccess = canAccessAdminDashboard(session);

  const [payload, setPayload] = useState<AdminAuditLogsPayload>(() => cloneAdminAuditLogsPayload());
  const [viewState, setViewState] = useState<AdminAuditLogsView>('default');

  // Filtering & pagination
  const [activeTab, setActiveTab] = useState<AdminAuditCategoryTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateRange, setDateRange] = useState<AdminAuditDateRange>('30d');
  const [resultFilter, setResultFilter] = useState<'all' | AdminAuditResult>('all');
  const [severityFilter, setSeverityFilter] = useState<'all' | AdminAuditSeverity>('all');
  const [page, setPage] = useState(1);

  // Drawer & modal state
  const [selectedEvent, setSelectedEvent] = useState<AdminAuditEventRecord | null>(null);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState<AdminAuditExportFormat>('CSV');
  const [exporting, setExporting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Shell UI state
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; icon: string } | null>(null);

  const notify = (message: string, icon = 'check_circle') => {
    setToast({ message, icon });
  };

  useEffect(() => {
    if (!hasAdminAccess || !authToken) return;
    let cancelled = false;
    fetch('/api/admin/audit-logs', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { auditLogs?: AdminAuditLogsPayload } | null) => {
        if (!cancelled && data?.auditLogs) {
          setPayload(data.auditLogs);
        }
      })
      .catch(() => {
        // Keep seeded records if network is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [hasAdminAccess, authToken]);

  const metrics = useMemo(
    () => computeAuditOverviewMetrics(payload.events, dateRange),
    [payload.events, dateRange]
  );

  const filteredEvents = useMemo(() => {
    if (viewState === 'empty') return [];
    return filterAuditEvents(payload.events, {
      tab: activeTab,
      search: searchQuery,
      dateRange,
      result: resultFilter,
      severity: severityFilter,
    });
  }, [payload.events, viewState, activeTab, searchQuery, dateRange, resultFilter, severityFilter]);

  const securityEvents = useMemo(
    () =>
      payload.events.filter(
        (ev) =>
          ev.category === 'Authentication' ||
          ev.category === 'System Config' ||
          ev.severity === 'Warning' ||
          ev.severity === 'High' ||
          ev.severity === 'Critical'
      ),
    [payload.events]
  );

  const pageSize = 6;
  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedEvents = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredEvents.slice(start, start + pageSize);
  }, [filteredEvents, safePage]);

  useEffect(() => {
    setPage(1);
  }, [activeTab, searchQuery, dateRange, resultFilter, severityFilter, viewState]);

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
              lock
            </span>
          </span>
          <div className="space-y-2">
            <h1 className="font-headline text-headline-md text-on-surface">
              Audit Log Access Restricted
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Platform-wide audit trails and security log exports require an active Administrator
              account.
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
    if (navId === 'audit-logs') {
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
    onNavigate('/admin-dashboard');
  };

  const handleRefreshLogs = async () => {
    setRefreshing(true);
    if (authToken) {
      try {
        const res = await fetch('/api/admin/audit-logs', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { auditLogs?: AdminAuditLogsPayload };
          if (data.auditLogs) {
            setPayload(data.auditLogs);
            setRefreshing(false);
            notify('Audit log stream refreshed.', 'refresh');
            return;
          }
        }
      } catch {
        // Fallback confirmation below
      }
    }
    setRefreshing(false);
    notify('Audit log stream refreshed.', 'refresh');
  };

  const handleClearFilters = () => {
    setActiveTab('all');
    setSearchQuery('');
    setDateRange('30d');
    setResultFilter('all');
    setSeverityFilter('all');
    if (viewState === 'empty') setViewState('default');
    notify('Audit log filters cleared.');
  };

  const handleOpenEventById = (eventId: string) => {
    const match = payload.events.find((e) => e.id === eventId);
    if (match) {
      setSelectedEvent(match);
    } else {
      notify(`Event ${eventId} is archived outside the active page.`, 'info');
    }
  };

  const triggerCsvDownload = (eventsToExport: AdminAuditEventRecord[]) => {
    const csvContent = buildAuditLogsCsv(eventsToExport);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `edvoskill-audit-logs-${dateRange}.csv`;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
  };

  const handleConfirmExport = async () => {
    setExporting(true);
    const exportList = filteredEvents;
    if (authToken) {
      try {
        const res = await fetch('/api/admin/audit-logs/export', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            format: exportFormat,
            exportedCount: exportList.length,
          }),
        });
        const data = (await res.json()) as { auditLogs?: AdminAuditLogsPayload; error?: string };
        if (res.ok && data.auditLogs) {
          setPayload(data.auditLogs);
          if (exportFormat === 'CSV') {
            triggerCsvDownload(exportList);
          }
          setExporting(false);
          setExportModalOpen(false);
          notify(`Audit report (${exportFormat}) generated and logged.`, 'download');
          return;
        }
      } catch {
        // Fallback to local export logging
      }
    }

    const updated = recordAuditExportEvent(payload, adminName, exportFormat, exportList.length);
    setPayload(updated);
    if (exportFormat === 'CSV') {
      triggerCsvDownload(exportList);
    }
    setExporting(false);
    setExportModalOpen(false);
    notify(`Audit report (${exportFormat}) generated and logged.`, 'download');
  };

  const renderResultBadge = (result: AdminAuditResult) => {
    if (result === 'Success') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm whitespace-nowrap inline-block">
          Success
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-error/10 border border-error/25 text-error font-label text-label-sm whitespace-nowrap inline-block">
        {result}
      </span>
    );
  };

  const renderSeverityBadge = (severity: AdminAuditSeverity) => {
    if (severity === 'High' || severity === 'Critical') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-error/10 border border-error/25 text-error font-label text-label-sm whitespace-nowrap inline-block">
          {severity}
        </span>
      );
    }
    if (severity === 'Warning') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-warning/15 text-warning font-label text-label-sm whitespace-nowrap inline-block">
          Warning
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-surface-elevated text-on-surface-muted border border-outline font-label text-label-sm whitespace-nowrap inline-block">
        Informational
      </span>
    );
  };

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
        aria-label="Administration portal navigation"
        className={`fixed inset-y-0 left-0 z-50 lg:static bg-surface border-r border-outline flex flex-col justify-between transition-all duration-surface-enter shrink-0 ${
          sidebarCollapsed ? 'w-20' : 'w-64'
        } ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}
      >
        <div className="flex flex-col gap-5 p-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-outline-subtle">
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="flex items-center gap-2.5 overflow-hidden text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-DEFAULT cursor-pointer"
            >
              <AuthBrandLogo />
              {!sidebarCollapsed && (
                <div className="flex flex-col">
                  <span className="font-headline text-headline-sm text-on-surface leading-none">
                    EdvoSkill
                  </span>
                  <span className="font-label text-label-md text-secondary mt-0.5">
                    Administration
                  </span>
                </div>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-DEFAULT bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface hover:bg-surface-elevated cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                {sidebarCollapsed ? 'chevron_right' : 'chevron_left'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(false)}
              aria-label="Close navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-DEFAULT bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer shrink-0"
            >
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          </div>

          <nav aria-label="Administration main menu" className="flex flex-col gap-1">
            {ADMIN_NAV_ITEMS.map((item) => {
              const isActive = item.id === 'audit-logs';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSidebarNav(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-lg transition-colors duration-state-change text-left cursor-pointer ${
                    isActive
                      ? 'bg-primary text-on-primary'
                      : 'text-on-surface-muted hover:text-on-surface hover:bg-surface-card'
                  } ${sidebarCollapsed ? 'justify-center' : ''}`}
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
              onClick={() => setSupportModalOpen(true)}
              title={sidebarCollapsed ? 'Help & Documentation' : undefined}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card font-label text-label-md transition-colors duration-state-change text-left cursor-pointer ${
                sidebarCollapsed ? 'justify-center' : ''
              }`}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                menu_book
              </span>
              {!sidebarCollapsed && <span className="truncate">Help & Documentation</span>}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/settings')}
              title={sidebarCollapsed ? 'Administrator Profile' : undefined}
              className={`flex items-center gap-3 px-3 py-2 rounded-md text-on-surface-muted hover:text-on-surface hover:bg-surface-card font-label text-label-md transition-colors duration-state-change text-left cursor-pointer ${
                sidebarCollapsed ? 'justify-center' : ''
              }`}
            >
              <span className="material-symbols-outlined text-[18px] shrink-0" aria-hidden="true">
                person
              </span>
              {!sidebarCollapsed && <span className="truncate">Administrator Profile</span>}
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
              onClick={onSignOut}
              title="Sign Out"
              aria-label="Sign Out"
              className="inline-flex items-center justify-center w-8 h-8 rounded-DEFAULT text-on-surface-muted hover:text-on-surface hover:bg-surface-card shrink-0 cursor-pointer"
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
        <header className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-outline px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                menu
              </span>
            </button>
            <div>
              <nav
                aria-label="Breadcrumb"
                className="font-label text-label-md text-on-surface-muted flex items-center gap-1.5"
              >
                <button
                  type="button"
                  onClick={() => onNavigate('/admin-dashboard')}
                  className="hover:text-on-surface cursor-pointer"
                >
                  Administration Portal
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-highlight">Audit Logs</span>
              </nav>
              <p className="font-headline text-headline-sm text-on-background">Audit Logs</p>
            </div>
          </div>

          <div className="relative flex-1 max-w-md order-3 md:order-2 w-full md:w-auto">
            <label htmlFor="audit-header-search" className="sr-only">
              Global audit log search
            </label>
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id="audit-header-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (viewState !== 'default') setViewState('default');
              }}
              placeholder="Search events by ID, actor, or resource..."
              className="w-full pl-10 pr-4 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
            />
          </div>

          <div className="flex items-center gap-2.5 order-2 md:order-3 relative">
            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((prev) => !prev);
                setProfileMenuOpen(false);
              }}
              aria-label="Security alerts and audit notifications"
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                notifications
              </span>
              <span
                className="absolute top-2 right-2 w-2 h-2 rounded-full bg-secondary ring-2 ring-surface-card"
                aria-hidden="true"
              />
            </button>

            {notificationsOpen && (
              <div className="absolute right-0 top-12 w-72 rounded-md bg-surface-card border border-outline p-3 shadow-lg z-40 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-md text-on-surface">
                    Security Alerts ({securityEvents.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setNotificationsOpen(false);
                      setViewState('security');
                    }}
                    className="font-label text-label-sm text-highlight hover:underline cursor-pointer"
                  >
                    Inspect All
                  </button>
                </div>
                {securityEvents.slice(0, 3).map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => {
                      setNotificationsOpen(false);
                      setSelectedEvent(ev);
                    }}
                    className="text-left rounded-DEFAULT bg-surface border border-outline-subtle p-2 hover:bg-surface-elevated cursor-pointer"
                  >
                    <p className="font-label text-label-sm text-on-surface truncate">{ev.action}</p>
                    <p className="font-body text-[12px] text-on-surface-muted tabular-nums">
                      {ev.id} · {ev.timestampLabel}
                    </p>
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setSupportModalOpen(true)}
              aria-label="Help and documentation"
              className="hidden sm:inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                help
              </span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen((prev) => !prev);
                  setNotificationsOpen(false);
                }}
                aria-expanded={profileMenuOpen}
                aria-label="Administrator profile menu"
                className="inline-flex items-center gap-2 p-1 pr-2.5 rounded-full bg-surface-card border border-outline hover:bg-surface-elevated cursor-pointer"
              >
                <span className="w-8 h-8 rounded-full bg-primary/20 text-highlight font-label text-label-sm inline-flex items-center justify-center">
                  {adminInitials}
                </span>
                <span className="hidden sm:inline font-label text-label-md text-on-surface whitespace-nowrap">
                  {shortAdminName}
                </span>
              </button>

              {profileMenuOpen && (
                <div className="absolute right-0 top-12 w-56 rounded-md bg-surface-card border border-outline p-1.5 shadow-lg z-40 flex flex-col gap-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onNavigate('/admin-dashboard');
                    }}
                    className="px-3 py-2 rounded-DEFAULT text-left font-label text-label-md text-on-surface hover:bg-surface-elevated cursor-pointer"
                  >
                    Admin Overview
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onNavigate('/admin-settings');
                    }}
                    className="px-3 py-2 rounded-DEFAULT text-left font-label text-label-md text-on-surface hover:bg-surface-elevated cursor-pointer"
                  >
                    System Settings
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onNavigate('/settings');
                    }}
                    className="px-3 py-2 rounded-DEFAULT text-left font-label text-label-md text-on-surface hover:bg-surface-elevated cursor-pointer"
                  >
                    Account Profile Settings
                  </button>
                  <div className="my-1 border-t border-outline-subtle" />
                  <button
                    type="button"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onSignOut();
                    }}
                    className="px-3 py-2 rounded-DEFAULT text-left font-label text-label-md text-error hover:bg-error/10 cursor-pointer"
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
          id="audit-logs"
          className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto"
        >
          {/* Workspace State Bar */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-label text-label-md text-on-surface-muted">Workspace View:</span>
              <span className="font-label text-label-sm px-2 py-0.5 rounded-sm bg-surface-elevated text-highlight border border-outline">
                Immutable Audit Trail
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Audit logs workspace views">
              {(
                [
                  { id: 'default', label: 'Audit Console' },
                  { id: 'security', label: 'Security Activity' },
                  { id: 'config', label: 'Config History' },
                  { id: 'policies', label: 'Audit Policies' },
                  { id: 'empty', label: 'Empty' },
                  { id: 'loading', label: 'Loading' },
                  { id: 'error', label: 'Error' },
                  { id: 'denied', label: 'Restricted' },
                ] as { id: AdminAuditLogsView; label: string }[]
              ).map((tab) => {
                const active = viewState === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setViewState(tab.id)}
                    className={`px-2.5 py-1 rounded-DEFAULT font-label text-label-md whitespace-nowrap cursor-pointer ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Toast Banner */}
          {toast && (
            <div
              role="status"
              className="rounded-md bg-surface-elevated border border-secondary/40 px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className={`material-symbols-outlined text-[20px] ${
                    toast.icon === 'error' ? 'text-error' : 'text-secondary'
                  }`}
                  aria-hidden="true"
                >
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

          {/* Loading View */}
          {viewState === 'loading' && (
            <section aria-label="Loading audit logs" className="flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="h-28 rounded-lg bg-surface-card border border-outline animate-pulse" />
                <div className="h-28 rounded-lg bg-surface-card border border-outline animate-pulse" />
                <div className="h-28 rounded-lg bg-surface-card border border-outline animate-pulse" />
                <div className="h-28 rounded-lg bg-surface-card border border-outline animate-pulse" />
              </div>
              <div className="h-96 rounded-lg bg-surface-card border border-outline animate-pulse" />
            </section>
          )}

          {/* Error View */}
          {viewState === 'error' && (
            <section
              aria-label="Audit service error"
              className="rounded-lg bg-surface-card border border-error/40 p-8 flex flex-col items-center text-center gap-3"
            >
              <span className="w-12 h-12 rounded-full bg-error/15 text-error inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  cloud_off
                </span>
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Audit Logs
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                A network or backend query error prevented retrieving platform audit records.
              </p>
              <button
                type="button"
                onClick={() => {
                  setViewState('default');
                  void handleRefreshLogs();
                }}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-lg cursor-pointer"
              >
                Retry Query
              </button>
            </section>
          )}

          {/* Restricted View */}
          {viewState === 'denied' && (
            <section
              aria-label="Restricted audit access"
              className="rounded-lg bg-surface-card border border-warning/40 p-8 flex flex-col items-center text-center gap-3"
            >
              <span className="w-12 h-12 rounded-full bg-warning/15 text-warning inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  lock
                </span>
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Audit Log Access Restricted
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                Your administrator role does not permit viewing platform-wide audit trails or
                exporting security logs.
              </p>
              <button
                type="button"
                onClick={() => setViewState('default')}
                className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-lg cursor-pointer"
              >
                Return to Console
              </button>
            </section>
          )}

          {/* VIEW 1: AUDIT LOGS CONSOLE */}
          {(viewState === 'default' || viewState === 'empty') && (
            <div className="flex flex-col gap-6">
              {/* Page Header */}
              <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background">
                    Audit Logs
                  </h1>
                  <p className="font-body text-body-md text-on-surface-muted max-w-2xl">
                    Monitor, review, and investigate recorded administrative actions, user
                    activities, security events, and platform configuration changes.
                  </p>
                  <p className="font-body text-body-sm text-secondary tabular-nums mt-0.5">
                    {payload.latestLogLabel} · {DATE_RANGE_LABELS[dateRange]}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setViewState('policies')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg whitespace-nowrap cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      policy
                    </span>
                    <span>Audit Policies</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRefreshLogs()}
                    disabled={refreshing}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg whitespace-nowrap cursor-pointer disabled:opacity-60"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      refresh
                    </span>
                    <span>{refreshing ? 'Refreshing...' : 'Refresh Logs'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setExportModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary hover:bg-primary/90 text-on-primary font-label text-label-lg whitespace-nowrap cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    <span>Export Audit Report</span>
                  </button>
                </div>
              </section>

              {/* Four Audit Overview Metric Cards */}
              <section
                aria-label="Audit overview metrics"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Audit Events
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-highlight"
                      aria-hidden="true"
                    >
                      receipt_long
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.totalEvents.toLocaleString('en-US')}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Recorded in {dateRange} window
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Successful Events
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-success"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.successfulEvents.toLocaleString('en-US')}
                  </p>
                  <p className="font-body text-body-sm text-success tabular-nums">
                    {metrics.successRatePct} completed actions
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Failed Events
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-error"
                      aria-hidden="true"
                    >
                      error
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.failedEvents.toLocaleString('en-US')}
                  </p>
                  <p className="font-body text-body-sm text-error tabular-nums">
                    Denied or error outcomes
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Security Events
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-warning"
                      aria-hidden="true"
                    >
                      shield
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.securityEvents.toLocaleString('en-US')}
                  </p>
                  <p className="font-body text-body-sm text-warning tabular-nums">
                    Auth, MFA & policy updates
                  </p>
                </article>
              </section>

              {/* Platform Activity Records Table Card */}
              <section className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col">
                {/* Category Tabs */}
                <div
                  className="border-b border-outline px-4 sm:px-5 pt-3 flex items-center gap-1 overflow-x-auto"
                  role="tablist"
                  aria-label="Audit event categories"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab === 'all'}
                    onClick={() => setActiveTab('all')}
                    className={`px-3.5 py-2.5 border-b-2 font-label text-label-lg whitespace-nowrap cursor-pointer ${
                      activeTab === 'all'
                        ? 'border-primary text-on-surface'
                        : 'border-transparent text-on-surface-muted hover:text-on-surface'
                    }`}
                  >
                    All Events
                  </button>
                  {AUDIT_CATEGORIES.map((category) => {
                    const selected = activeTab === category;
                    return (
                      <button
                        key={category}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveTab(category)}
                        className={`px-3.5 py-2.5 border-b-2 font-label text-label-lg whitespace-nowrap cursor-pointer ${
                          selected
                            ? 'border-primary text-on-surface'
                            : 'border-transparent text-on-surface-muted hover:text-on-surface'
                        }`}
                      >
                        {category}
                      </button>
                    );
                  })}
                </div>

                {/* Search & Advanced Filters */}
                <div className="p-4 sm:p-5 border-b border-outline flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[220px]">
                    <label htmlFor="audit-table-search" className="sr-only">
                      Search audit logs
                    </label>
                    <span
                      className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    >
                      search
                    </span>
                    <input
                      id="audit-table-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by Event ID, actor, action, or target resource..."
                      className="w-full pl-9 pr-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                    />
                  </div>
                  <select
                    aria-label="Filter by date range"
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value as AdminAuditDateRange)}
                    className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                  >
                    <option value="30d">Last 30 Days</option>
                    <option value="today">Today</option>
                    <option value="7d">Last 7 Days</option>
                    <option value="90d">Last 90 Days</option>
                  </select>
                  <select
                    aria-label="Filter by result"
                    value={resultFilter}
                    onChange={(e) => setResultFilter(e.target.value as 'all' | AdminAuditResult)}
                    className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                  >
                    <option value="all">All Results</option>
                    <option value="Success">Success</option>
                    <option value="Failed">Failed</option>
                    <option value="Denied">Denied</option>
                  </select>
                  <select
                    aria-label="Filter by severity"
                    value={severityFilter}
                    onChange={(e) =>
                      setSeverityFilter(e.target.value as 'all' | AdminAuditSeverity)
                    }
                    className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                  >
                    <option value="all">All Severities</option>
                    <option value="Informational">Informational</option>
                    <option value="Warning">Warning</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap cursor-pointer"
                  >
                    Clear Filters
                  </button>
                </div>

                {/* Empty State */}
                {filteredEvents.length === 0 ? (
                  <div className="p-10 flex flex-col items-center text-center gap-3">
                    <span className="w-12 h-12 rounded-full bg-surface-elevated text-on-surface-muted inline-flex items-center justify-center">
                      <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                        history
                      </span>
                    </span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      No Audit Records Found
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                      Clear active search or filter criteria to inspect recorded platform events.
                    </p>
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Desktop Table */}
                    <div className="hidden lg:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-outline bg-surface/40">
                            <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                              Event ID
                            </th>
                            <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                              Timestamp
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 min-w-[170px] font-label text-label-md text-on-surface-muted"
                            >
                              Actor
                            </th>
                            <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                              Category
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 min-w-[230px] font-label text-label-md text-on-surface-muted"
                            >
                              Action
                            </th>
                            <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                              Target
                            </th>
                            <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                              Result
                            </th>
                            <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                              Severity
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-5 min-w-[120px] text-right font-label text-label-md text-on-surface-muted"
                            >
                              Details
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-subtle">
                          {pagedEvents.map((ev) => (
                            <tr key={ev.id} className="hover:bg-surface/60">
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  onClick={() => setSelectedEvent(ev)}
                                  className="font-label text-label-md text-highlight hover:underline tabular-nums whitespace-nowrap cursor-pointer"
                                >
                                  {ev.id}
                                </button>
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted tabular-nums whitespace-nowrap">
                                {ev.timestampLabel}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface">
                                {ev.actor}{' '}
                                <span className="text-on-surface-muted">· {ev.role}</span>
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted whitespace-nowrap">
                                {ev.category}
                              </td>
                              <td className="py-3.5 px-4 font-label text-label-md text-on-surface">
                                {ev.action}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted tabular-nums whitespace-nowrap">
                                {ev.target}
                              </td>
                              <td className="py-3.5 px-4">{renderResultBadge(ev.result)}</td>
                              <td className="py-3.5 px-4">{renderSeverityBadge(ev.severity)}</td>
                              <td className="py-3.5 px-5 text-right">
                                <button
                                  type="button"
                                  onClick={() => setSelectedEvent(ev)}
                                  className="whitespace-nowrap px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface hover:border-primary/60 font-label text-label-sm cursor-pointer"
                                >
                                  View Details
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Cards */}
                    <div className="lg:hidden p-4 flex flex-col gap-3">
                      {pagedEvents.map((ev) => (
                        <article
                          key={ev.id}
                          className="rounded-md bg-surface border border-outline p-4 flex flex-col gap-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-label text-label-lg text-on-surface">{ev.action}</p>
                              <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                                {ev.id} · {ev.actor}
                              </p>
                            </div>
                            {renderResultBadge(ev.result)}
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-outline-subtle">
                            {renderSeverityBadge(ev.severity)}
                            <button
                              type="button"
                              onClick={() => setSelectedEvent(ev)}
                              className="whitespace-nowrap px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface font-label text-label-sm cursor-pointer"
                            >
                              View Details
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </>
                )}

                {/* Pagination Footer */}
                <div className="px-4 sm:px-5 py-3 border-t border-outline flex flex-wrap items-center justify-between gap-3 bg-surface/30">
                  <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Showing {filteredEvents.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
                    {Math.min(safePage * pageSize, filteredEvents.length)} of{' '}
                    {dateRange === '30d' &&
                    activeTab === 'all' &&
                    !searchQuery.trim() &&
                    resultFilter === 'all' &&
                    severityFilter === 'all'
                      ? metrics.totalEvents.toLocaleString('en-US')
                      : filteredEvents.length.toLocaleString('en-US')}{' '}
                    audit records
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded-DEFAULT bg-surface border border-outline text-on-surface-muted font-label text-label-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setPage(pageNum)}
                        className={`px-2.5 py-1 rounded-DEFAULT font-label text-label-sm tabular-nums cursor-pointer ${
                          pageNum === safePage
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface border border-outline text-on-surface'
                        }`}
                      >
                        {pageNum}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                      className="px-2.5 py-1 rounded-DEFAULT bg-surface border border-outline text-on-surface font-label text-label-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </section>

              {/* Administrative Activity Timeline */}
              <section
                aria-label="Administrative activity timeline"
                className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Administrative Activity Timeline
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Chronological record of high-impact administrative actions
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewState('config')}
                    className="font-label text-label-md text-highlight hover:underline cursor-pointer"
                  >
                    View Config History →
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <button
                    type="button"
                    onClick={() => handleOpenEventById('AUD-99412')}
                    className="text-left rounded-md bg-surface border border-outline-subtle hover:border-primary/50 p-3.5 flex flex-col gap-1.5 cursor-pointer"
                  >
                    <span className="font-label text-label-sm text-secondary tabular-nums">
                      Dec 6 · 03:18 UTC
                    </span>
                    <p className="font-label text-label-md text-on-surface">
                      Program Published: Applied AI
                    </p>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Marcus Vance · PRG-2026-104
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEventById('AUD-99401')}
                    className="text-left rounded-md bg-surface border border-outline-subtle hover:border-primary/50 p-3.5 flex flex-col gap-1.5 cursor-pointer"
                  >
                    <span className="font-label text-label-sm text-secondary tabular-nums">
                      Dec 6 · 00:45 UTC
                    </span>
                    <p className="font-label text-label-md text-on-surface">
                      Refund Submitted: TXN-904712
                    </p>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Marcus Vance · $149.00 USD
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleOpenEventById('AUD-99382')}
                    className="text-left rounded-md bg-surface border border-outline-subtle hover:border-primary/50 p-3.5 flex flex-col gap-1.5 cursor-pointer"
                  >
                    <span className="font-label text-label-sm text-secondary tabular-nums">
                      Dec 5 · 14:22 UTC
                    </span>
                    <p className="font-label text-label-md text-on-surface">
                      Session Timeout Updated
                    </p>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Marcus Vance · 45m → 60m
                    </p>
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* VIEW 2: SECURITY ACTIVITY */}
          {viewState === 'security' && (
            <section aria-label="Security activity" className="flex flex-col gap-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setViewState('default')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_back
                  </span>
                  <span>Console</span>
                </button>
                <div>
                  <h1 className="font-headline text-headline-md text-on-background">
                    Security Activity
                  </h1>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Authentication failures, privilege updates, and policy changes defined by
                    security policy.
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-surface-card border border-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline bg-surface/40">
                      <th
                        scope="col"
                        className="py-3 px-4 min-w-[230px] font-label text-label-md text-on-surface-muted"
                      >
                        Security Event
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Timestamp
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Actor / Account
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Result
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Severity
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 text-right font-label text-label-md text-on-surface-muted"
                      >
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-subtle font-body text-body-sm">
                    {securityEvents.map((ev) => (
                      <tr key={ev.id} className="hover:bg-surface/60">
                        <td className="py-3.5 px-4 text-on-surface font-label">{ev.action}</td>
                        <td className="py-3.5 px-4 text-on-surface-muted tabular-nums whitespace-nowrap">
                          {ev.timestampLabel} UTC
                        </td>
                        <td className="py-3.5 px-4 text-on-surface">{ev.actor}</td>
                        <td className="py-3.5 px-4">{renderResultBadge(ev.result)}</td>
                        <td className="py-3.5 px-4">{renderSeverityBadge(ev.severity)}</td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedEvent(ev)}
                            className="whitespace-nowrap px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface font-label text-label-sm cursor-pointer"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW 3: SYSTEM CONFIGURATION HISTORY */}
          {viewState === 'config' && (
            <section aria-label="System configuration history" className="flex flex-col gap-6">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setViewState('default')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>Console</span>
                  </button>
                  <div>
                    <h1 className="font-headline text-headline-md text-on-background">
                      System Configuration History
                    </h1>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Configuration changes recorded via System Settings (sensitive credentials
                      redacted).
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/admin-settings')}
                  className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md cursor-pointer"
                >
                  Open System Settings
                </button>
              </div>

              <div className="rounded-lg bg-surface-card border border-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline bg-surface/40">
                      <th
                        scope="col"
                        className="py-3 px-4 min-w-[200px] font-label text-label-md text-on-surface-muted"
                      >
                        Setting
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Previous
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        New Value
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Updated By
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Event ID
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-subtle font-body text-body-sm">
                    {payload.configHistory.map((item) => (
                      <tr key={item.id} className="hover:bg-surface/60">
                        <td className="py-3.5 px-4 text-on-surface font-label">{item.setting}</td>
                        <td className="py-3.5 px-4 text-on-surface-muted tabular-nums">
                          {item.previousValue}
                        </td>
                        <td className="py-3.5 px-4 text-secondary tabular-nums">
                          {item.newValue}
                        </td>
                        <td className="py-3.5 px-4 text-on-surface">{item.updatedBy}</td>
                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() => handleOpenEventById(item.eventId)}
                            className="text-highlight hover:underline tabular-nums cursor-pointer"
                          >
                            {item.eventId}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW 4: AUDIT POLICIES & RETENTION */}
          {viewState === 'policies' && (
            <section aria-label="Audit policies and retention" className="flex flex-col gap-6">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setViewState('default')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>Console</span>
                  </button>
                  <div>
                    <h1 className="font-headline text-headline-md text-on-background">
                      Audit Policies & Retention
                    </h1>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Read-only summary of active audit recording, redaction, and retention rules.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/admin-settings')}
                  className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md cursor-pointer"
                >
                  Configure Retention in System Settings
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-2">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Sensitive Field Redaction
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Passwords, API keys, session tokens, and payment credentials are automatically
                    redacted before audit persistence.
                  </p>
                </article>
                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-2">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Retention & Archival
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Active audit logs remain searchable for 365 days before scheduled cold archival
                    according to platform retention policy.
                  </p>
                </article>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Audit Event Details Drawer */}
      {selectedEvent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="aud-drawer-title"
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex justify-end"
        >
          <div className="w-full max-w-lg min-h-screen bg-surface-card border-l border-outline p-6 flex flex-col justify-between gap-5 overflow-y-auto">
            <div className="flex flex-col gap-5">
              <div className="flex items-start justify-between gap-3 pb-4 border-b border-outline">
                <div>
                  <span className="font-label text-label-sm text-highlight tabular-nums">
                    {selectedEvent.id}
                  </span>
                  <h2
                    id="aud-drawer-title"
                    className="font-headline text-headline-sm text-on-surface mt-0.5"
                  >
                    Audit Event Details
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {selectedEvent.utcLabel}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEvent(null)}
                  aria-label="Close event details"
                  className="text-on-surface-muted hover:text-on-surface cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>

              <div className="flex flex-col gap-2 font-body text-body-sm">
                <h3 className="font-label text-label-md text-highlight">Actor & Target</h3>
                <div className="flex justify-between py-1 border-b border-outline-subtle gap-3">
                  <span className="text-on-surface-muted">Actor</span>
                  <span className="text-on-surface text-right">
                    {selectedEvent.actor} ({selectedEvent.role})
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-outline-subtle gap-3">
                  <span className="text-on-surface-muted">Action</span>
                  <span className="text-on-surface text-right">{selectedEvent.action}</span>
                </div>
                <div className="flex justify-between py-1 border-b border-outline-subtle gap-3">
                  <span className="text-on-surface-muted">Target Resource</span>
                  <span className="text-on-surface tabular-nums text-right">
                    {selectedEvent.target}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-outline-subtle gap-3">
                  <span className="text-on-surface-muted">Outcome</span>
                  <span>{renderResultBadge(selectedEvent.result)}</span>
                </div>
                <div className="flex justify-between py-1 gap-3">
                  <span className="text-on-surface-muted">Correlation ID</span>
                  <span className="text-on-surface-muted tabular-nums text-right">
                    {selectedEvent.correlationId}
                  </span>
                </div>
              </div>

              <div className="rounded-md bg-surface border border-outline-subtle p-4 flex flex-col gap-2">
                <h3 className="font-label text-label-md text-highlight">
                  Safe Change Comparison
                </h3>
                <div className="grid grid-cols-3 gap-2 font-label text-label-sm text-on-surface-muted border-b border-outline-subtle pb-1.5">
                  <span>Field</span>
                  <span>Previous</span>
                  <span>New</span>
                </div>
                {selectedEvent.changes.map((chg, idx) => (
                  <div key={`${chg.field}-${idx}`} className="grid grid-cols-3 gap-2 font-body text-body-sm">
                    <span className="text-on-surface">{chg.field}</span>
                    <span className="text-on-surface-muted">{chg.previous}</span>
                    <span className="text-success">{chg.current}</span>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedEvent(null)}
              className="w-full px-4 py-2.5 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md cursor-pointer"
            >
              Close Inspector
            </button>
          </div>
        </div>
      )}

      {/* Export Audit Report Modal */}
      {exportModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="aud-export-title"
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="aud-export-title" className="font-headline text-headline-sm text-on-surface">
                  Export Audit Report
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted mt-1">
                  Export respects active filters ({filteredEvents.length} records) and redacts
                  sensitive fields. Export actions are recorded in audit history.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                aria-label="Close modal"
                className="text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="aud-exp-fmt" className="font-label text-label-md text-on-surface">
                Output Format
              </label>
              <select
                id="aud-exp-fmt"
                value={exportFormat}
                onChange={(e) => setExportFormat(e.target.value as AdminAuditExportFormat)}
                className="px-3.5 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
              >
                {AUDIT_EXPORT_FORMATS.map((fmt) => (
                  <option key={fmt} value={fmt}>
                    {fmt}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setExportModalOpen(false)}
                className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={exporting}
                onClick={() => void handleConfirmExport()}
                className="px-4 py-2 rounded-md bg-primary hover:bg-primary/90 text-on-primary font-label text-label-md cursor-pointer disabled:opacity-60"
              >
                {exporting ? 'Exporting...' : 'Confirm Export'}
              </button>
            </div>
          </div>
        </div>
      )}

      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
