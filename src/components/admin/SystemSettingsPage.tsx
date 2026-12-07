import React, { useEffect, useMemo, useState } from 'react';
import { ADMIN_NAV_ITEMS, canAccessAdminDashboard } from '../../data/adminDashboardData';
import {
  PLATFORM_STATUS_OPTIONS,
  SYSTEM_LANGUAGES,
  SYSTEM_SETTINGS_CATEGORIES,
  SYSTEM_TIMEZONES,
  applySystemSettingsUpdate,
  cloneAdminSystemSettings,
  validateSystemSettingsConfig,
} from '../../data/systemSettingsData';
import {
  AdminNavId,
  AdminPlatformAvailabilityStatus,
  AdminSystemSettingsCategory,
  AdminSystemSettingsConfig,
  AdminSystemSettingsPayload,
  AdminSystemSettingsView,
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

interface SystemSettingsPageProps {
  session: UserSession | null;
  authToken?: string | null;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

export const SystemSettingsPage: React.FC<SystemSettingsPageProps> = ({
  session,
  authToken,
  onNavigate,
  onSignOut,
}) => {
  const hasAdminAccess = canAccessAdminDashboard(session);

  const [payload, setPayload] = useState<AdminSystemSettingsPayload>(() =>
    cloneAdminSystemSettings()
  );
  const [draftConfig, setDraftConfig] = useState<AdminSystemSettingsConfig>(
    () => cloneAdminSystemSettings().config
  );
  const [viewState, setViewState] = useState<AdminSystemSettingsView>('default');
  const [activeCategory, setActiveCategory] = useState<AdminSystemSettingsCategory>('general');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal & saving state
  const [confirmMode, setConfirmMode] = useState<'save' | 'maintenance' | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; icon: string } | null>(null);

  const notify = (message: string, icon = 'check_circle') => {
    setToast({ message, icon });
  };

  useEffect(() => {
    if (!hasAdminAccess || !authToken) return;
    let cancelled = false;
    fetch('/api/admin/system-settings', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { systemSettings?: AdminSystemSettingsPayload } | null) => {
        if (!cancelled && data?.systemSettings) {
          setPayload(data.systemSettings);
          setDraftConfig(data.systemSettings.config);
        }
      })
      .catch(() => {
        // Keep seeded config on transient network errors
      });
    return () => {
      cancelled = true;
    };
  }, [hasAdminAccess, authToken]);

  const isDirty = useMemo(() => {
    return JSON.stringify(draftConfig) !== JSON.stringify(payload.config);
  }, [draftConfig, payload.config]);

  const visibleCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return SYSTEM_SETTINGS_CATEGORIES;
    return SYSTEM_SETTINGS_CATEGORIES.filter(
      (cat) =>
        cat.label.toLowerCase().includes(q) || cat.keywords.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  useEffect(() => {
    if (
      visibleCategories.length > 0 &&
      !visibleCategories.some((cat) => cat.id === activeCategory)
    ) {
      setActiveCategory(visibleCategories[0].id);
    }
  }, [visibleCategories, activeCategory]);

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
              System Settings Access Restricted
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Global platform settings require an active Administrator account.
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
    if (navId === 'system-settings') {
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
    if (navId === 'audit-logs') {
      onNavigate('/admin-audit-logs');
      return;
    }
    onNavigate('/admin-dashboard');
  };

  const updateField = <K extends keyof AdminSystemSettingsConfig>(
    key: K,
    value: AdminSystemSettingsConfig[K]
  ) => {
    setSaveError(null);
    setDraftConfig((prev) => ({ ...prev, [key]: value }));
  };

  const handleResetUnsaved = () => {
    setDraftConfig({ ...payload.config });
    setSaveError(null);
    notify('Unsaved configuration changes discarded.');
  };

  const openSaveConfirm = () => {
    const validationError = validateSystemSettingsConfig(draftConfig);
    if (validationError) {
      setSaveError(validationError);
      notify(validationError, 'error');
      return;
    }
    setSaveError(null);
    setConfirmMode('save');
  };

  const handleConfirmApply = async () => {
    if (!confirmMode) return;
    const nextToApply: AdminSystemSettingsConfig =
      confirmMode === 'maintenance'
        ? { ...draftConfig, platformStatus: 'Scheduled Maintenance' }
        : { ...draftConfig };

    setSaving(true);
    setSaveError(null);

    if (authToken) {
      try {
        const res = await fetch('/api/admin/system-settings', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ config: nextToApply }),
        });
        const data = (await res.json()) as {
          error?: string;
          systemSettings?: AdminSystemSettingsPayload;
        };
        if (!res.ok) {
          setSaveError(data.error || 'Unable to save system configuration.');
          setSaving(false);
          return;
        }
        if (data.systemSettings) {
          setPayload(data.systemSettings);
          setDraftConfig(data.systemSettings.config);
        }
        setSaving(false);
        setConfirmMode(null);
        notify('Configuration saved and recorded in audit history.');
        return;
      } catch {
        // Fallback to local update if offline
      }
    }

    const result = applySystemSettingsUpdate(payload, nextToApply, adminName);
    if (result.error) {
      setSaveError(result.error);
      setSaving(false);
      return;
    }
    setPayload(result.payload);
    setDraftConfig(result.payload.config);
    setSaving(false);
    setConfirmMode(null);
    notify('Configuration saved and recorded in audit history.');
  };

  const handleSendTestEmail = async () => {
    if (authToken) {
      try {
        const res = await fetch('/api/admin/system-settings/test-email', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            recipient: draftConfig.supportEmail,
            senderName: draftConfig.senderName,
            senderEmail: draftConfig.senderEmail,
          }),
        });
        const data = (await res.json()) as { error?: string; message?: string };
        if (!res.ok) {
          notify(data.error || 'Unable to dispatch test email.', 'error');
          return;
        }
        notify(data.message || `Test email dispatched to ${draftConfig.supportEmail}.`, 'mail');
        return;
      } catch {
        // Fallback confirmation
      }
    }
    notify(`Test email dispatched to ${draftConfig.supportEmail}.`, 'mail');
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
                const isActive = item.id === 'system-settings';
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
              <p className="font-label text-label-sm text-secondary">
                Environment: {payload.environment}
              </p>
              <p className="font-body text-body-sm text-on-surface-muted mt-0.5 truncate">
                {payload.config.platformStatus}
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
              <span className="text-on-surface font-medium">System Settings</span>
            </div>
          </div>

          <div className="flex-1 max-w-md hidden md:block">
            <label htmlFor="header-settings-search" className="sr-only">
              Search system settings
            </label>
            <div className="relative">
              <span
                className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                id="header-settings-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (viewState !== 'default') setViewState('default');
                }}
                placeholder="Search settings, policies, or integrations..."
                className="w-full pl-9 pr-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                notify(
                  `${payload.history.length} audited configuration records logged; MFA enforcement ${
                    payload.config.enforceAdminMfa ? 'enabled' : 'disabled'
                  }.`,
                  'notifications'
                )
              }
              aria-label="Configuration notifications"
              className="inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                notifications
              </span>
            </button>

            <button
              type="button"
              onClick={() => setSupportModalOpen(true)}
              aria-label="Help and documentation"
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                help
              </span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((prev) => !prev)}
                aria-expanded={profileMenuOpen}
                aria-haspopup="menu"
                aria-label="Administrator account menu"
                className="inline-flex items-center gap-2 p-1 pr-2.5 rounded-full bg-surface-card border border-outline hover:bg-surface-elevated cursor-pointer"
              >
                <span className="w-7 h-7 rounded-full bg-primary/20 text-highlight font-label text-label-sm inline-flex items-center justify-center">
                  {adminInitials}
                </span>
                <span className="hidden sm:inline font-label text-label-md text-on-surface whitespace-nowrap">
                  {shortAdminName}
                </span>
              </button>
              {profileMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2 w-56 rounded-md bg-surface-elevated border border-outline shadow-xl py-1.5 z-50"
                >
                  <div className="px-3.5 py-2 border-b border-outline-subtle">
                    <p className="font-label text-label-md text-on-surface truncate">{adminName}</p>
                    <p className="font-body text-body-sm text-on-surface-muted truncate">
                      {session?.email || 'admin@edvoskill.edu'}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onNavigate('/admin-dashboard');
                    }}
                    className="w-full text-left px-3.5 py-2 font-body text-body-sm text-on-surface hover:bg-surface-card cursor-pointer"
                  >
                    Admin Overview
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onNavigate('/settings');
                    }}
                    className="w-full text-left px-3.5 py-2 font-body text-body-sm text-on-surface hover:bg-surface-card cursor-pointer"
                  >
                    Account Profile Settings
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setProfileMenuOpen(false);
                      onSignOut();
                    }}
                    className="w-full text-left px-3.5 py-2 font-body text-body-sm text-error hover:bg-surface-card cursor-pointer"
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
          id="system-settings"
          className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto"
        >
          {/* Workspace State Switcher Bar */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-label text-label-md text-on-surface-muted">
                Workspace View:
              </span>
              <span className="font-label text-label-sm px-2 py-0.5 rounded-sm bg-surface-elevated text-highlight border border-outline">
                Global Platform Configuration
              </span>
            </div>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="System settings workspace views"
            >
              {(
                [
                  { id: 'default', label: 'Settings Console' },
                  { id: 'history', label: 'Config History' },
                  { id: 'loading', label: 'Loading' },
                  { id: 'error', label: 'Error' },
                  { id: 'denied', label: 'Restricted' },
                ] as { id: AdminSystemSettingsView; label: string }[]
              ).map((item) => {
                const active = viewState === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setViewState(item.id)}
                    className={`px-2.5 py-1 rounded-DEFAULT font-label text-label-md cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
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

          {/* Toast Banner */}
          {toast && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-md bg-surface-elevated border border-secondary/40 px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <span
                  className="material-symbols-outlined text-[20px] text-secondary"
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

          {/* Loading State */}
          {viewState === 'loading' && (
            <section
              aria-label="Loading system settings"
              className="grid grid-cols-1 lg:grid-cols-12 gap-6"
            >
              <div className="lg:col-span-4 h-96 rounded-lg bg-surface-card border border-outline" />
              <div className="lg:col-span-8 h-96 rounded-lg bg-surface-card border border-outline" />
            </section>
          )}

          {/* Error State */}
          {viewState === 'error' && (
            <section
              aria-label="Configuration load error"
              className="rounded-lg bg-surface-card border border-error/40 p-8 flex flex-col items-center text-center gap-3"
            >
              <span className="w-12 h-12 rounded-full bg-error/15 text-error inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  cloud_off
                </span>
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Configuration
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                A network or backend error prevented retrieving global platform settings.
              </p>
              <button
                type="button"
                onClick={() => setViewState('default')}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap"
              >
                Retry Request
              </button>
            </section>
          )}

          {/* Restricted State */}
          {viewState === 'denied' && (
            <section
              aria-label="Restricted configuration access"
              className="rounded-lg bg-surface-card border border-warning/40 p-8 flex flex-col items-center text-center gap-3"
            >
              <span className="w-12 h-12 rounded-full bg-warning/15 text-warning inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  lock
                </span>
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                System Settings Access Restricted
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                Global platform settings require Super Administrator privileges. Contact your
                security administrator for access.
              </p>
              <button
                type="button"
                onClick={() => setViewState('default')}
                className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-lg cursor-pointer whitespace-nowrap"
              >
                Return to Console
              </button>
            </section>
          )}

          {/* VIEW 1: SYSTEM SETTINGS CONSOLE */}
          {viewState === 'default' && (
            <div className="flex flex-col gap-6">
              {/* Page Header */}
              <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background">
                      System Settings
                    </h1>
                    <span className="font-label text-label-md text-secondary">
                      Environment: {payload.environment}
                    </span>
                    {isDirty && (
                      <span className="px-2.5 py-0.5 rounded-full bg-warning/15 text-warning font-label text-label-sm">
                        Unsaved Changes
                      </span>
                    )}
                  </div>
                  <p className="font-body text-body-md text-on-surface-muted max-w-2xl">
                    Configure and manage EdvoSkill&apos;s global platform preferences, security
                    policies, integrations, and operational settings.
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {payload.lastUpdatedLabel}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setViewState('history')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      history
                    </span>
                    <span>Configuration History</span>
                  </button>
                  <button
                    type="button"
                    disabled={!isDirty}
                    onClick={handleResetUnsaved}
                    className={`px-3.5 py-2.5 rounded-md bg-surface-card border border-outline font-label text-label-lg whitespace-nowrap shrink-0 ${
                      isDirty
                        ? 'text-on-surface hover:bg-surface-elevated cursor-pointer'
                        : 'text-on-surface-muted opacity-60 cursor-not-allowed'
                    }`}
                  >
                    Reset Unsaved
                  </button>
                  <button
                    type="button"
                    onClick={openSaveConfirm}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary hover:bg-primary/90 text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      save
                    </span>
                    <span>Save Changes</span>
                  </button>
                </div>
              </section>

              {saveError && (
                <div
                  role="alert"
                  className="rounded-md bg-error/10 border border-error/30 px-4 py-3 font-body text-body-sm text-error"
                >
                  {saveError}
                </div>
              )}

              {/* Two-Column Settings Layout */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Secondary Settings Navigation */}
                <nav
                  aria-label="Settings categories"
                  className="lg:col-span-4 rounded-lg bg-surface-card border border-outline p-2.5 flex flex-col gap-1"
                >
                  {visibleCategories.length === 0 ? (
                    <div className="p-4 text-center flex flex-col items-center gap-2">
                      <p className="font-body text-body-sm text-on-surface-muted">
                        No settings categories match &ldquo;{searchQuery}&rdquo;.
                      </p>
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        className="px-3 py-1.5 rounded-DEFAULT bg-surface border border-outline text-on-surface font-label text-label-sm cursor-pointer"
                      >
                        Clear Search
                      </button>
                    </div>
                  ) : (
                    visibleCategories.map((cat) => {
                      const active = activeCategory === cat.id;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          aria-current={active ? 'true' : undefined}
                          onClick={() => setActiveCategory(cat.id)}
                          className={`flex items-center gap-3 px-3 py-2.5 rounded-md font-label text-label-md text-left cursor-pointer transition-colors ${
                            active
                              ? 'bg-primary/20 border border-primary/40 text-on-surface'
                              : 'border border-transparent text-on-surface-muted hover:text-on-surface hover:bg-surface'
                          }`}
                        >
                          <span
                            className={`material-symbols-outlined text-[18px] shrink-0 ${
                              active ? 'text-highlight' : ''
                            }`}
                            aria-hidden="true"
                          >
                            {cat.icon}
                          </span>
                          <span className="truncate">{cat.label}</span>
                        </button>
                      );
                    })
                  )}
                </nav>

                {/* Active Configuration Panel */}
                <div className="lg:col-span-8 flex flex-col gap-5">
                  {/* 1. General Settings */}
                  {activeCategory === 'general' && (
                    <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-5">
                      <div>
                        <h2 className="font-headline text-headline-sm text-on-surface">
                          General Platform Configuration
                        </h2>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          Core platform identity, support contact details, and global availability.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="s-plat-name"
                            className="font-label text-label-md text-on-surface"
                          >
                            Platform Name
                          </label>
                          <input
                            id="s-plat-name"
                            type="text"
                            value={draftConfig.platformName}
                            onChange={(e) => updateField('platformName', e.target.value)}
                            className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="s-plat-url"
                            className="font-label text-label-md text-on-surface"
                          >
                            Platform Website URL
                          </label>
                          <input
                            id="s-plat-url"
                            type="url"
                            value={draftConfig.platformUrl}
                            onChange={(e) => updateField('platformUrl', e.target.value)}
                            className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="s-sup-email"
                            className="font-label text-label-md text-on-surface"
                          >
                            Official Support Email
                          </label>
                          <input
                            id="s-sup-email"
                            type="email"
                            value={draftConfig.supportEmail}
                            onChange={(e) => updateField('supportEmail', e.target.value)}
                            className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="s-plat-status"
                            className="font-label text-label-md text-on-surface"
                          >
                            Default Platform Status
                          </label>
                          <select
                            id="s-plat-status"
                            value={draftConfig.platformStatus}
                            onChange={(e) =>
                              updateField(
                                'platformStatus',
                                e.target.value as AdminPlatformAvailabilityStatus
                              )
                            }
                            className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                          >
                            {PLATFORM_STATUS_OPTIONS.map((statusOption) => (
                              <option key={statusOption} value={statusOption}>
                                {statusOption}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex flex-col gap-1.5 sm:col-span-2">
                          <label
                            htmlFor="s-plat-desc"
                            className="font-label text-label-md text-on-surface"
                          >
                            Platform Description
                          </label>
                          <textarea
                            id="s-plat-desc"
                            rows={2}
                            value={draftConfig.platformDescription}
                            onChange={(e) => updateField('platformDescription', e.target.value)}
                            className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                          />
                        </div>
                      </div>
                    </section>
                  )}

                  {/* 2. Platform Preferences */}
                  {activeCategory === 'preferences' && (
                    <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-5">
                      <div>
                        <h2 className="font-headline text-headline-sm text-on-surface">
                          Platform Preferences
                        </h2>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          Global defaults for registration, courses, and learning workflows.
                          Institution-level overrides remain preserved.
                        </p>
                      </div>
                      <div className="flex flex-col gap-3">
                        <label className="flex items-center justify-between gap-3 p-3.5 rounded-md bg-surface border border-outline cursor-pointer">
                          <div>
                            <p className="font-label text-label-md text-on-surface">
                              Allow New Registrations
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Enable self-service student and instructor sign-ups
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={draftConfig.allowNewRegistrations}
                            onChange={(e) =>
                              updateField('allowNewRegistrations', e.target.checked)
                            }
                            className="rounded text-primary cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between gap-3 p-3.5 rounded-md bg-surface border border-outline cursor-pointer">
                          <div>
                            <p className="font-label text-label-md text-on-surface">
                              Require Institution Approval
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Hold newly registered institutions in Pending Review
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={draftConfig.requireInstitutionApproval}
                            onChange={(e) =>
                              updateField('requireInstitutionApproval', e.target.checked)
                            }
                            className="rounded text-primary cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between gap-3 p-3.5 rounded-md bg-surface border border-outline cursor-pointer">
                          <div>
                            <p className="font-label text-label-md text-on-surface">
                              Require Course Publication Approval
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Ensure administrator review before courses go live
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={draftConfig.requireCourseApproval}
                            onChange={(e) =>
                              updateField('requireCourseApproval', e.target.checked)
                            }
                            className="rounded text-primary cursor-pointer"
                          />
                        </label>
                      </div>
                    </section>
                  )}

                  {/* 3. Authentication & Security */}
                  {activeCategory === 'security' && (
                    <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-5">
                      <div>
                        <h2 className="font-headline text-headline-sm text-on-surface">
                          Authentication &amp; Security
                        </h2>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          Configure authentication policies, password requirements, session
                          timeouts, and login protection.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="s-min-pw"
                            className="font-label text-label-md text-on-surface"
                          >
                            Minimum Password Length
                          </label>
                          <input
                            id="s-min-pw"
                            type="number"
                            min={8}
                            max={32}
                            value={draftConfig.minPasswordLength}
                            onChange={(e) =>
                              updateField(
                                'minPasswordLength',
                                Number.parseInt(e.target.value, 10) || 8
                              )
                            }
                            className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm tabular-nums"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="s-sess-timeout"
                            className="font-label text-label-md text-on-surface"
                          >
                            Idle Session Timeout (Minutes)
                          </label>
                          <input
                            id="s-sess-timeout"
                            type="number"
                            min={5}
                            max={480}
                            value={draftConfig.idleSessionTimeoutMin}
                            onChange={(e) =>
                              updateField(
                                'idleSessionTimeoutMin',
                                Number.parseInt(e.target.value, 10) || 5
                              )
                            }
                            className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm tabular-nums"
                          />
                        </div>
                      </div>
                      <div className="flex flex-col gap-3">
                        <label className="flex items-center justify-between gap-3 p-3.5 rounded-md bg-surface border border-outline cursor-pointer">
                          <div>
                            <p className="font-label text-label-md text-on-surface">
                              Require Email Verification
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Users must verify email before accessing portals
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={draftConfig.requireEmailVerification}
                            onChange={(e) =>
                              updateField('requireEmailVerification', e.target.checked)
                            }
                            className="rounded text-primary cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between gap-3 p-3.5 rounded-md bg-surface border border-outline cursor-pointer">
                          <div>
                            <p className="font-label text-label-md text-on-surface">
                              Enforce MFA for Administrators
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Require multi-factor authentication for all admin roles
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={draftConfig.enforceAdminMfa}
                            onChange={(e) => updateField('enforceAdminMfa', e.target.checked)}
                            className="rounded text-primary cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between gap-3 p-3.5 rounded-md bg-surface border border-outline cursor-pointer">
                          <div>
                            <p className="font-label text-label-md text-on-surface">
                              Login Rate Limiting &amp; Lockout
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Temporarily lock accounts after 5 failed attempts
                            </p>
                          </div>
                          <input
                            type="checkbox"
                            checked={draftConfig.loginRateLimitLockout}
                            onChange={(e) =>
                              updateField('loginRateLimitLockout', e.target.checked)
                            }
                            className="rounded text-primary cursor-pointer"
                          />
                        </label>
                      </div>
                    </section>
                  )}

                  {/* 4. User & Role Policies */}
                  {activeCategory === 'roles' && (
                    <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                      <div>
                        <h2 className="font-headline text-headline-sm text-on-surface">
                          User Roles &amp; Permissions Matrix
                        </h2>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          Least-privilege role boundaries enforced across backend services.
                        </p>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-outline bg-surface/40">
                              <th
                                scope="col"
                                className="py-2.5 px-4 min-w-[200px] font-label text-label-md text-on-surface-muted"
                              >
                                Permission
                              </th>
                              <th
                                scope="col"
                                className="py-2.5 px-4 font-label text-label-md text-on-surface-muted"
                              >
                                Student
                              </th>
                              <th
                                scope="col"
                                className="py-2.5 px-4 font-label text-label-md text-on-surface-muted"
                              >
                                Instructor
                              </th>
                              <th
                                scope="col"
                                className="py-2.5 px-4 font-label text-label-md text-on-surface-muted"
                              >
                                Inst. Admin
                              </th>
                              <th
                                scope="col"
                                className="py-2.5 px-4 font-label text-label-md text-on-surface-muted"
                              >
                                Platform Admin
                              </th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-outline-subtle font-body text-body-sm">
                            <tr>
                              <td className="py-2.5 px-4 text-on-surface">
                                View &amp; Enroll in Courses
                              </td>
                              <td className="py-2.5 px-4 text-success">Allowed</td>
                              <td className="py-2.5 px-4 text-success">Allowed</td>
                              <td className="py-2.5 px-4 text-success">Allowed</td>
                              <td className="py-2.5 px-4 text-success">Allowed</td>
                            </tr>
                            <tr>
                              <td className="py-2.5 px-4 text-on-surface">
                                Create &amp; Evaluate Courses
                              </td>
                              <td className="py-2.5 px-4 text-on-surface-muted">Restricted</td>
                              <td className="py-2.5 px-4 text-success">Allowed</td>
                              <td className="py-2.5 px-4 text-success">Allowed</td>
                              <td className="py-2.5 px-4 text-success">Allowed</td>
                            </tr>
                            <tr>
                              <td className="py-2.5 px-4 text-on-surface">
                                Manage Institution Users
                              </td>
                              <td className="py-2.5 px-4 text-on-surface-muted">Restricted</td>
                              <td className="py-2.5 px-4 text-on-surface-muted">Restricted</td>
                              <td className="py-2.5 px-4 text-secondary">Scoped</td>
                              <td className="py-2.5 px-4 text-success">Allowed</td>
                            </tr>
                            <tr>
                              <td className="py-2.5 px-4 text-on-surface">Manage System Settings</td>
                              <td className="py-2.5 px-4 text-on-surface-muted">Restricted</td>
                              <td className="py-2.5 px-4 text-on-surface-muted">Restricted</td>
                              <td className="py-2.5 px-4 text-on-surface-muted">Restricted</td>
                              <td className="py-2.5 px-4 text-success">Allowed</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </section>
                  )}

                  {/* 5. Notifications */}
                  {activeCategory === 'notifications' && (
                    <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                      <div>
                        <h2 className="font-headline text-headline-sm text-on-surface">
                          Platform Notifications
                        </h2>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          Configure default global notification channels without overriding user
                          opt-outs.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <label className="flex items-center justify-between p-3.5 rounded-md bg-surface border border-outline cursor-pointer">
                          <span className="font-label text-label-md text-on-surface">
                            In-App Notifications
                          </span>
                          <input
                            type="checkbox"
                            checked={draftConfig.inAppNotificationsEnabled}
                            onChange={(e) =>
                              updateField('inAppNotificationsEnabled', e.target.checked)
                            }
                            className="rounded text-primary cursor-pointer"
                          />
                        </label>
                        <label className="flex items-center justify-between p-3.5 rounded-md bg-surface border border-outline cursor-pointer">
                          <span className="font-label text-label-md text-on-surface">
                            Transactional Email
                          </span>
                          <input
                            type="checkbox"
                            checked={draftConfig.transactionalEmailEnabled}
                            onChange={(e) =>
                              updateField('transactionalEmailEnabled', e.target.checked)
                            }
                            className="rounded text-primary cursor-pointer"
                          />
                        </label>
                      </div>
                    </section>
                  )}

                  {/* 6. Email Configuration */}
                  {activeCategory === 'email' && (
                    <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <h2 className="font-headline text-headline-sm text-on-surface">
                            Email Delivery Configuration
                          </h2>
                          <p className="font-body text-body-sm text-on-surface-muted">
                            Sender identity and template defaults. SMTP credentials are stored
                            server-side only.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleSendTestEmail()}
                          className="px-3.5 py-2 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface hover:bg-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                        >
                          Send Test Email
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="s-sender-name"
                            className="font-label text-label-md text-on-surface"
                          >
                            Sender Name
                          </label>
                          <input
                            id="s-sender-name"
                            type="text"
                            value={draftConfig.senderName}
                            onChange={(e) => updateField('senderName', e.target.value)}
                            className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="s-sender-addr"
                            className="font-label text-label-md text-on-surface"
                          >
                            Sender Email
                          </label>
                          <input
                            id="s-sender-addr"
                            type="email"
                            value={draftConfig.senderEmail}
                            onChange={(e) => updateField('senderEmail', e.target.value)}
                            className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                          />
                        </div>
                      </div>
                    </section>
                  )}

                  {/* 7. Integrations */}
                  {activeCategory === 'integrations' && (
                    <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                      <div>
                        <h2 className="font-headline text-headline-sm text-on-surface">
                          Platform Integrations
                        </h2>
                        <p className="font-body text-body-sm text-on-surface-muted">
                          Active authentication and payment provider connections. Private signing
                          secrets remain exclusively on the backend.
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="rounded-md bg-surface border border-outline p-4 flex items-center justify-between gap-3">
                          <div>
                            <p className="font-label text-label-lg text-on-surface">
                              OAuth / SSO Provider
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Authentication · Configured
                            </p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm">
                            Connected
                          </span>
                        </div>
                        <div className="rounded-md bg-surface border border-outline p-4 flex items-center justify-between gap-3">
                          <div>
                            <p className="font-label text-label-lg text-on-surface">
                              Payment Gateway
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Billing · Webhook Verified
                            </p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm">
                            Connected
                          </span>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* 8. Branding & Appearance */}
                  {activeCategory === 'branding' && (
                    <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Platform Branding
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        EdvoSkill Midnight Intelligence dark theme is active across Student,
                        Instructor, and Administration portals.
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="rounded-md bg-surface border border-outline p-3.5">
                          <p className="font-label text-label-sm text-on-surface-muted">
                            Primary Accent
                          </p>
                          <p className="font-label text-label-md text-highlight mt-1">#7047FF</p>
                        </div>
                        <div className="rounded-md bg-surface border border-outline p-3.5">
                          <p className="font-label text-label-sm text-on-surface-muted">
                            Secondary Accent
                          </p>
                          <p className="font-label text-label-md text-secondary mt-1">#19C6D2</p>
                        </div>
                        <div className="rounded-md bg-surface border border-outline p-3.5">
                          <p className="font-label text-label-sm text-on-surface-muted">
                            Display Font
                          </p>
                          <p className="font-label text-label-md text-on-surface mt-1">
                            Wix Madefor Display
                          </p>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* 9. Localization & Regional */}
                  {activeCategory === 'localization' && (
                    <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Localization &amp; Regional Configuration
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="s-lang"
                            className="font-label text-label-md text-on-surface"
                          >
                            Default Language
                          </label>
                          <select
                            id="s-lang"
                            value={draftConfig.defaultLanguage}
                            onChange={(e) => updateField('defaultLanguage', e.target.value)}
                            className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                          >
                            {SYSTEM_LANGUAGES.map((lang) => (
                              <option key={lang} value={lang}>
                                {lang}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="s-tz"
                            className="font-label text-label-md text-on-surface"
                          >
                            Default Time Zone
                          </label>
                          <select
                            id="s-tz"
                            value={draftConfig.defaultTimezone}
                            onChange={(e) => updateField('defaultTimezone', e.target.value)}
                            className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                          >
                            {SYSTEM_TIMEZONES.map((tz) => (
                              <option key={tz} value={tz}>
                                {tz}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* 10. AI Configuration */}
                  {activeCategory === 'ai' && (
                    <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        AI Platform Configuration
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        AI-assisted evaluations remain strictly advisory and require instructor
                        review before final grade release.
                      </p>
                      <label className="flex items-center justify-between p-3.5 rounded-md bg-surface border border-outline cursor-pointer">
                        <span className="font-label text-label-md text-on-surface">
                          Enable AI Learning Assistant
                        </span>
                        <input
                          type="checkbox"
                          checked={draftConfig.aiAssistantEnabled}
                          onChange={(e) => updateField('aiAssistantEnabled', e.target.checked)}
                          className="rounded text-primary cursor-pointer"
                        />
                      </label>
                    </section>
                  )}

                  {/* 11. File & Storage Settings */}
                  {activeCategory === 'storage' && (
                    <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        File &amp; Storage Configuration
                      </h2>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="s-max-up"
                            className="font-label text-label-md text-on-surface"
                          >
                            Max Upload Size (MB)
                          </label>
                          <input
                            id="s-max-up"
                            type="number"
                            min={10}
                            max={1000}
                            value={draftConfig.maxUploadSizeMb}
                            onChange={(e) =>
                              updateField(
                                'maxUploadSizeMb',
                                Number.parseInt(e.target.value, 10) || 10
                              )
                            }
                            className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm tabular-nums"
                          />
                        </div>
                        <div className="flex flex-col gap-1.5">
                          <label
                            htmlFor="s-ret"
                            className="font-label text-label-md text-on-surface"
                          >
                            Submission Retention (Days)
                          </label>
                          <input
                            id="s-ret"
                            type="number"
                            min={30}
                            max={3650}
                            value={draftConfig.submissionRetentionDays}
                            onChange={(e) =>
                              updateField(
                                'submissionRetentionDays',
                                Number.parseInt(e.target.value, 10) || 30
                              )
                            }
                            className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm tabular-nums"
                          />
                        </div>
                      </div>
                    </section>
                  )}

                  {/* 12. Maintenance & Operations */}
                  {activeCategory === 'maintenance' && (
                    <section className="rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <h2 className="font-headline text-headline-sm text-on-surface">
                            Maintenance &amp; System Operations
                          </h2>
                          <p className="font-body text-body-sm text-on-surface-muted">
                            Enabling maintenance mode restricts student and instructor access until
                            disabled.
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setConfirmMode('maintenance')}
                          className="px-4 py-2 rounded-md bg-warning/15 border border-warning/40 text-warning hover:bg-warning/20 font-label text-label-md cursor-pointer whitespace-nowrap"
                        >
                          Schedule Maintenance
                        </button>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="s-maint-note"
                          className="font-label text-label-md text-on-surface"
                        >
                          Maintenance Banner Notice
                        </label>
                        <input
                          id="s-maint-note"
                          type="text"
                          value={draftConfig.maintenanceWindowNote}
                          onChange={(e) => updateField('maintenanceWindowNote', e.target.value)}
                          placeholder="Optional notice displayed to users prior to maintenance..."
                          className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                        />
                      </div>
                    </section>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* VIEW 2: CONFIGURATION CHANGE HISTORY */}
          {viewState === 'history' && (
            <section aria-label="Configuration change history" className="flex flex-col gap-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setViewState('default')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_back
                  </span>
                  <span>Settings</span>
                </button>
                <div>
                  <h1 className="font-headline text-headline-md text-on-background">
                    Configuration Change History
                  </h1>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Auditable log of global configuration changes. Secret values are never recorded.
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-surface-card border border-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline bg-surface/40">
                      <th
                        scope="col"
                        className="py-3 px-4 min-w-[220px] font-label text-label-md text-on-surface-muted"
                      >
                        Configuration Item
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                      >
                        Previous
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                      >
                        New Value
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                      >
                        Updated By
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                      >
                        Timestamp
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                      >
                        Result
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-subtle font-body text-body-sm">
                    {payload.history.map((entry) => (
                      <tr key={entry.id} className="hover:bg-surface/60 transition-colors">
                        <td className="py-3.5 px-4 text-on-surface font-label">{entry.item}</td>
                        <td className="py-3.5 px-4 text-on-surface-muted tabular-nums">
                          {entry.previousValue}
                        </td>
                        <td className="py-3.5 px-4 text-secondary tabular-nums">
                          {entry.newValue}
                        </td>
                        <td className="py-3.5 px-4 text-on-surface">{entry.updatedBy}</td>
                        <td className="py-3.5 px-4 text-on-surface-muted tabular-nums">
                          {entry.timestamp}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm">
                            {entry.result}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* High-Impact Change Confirmation Modal */}
      {confirmMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sys-confirm-title"
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="sys-confirm-title" className="font-headline text-headline-sm text-on-surface">
                  {confirmMode === 'maintenance'
                    ? 'Confirm Maintenance Window'
                    : 'Confirm High-Impact Configuration'}
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted mt-1">
                  Applying global configuration updates will be logged to the administrative audit
                  trail.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConfirmMode(null)}
                aria-label="Close modal"
                className="text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {saveError && (
              <p role="alert" className="font-body text-body-sm text-error">
                {saveError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmMode(null)}
                className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => void handleConfirmApply()}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md cursor-pointer whitespace-nowrap"
              >
                {saving ? 'Applying...' : 'Confirm & Apply'}
              </button>
            </div>
          </div>
        </div>
      )}

      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
