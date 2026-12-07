import React, { useEffect, useMemo, useState } from 'react';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import { SupportModal } from '../dashboard/DashboardModals';
import { ADMIN_NAV_ITEMS, canAccessAdminDashboard } from '../../data/adminDashboardData';
import { getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  ADMIN_INSTITUTION_CATEGORIES,
  INITIAL_ADMIN_MANAGED_INSTITUTIONS,
  applyAdminInstitutionMutation,
  applyBulkAdminInstitutionAction,
  buildAdminInstitutionsCsv,
  cloneAdminManagedInstitutions,
  computeInstitutionOverviewMetrics,
  createAdminManagedInstitutionRecord,
  filterAdminManagedInstitutions,
  validateCreateInstitutionInput,
} from '../../data/institutionManagementData';
import {
  AdminInstitutionCategory,
  AdminInstitutionTabId,
  AdminInstitutionWorkspaceView,
  AdminManagedInstitutionRecord,
  AdminManagedInstitutionStatus,
  AdminNavId,
  AppRoute,
  UserSession,
} from '../../types/edvoskill';

interface InstitutionManagementPageProps {
  session: UserSession | null;
  authToken: string | null;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

const WORKSPACE_VIEW_STATES: { id: AdminInstitutionWorkspaceView; label: string }[] = [
  { id: 'default', label: 'Directory' },
  { id: 'add', label: 'Add Institution' },
  { id: 'details', label: 'Institution Details' },
  { id: 'empty', label: 'Empty' },
  { id: 'loading', label: 'Loading' },
  { id: 'error', label: 'Error' },
  { id: 'denied', label: 'Restricted' },
];

const INSTITUTION_TABS: { id: AdminInstitutionTabId; label: string }[] = [
  { id: 'all', label: 'All Institutions' },
  { id: 'Active', label: 'Active' },
  { id: 'Pending', label: 'Pending Review' },
  { id: 'Suspended', label: 'Suspended' },
  { id: 'Inactive', label: 'Inactive' },
];

type InstConfirmModalKind =
  | { kind: 'bulk-activate'; count: number }
  | { kind: 'bulk-suspend'; count: number }
  | { kind: 'approve-inst'; inst: AdminManagedInstitutionRecord }
  | { kind: 'restore-inst'; inst: AdminManagedInstitutionRecord }
  | { kind: 'suspend-inst'; inst: AdminManagedInstitutionRecord };

function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.\s+/i, '');
  const parts = cleaned.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function renderStatusChip(status: AdminManagedInstitutionStatus) {
  if (status === 'Active') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm whitespace-nowrap">
        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
          verified
        </span>
        <span>Active</span>
      </span>
    );
  }
  if (status === 'Pending') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-warning/15 text-warning font-label text-label-sm whitespace-nowrap">
        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
          pending_actions
        </span>
        <span>Pending</span>
      </span>
    );
  }
  if (status === 'Suspended') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-error/10 border border-error/25 text-error font-label text-label-sm whitespace-nowrap">
        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
          block
        </span>
        <span>Suspended</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface border border-outline text-on-surface-muted font-label text-label-sm whitespace-nowrap">
      <span>Inactive</span>
    </span>
  );
}

export const InstitutionManagementPage: React.FC<InstitutionManagementPageProps> = ({
  session,
  authToken,
  onNavigate,
  onSignOut,
}) => {
  const hasAccess = canAccessAdminDashboard(session);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);

  const [viewState, setViewState] = useState<AdminInstitutionWorkspaceView>('default');
  const [institutions, setInstitutions] = useState<AdminManagedInstitutionRecord[]>(() =>
    cloneAdminManagedInstitutions(INITIAL_ADMIN_MANAGED_INSTITUTIONS)
  );
  const [activeTab, setActiveTab] = useState<AdminInstitutionTabId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inspectedInstId, setInspectedInstId] = useState<string>('INST-108');

  // Add Institution form state
  const [newInstName, setNewInstName] = useState('Cascade Engineering College');
  const [newInstType, setNewInstType] = useState<AdminInstitutionCategory>('College');
  const [newOfficialEmail, setNewOfficialEmail] = useState('admin@cascade.edu');
  const [newLocation, setNewLocation] = useState('Seattle, United States');
  const [newAdminName, setNewAdminName] = useState('Dr. Hannah Kim');
  const [newAdminEmail, setNewAdminEmail] = useState('h.kim@cascade.edu');
  const [addFormError, setAddFormError] = useState<string | null>(null);
  const [isSubmittingInst, setIsSubmittingInst] = useState(false);

  // Confirmation Modal state
  const [confirmModal, setConfirmModal] = useState<InstConfirmModalKind | null>(null);
  const [modalReason, setModalReason] = useState('Compliance review required');
  const [modalError, setModalError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const [toast, setToast] = useState<{ message: string; icon: string } | null>(null);
  const [announcerMsg, setAnnouncerMsg] = useState('');

  const notify = (message: string, icon = 'check_circle') => {
    setToast({ message, icon });
    setAnnouncerMsg(message);
  };

  useEffect(() => {
    if (!authToken || !hasAccess) return;
    let cancelled = false;
    fetch('/api/admin/institutions', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { institutions?: AdminManagedInstitutionRecord[] } | null) => {
        if (!cancelled && Array.isArray(data?.institutions)) {
          setInstitutions(data.institutions);
        }
      })
      .catch(() => {
        // Retain seeded sample list on transient error
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, hasAccess]);

  const metrics = useMemo(() => computeInstitutionOverviewMetrics(institutions), [institutions]);

  const filteredInstitutions = useMemo(() => {
    if (viewState === 'empty') return [];
    return filterAdminManagedInstitutions(institutions, {
      activeTab,
      searchQuery,
      typeFilter,
    });
  }, [institutions, viewState, activeTab, searchQuery, typeFilter]);

  const inspectedInst = useMemo(
    () =>
      institutions.find((i) => i.id === inspectedInstId) ||
      institutions[0] ||
      INITIAL_ADMIN_MANAGED_INSTITUTIONS[0],
    [institutions, inspectedInstId]
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allVisibleSelected =
    filteredInstitutions.length > 0 &&
    filteredInstitutions.every((i) => selectedSet.has(i.id));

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
              apartment
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="font-headline text-headline-md text-on-surface">
              Administrative Access Required
            </h1>
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              {isLoggedInOtherRole
                ? `You are currently signed in as ${session?.name} (${session?.role}). Switch to an Institution Administrator account to manage institutional tenants.`
                : 'Sign in with an Institution Administrator account to review institutions, administrators, and governance settings.'}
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

  const handleSidebarNav = (navId: AdminNavId) => {
    setMobileSidebarOpen(false);
    if (navId === 'institution-management') {
      setViewState('default');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (navId === 'user-management') {
      onNavigate('/admin-users');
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
    onNavigate('/admin-dashboard');
  };

  const handleRefresh = async () => {
    if (authToken) {
      try {
        const res = await fetch('/api/admin/institutions', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { institutions?: AdminManagedInstitutionRecord[] };
          if (Array.isArray(data.institutions)) setInstitutions(data.institutions);
        }
      } catch {
        // Keep current list
      }
    }
    notify('Institution directory refreshed.');
  };

  const triggerCsvDownload = (rows: AdminManagedInstitutionRecord[], filename: string) => {
    const csv = buildAdminInstitutionsCsv(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const handleExportInstitutions = () => {
    const rows = filteredInstitutions.length > 0 ? filteredInstitutions : institutions;
    triggerCsvDownload(rows, 'edvoskill-institutions-export.csv');
    notify(`Exported ${rows.length} institution record(s) to CSV.`, 'download_done');
  };

  const handleExportSelected = () => {
    const rows = institutions.filter((i) => selectedSet.has(i.id));
    if (rows.length === 0) return;
    triggerCsvDownload(rows, 'edvoskill-selected-institutions.csv');
    notify(`Exported ${rows.length} selected institution(s) to CSV.`, 'download_done');
  };

  const handleClearFilters = () => {
    setActiveTab('all');
    setSearchQuery('');
    setTypeFilter('all');
    setViewState('default');
  };

  const handleToggleSelectInst = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visible = new Set(filteredInstitutions.map((i) => i.id));
      setSelectedIds((prev) => prev.filter((id) => !visible.has(id)));
    } else {
      const next = new Set(selectedIds);
      filteredInstitutions.forEach((i) => next.add(i.id));
      setSelectedIds(Array.from(next));
    }
  };

  const handleOpenDetails = (instId: string) => {
    setInspectedInstId(instId);
    setViewState('details');
  };

  const handleCreateInstitution = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = {
      name: newInstName,
      type: newInstType,
      officialEmail: newOfficialEmail,
      location: newLocation,
      adminName: newAdminName,
      adminEmail: newAdminEmail,
    };

    const validation = validateCreateInstitutionInput(input, institutions);
    if (!validation.valid) {
      setAddFormError(
        validation.error ||
          'Institution Name, Official Email, and Administrator Email are required.'
      );
      return;
    }

    setAddFormError(null);
    setIsSubmittingInst(true);

    let synced = false;
    if (authToken) {
      try {
        const res = await fetch('/api/admin/institutions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(input),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            institutions?: AdminManagedInstitutionRecord[];
          };
          if (Array.isArray(data.institutions)) {
            setInstitutions(data.institutions);
            synced = true;
          }
        } else {
          const errData = (await res.json().catch(() => null)) as { error?: string } | null;
          if (errData?.error) {
            setAddFormError(errData.error);
            setIsSubmittingInst(false);
            return;
          }
        }
      } catch {
        // Fallback below
      }
    }

    if (!synced) {
      const created = createAdminManagedInstitutionRecord(input, institutions, adminName);
      setInstitutions((prev) => [created, ...prev]);
    }

    setIsSubmittingInst(false);
    setViewState('default');
    notify(
      `Institution "${input.name.trim()}" registered and administrator invited.`,
      'add_business'
    );
  };

  const handleConfirmModalSubmit = async () => {
    if (!confirmModal) return;

    const requiresReason =
      confirmModal.kind === 'bulk-suspend' || confirmModal.kind === 'suspend-inst';
    if (requiresReason && !modalReason.trim()) {
      setModalError('A policy reason is required when suspending institutions.');
      return;
    }

    setModalError(null);
    setIsMutating(true);

    if (confirmModal.kind === 'bulk-activate' || confirmModal.kind === 'bulk-suspend') {
      const action = confirmModal.kind === 'bulk-activate' ? 'activate' : 'suspend';
      let synced = false;
      if (authToken) {
        try {
          const res = await fetch('/api/admin/institutions/bulk', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              institutionIds: selectedIds,
              action,
              reason: modalReason.trim(),
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              institutions?: AdminManagedInstitutionRecord[];
            };
            if (Array.isArray(data.institutions)) {
              setInstitutions(data.institutions);
              synced = true;
            }
          }
        } catch {
          // Fallback below
        }
      }

      if (!synced) {
        setInstitutions((prev) =>
          applyBulkAdminInstitutionAction(
            prev,
            selectedIds,
            action,
            modalReason.trim(),
            adminName
          )
        );
      }

      const count = selectedIds.length;
      setSelectedIds([]);
      setIsMutating(false);
      setConfirmModal(null);
      notify(
        action === 'activate'
          ? `Activated ${count} selected institution(s) and logged audit event.`
          : `Suspended ${count} selected institution(s) and logged audit event.`
      );
      return;
    }

    const targetInst = confirmModal.inst;
    const targetStatus: AdminManagedInstitutionStatus =
      confirmModal.kind === 'suspend-inst' ? 'Suspended' : 'Active';
    const body = {
      status: targetStatus,
      reason: confirmModal.kind === 'suspend-inst' ? modalReason.trim() : undefined,
    };

    let synced = false;
    if (authToken) {
      try {
        const res = await fetch(`/api/admin/institutions/${encodeURIComponent(targetInst.id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(body),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            institutions?: AdminManagedInstitutionRecord[];
          };
          if (Array.isArray(data.institutions)) {
            setInstitutions(data.institutions);
            synced = true;
          }
        }
      } catch {
        // Fallback below
      }
    }

    if (!synced) {
      setInstitutions((prev) =>
        applyAdminInstitutionMutation(prev, targetInst.id, body, adminName)
      );
    }

    setIsMutating(false);
    setConfirmModal(null);
    if (confirmModal.kind === 'approve-inst') {
      notify(`Approved institution "${targetInst.name}" and activated access.`, 'verified');
    } else if (confirmModal.kind === 'restore-inst') {
      notify(`Restored institution "${targetInst.name}" to Active status.`, 'verified');
    } else {
      notify(`Suspended "${targetInst.name}" and logged policy hold.`, 'block');
    }
  };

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
              const active = item.id === 'institution-management';
              return (
                <button
                  key={item.id}
                  type="button"
                  title={item.label}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => handleSidebarNav(item.id)}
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
              {!sidebarCollapsed && (
                <span className="whitespace-nowrap">Help &amp; Documentation</span>
              )}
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
                <p className="font-body text-body-sm text-on-surface-muted truncate">
                  Platform Admin
                </p>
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
              <nav
                aria-label="Breadcrumb"
                className="font-label text-label-md text-on-surface-muted flex items-center gap-1.5"
              >
                <button
                  type="button"
                  onClick={() => onNavigate('/admin-dashboard')}
                  className="hover:text-on-surface cursor-pointer whitespace-nowrap"
                >
                  Administration Portal
                </button>
                <span aria-hidden="true">/</span>
                <span className="text-highlight whitespace-nowrap">Institution Management</span>
              </nav>
              <p className="font-headline text-headline-sm text-on-background">
                Institution Management
              </p>
            </div>
          </div>

          <div className="relative basis-full md:basis-auto md:flex-1 max-w-none md:max-w-md order-3 md:order-2">
            <label htmlFor="im-header-search" className="sr-only">
              Global search
            </label>
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id="im-header-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (viewState !== 'default' && viewState !== 'empty') setViewState('default');
              }}
              placeholder="Search institutions by name, ID, or domain..."
              className="w-full pl-10 pr-4 py-2 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
            />
          </div>

          <div className="flex items-center gap-2.5 order-2 md:order-3 relative">
            <button
              type="button"
              aria-label="Notifications"
              onClick={() => onNavigate('/notifications')}
              className="relative inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                notifications
              </span>
              {metrics.pendingApproval > 0 && (
                <span
                  className="absolute top-2 right-2 w-2 h-2 rounded-full bg-secondary ring-2 ring-surface-card"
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
                    onNavigate('/admin-dashboard');
                  }}
                  className="text-left px-3 py-2 rounded-md text-on-surface hover:bg-surface-card font-label text-label-md cursor-pointer"
                >
                  Admin Dashboard
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onNavigate('/admin-users');
                  }}
                  className="text-left px-3 py-2 rounded-md text-on-surface hover:bg-surface-card font-label text-label-md cursor-pointer"
                >
                  User Management
                </button>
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
          id="institution-management"
          className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto"
        >
          <div aria-live="polite" className="sr-only">
            {announcerMsg}
          </div>

          {/* Workspace State Bar */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-muted">
              Workspace View:
            </span>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Preview institution management states"
            >
              {WORKSPACE_VIEW_STATES.map((item) => {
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

          {/* LOADING SKELETON */}
          {viewState === 'loading' && (
            <section
              className="flex flex-col gap-6 animate-pulse motion-reduce:animate-none"
              aria-label="Loading institutions"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[0, 1, 2, 3, 4, 5].map((k) => (
                  <div key={k} className="h-24 rounded-lg bg-surface-card border border-outline" />
                ))}
              </div>
              <div className="h-80 rounded-lg bg-surface-card border border-outline" />
            </section>
          )}

          {/* ERROR STATE */}
          {viewState === 'error' && (
            <section className="rounded-lg bg-surface-card border border-error/60 p-10 text-center flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-[40px] text-error" aria-hidden="true">
                cloud_off
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Institutions
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                Institution records could not be retrieved right now. Please retry.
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

          {/* RESTRICTED STATE */}
          {viewState === 'denied' && (
            <section className="rounded-lg bg-surface-card border border-warning/60 p-10 text-center flex flex-col items-center gap-3">
              <span className="material-symbols-outlined text-[40px] text-warning" aria-hidden="true">
                lock
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Institution Access Restricted
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                Your administrator role does not have permission to manage institutional tenants.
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
          {/* VIEW 1: INSTITUTION DIRECTORY                             */}
          {/* ========================================================= */}
          {(viewState === 'default' || viewState === 'empty') && (
            <div className="flex flex-col gap-6">
              {/* Page Header */}
              <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background text-balance">
                    Institution Management
                  </h1>
                  <p className="font-body text-body-md text-on-surface-muted text-pretty">
                    Manage educational institutions, institutional administrators, users, and academic
                    operations across EdvoSkill.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Refresh institutions"
                    onClick={handleRefresh}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      refresh
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportInstitutions}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span
                      className="material-symbols-outlined text-[18px] text-secondary"
                      aria-hidden="true"
                    >
                      download
                    </span>
                    <span>Export Institutions</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAddFormError(null);
                      setViewState('add');
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      add_business
                    </span>
                    <span>Add Institution</span>
                  </button>
                </div>
              </section>

              {/* Six Overview Metric Cards */}
              <section
                aria-label="Institution overview metrics"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex items-center justify-between">
                  <div>
                    <p className="font-label text-label-md text-on-surface-muted">
                      Total Institutions
                    </p>
                    <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
                      {metrics.totalInstitutions.toLocaleString()}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[22px] text-highlight" aria-hidden="true">
                    apartment
                  </span>
                </article>
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex items-center justify-between">
                  <div>
                    <p className="font-label text-label-md text-on-surface-muted">
                      Active Institutions
                    </p>
                    <p className="font-headline text-headline-md text-success tabular-nums mt-1">
                      {metrics.activeInstitutions.toLocaleString()}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[22px] text-success" aria-hidden="true">
                    verified
                  </span>
                </article>
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex items-center justify-between">
                  <div>
                    <p className="font-label text-label-md text-on-surface-muted">
                      Pending Approval
                    </p>
                    <p className="font-headline text-headline-md text-warning tabular-nums mt-1">
                      {metrics.pendingApproval.toLocaleString()}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[22px] text-warning" aria-hidden="true">
                    pending_actions
                  </span>
                </article>
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex items-center justify-between">
                  <div>
                    <p className="font-label text-label-md text-on-surface-muted">Suspended</p>
                    <p className="font-headline text-headline-md text-error tabular-nums mt-1">
                      {metrics.suspended.toLocaleString()}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[22px] text-error" aria-hidden="true">
                    block
                  </span>
                </article>
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex items-center justify-between">
                  <div>
                    <p className="font-label text-label-md text-on-surface-muted">
                      Associated Users
                    </p>
                    <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
                      {metrics.associatedUsers.toLocaleString()}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[22px] text-secondary" aria-hidden="true">
                    groups
                  </span>
                </article>
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex items-center justify-between">
                  <div>
                    <p className="font-label text-label-md text-on-surface-muted">
                      Institutional Courses
                    </p>
                    <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
                      {metrics.institutionalCourses.toLocaleString()}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[22px] text-primary" aria-hidden="true">
                    menu_book
                  </span>
                </article>
              </section>

              {/* Bulk Selection Toolbar */}
              {selectedIds.length > 0 && (
                <div className="rounded-md bg-surface-elevated border border-primary/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-label text-label-md text-on-surface tabular-nums">
                    {selectedIds.length} institution(s) selected
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setModalError(null);
                        setConfirmModal({ kind: 'bulk-activate', count: selectedIds.length });
                      }}
                      className="px-3 py-1.5 rounded-md bg-surface-card border border-outline text-success hover:border-success font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Activate
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setModalReason('Compliance review required');
                        setModalError(null);
                        setConfirmModal({ kind: 'bulk-suspend', count: selectedIds.length });
                      }}
                      className="px-3 py-1.5 rounded-md bg-surface-card border border-outline text-warning hover:border-warning font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Suspend
                    </button>
                    <button
                      type="button"
                      onClick={handleExportSelected}
                      className="px-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface hover:border-primary font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Export Selected
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedIds([])}
                      className="px-2.5 py-1.5 font-label text-label-sm text-on-surface-muted hover:text-on-surface whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Clear
                    </button>
                  </div>
                </div>
              )}

              {/* Directory Card */}
              <section className="rounded-lg bg-surface-card border border-outline flex flex-col">
                <div
                  className="px-4 sm:px-6 pt-4 border-b border-outline flex items-center gap-2 overflow-x-auto"
                  role="tablist"
                  aria-label="Institution status tabs"
                >
                  {INSTITUTION_TABS.map((tab) => {
                    const selected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => {
                          setActiveTab(tab.id);
                          if (viewState === 'empty') setViewState('default');
                        }}
                        className={`px-3.5 py-2.5 border-b-2 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 ${
                          selected
                            ? 'border-primary text-on-surface'
                            : 'border-transparent text-on-surface-muted hover:text-on-surface'
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>

                <div className="p-4 sm:px-6 border-b border-outline-subtle bg-surface/60 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="lg:col-span-2">
                    <label htmlFor="im-search" className="sr-only">
                      Filter institutions
                    </label>
                    <input
                      id="im-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        if (viewState === 'empty') setViewState('default');
                      }}
                      placeholder="Filter by name, ID, or domain..."
                      className="w-full px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="im-type-filter" className="sr-only">
                      Filter by type
                    </label>
                    <select
                      id="im-type-filter"
                      value={typeFilter}
                      onChange={(e) => {
                        setTypeFilter(e.target.value);
                        if (viewState === 'empty') setViewState('default');
                      }}
                      className="w-full px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                    >
                      <option value="all">Type: All</option>
                      {ADMIN_INSTITUTION_CATEGORIES.map((category) => (
                        <option key={category} value={category}>
                          {category}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="font-label text-label-md text-highlight hover:text-on-surface whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Clear Filters
                    </button>
                  </div>
                </div>

                {filteredInstitutions.length === 0 ? (
                  <div className="p-12 text-center flex flex-col items-center gap-3">
                    <span
                      className="material-symbols-outlined text-[36px] text-on-surface-muted"
                      aria-hidden="true"
                    >
                      domain_disabled
                    </span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      No Institutions Found
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Adjust your filters or register a new institution.
                    </p>
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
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
                            <th scope="col" className="py-3 px-4 w-10">
                              <input
                                type="checkbox"
                                checked={allVisibleSelected}
                                onChange={handleToggleSelectAllVisible}
                                aria-label="Select all visible institutions"
                                className="rounded text-primary cursor-pointer"
                              />
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 min-w-[220px] font-label text-label-md text-on-surface-muted"
                            >
                              Institution
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Type
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Location
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Administrator
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Users
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Courses
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Status
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-5 min-w-[130px] text-right font-label text-label-md text-on-surface-muted"
                            >
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-subtle">
                          {filteredInstitutions.map((inst) => (
                            <tr key={inst.id} className="hover:bg-surface/60 transition-colors">
                              <td className="py-3.5 px-4">
                                <input
                                  type="checkbox"
                                  checked={selectedSet.has(inst.id)}
                                  onChange={() => handleToggleSelectInst(inst.id)}
                                  aria-label={`Select ${inst.name}`}
                                  className="rounded text-primary cursor-pointer"
                                />
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-2.5">
                                  <span className="w-8 h-8 rounded-md bg-primary/20 border border-primary/40 text-highlight font-label text-label-sm inline-flex items-center justify-center shrink-0">
                                    {inst.initials}
                                  </span>
                                  <div>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenDetails(inst.id)}
                                      className="font-label text-label-md text-on-surface hover:text-highlight text-left cursor-pointer"
                                    >
                                      {inst.name}
                                    </button>
                                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                                      {inst.id} · {inst.domain}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted whitespace-nowrap">
                                {inst.type}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted">
                                {inst.location}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface">
                                {inst.adminName}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface tabular-nums">
                                {inst.usersCount.toLocaleString()}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface tabular-nums">
                                {inst.coursesCount}
                              </td>
                              <td className="py-3.5 px-4">{renderStatusChip(inst.status)}</td>
                              <td className="py-3.5 px-5 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleOpenDetails(inst.id)}
                                  className="whitespace-nowrap shrink-0 px-3 py-1.5 rounded-md bg-surface-elevated border border-outline text-on-surface hover:border-primary font-label text-label-sm cursor-pointer"
                                >
                                  Manage
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Cards */}
                    <div className="lg:hidden p-4 flex flex-col gap-3">
                      {filteredInstitutions.map((inst) => (
                        <article
                          key={inst.id}
                          className="rounded-md bg-surface border border-outline p-4 flex flex-col gap-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5">
                              <input
                                type="checkbox"
                                checked={selectedSet.has(inst.id)}
                                onChange={() => handleToggleSelectInst(inst.id)}
                                aria-label={`Select ${inst.name}`}
                                className="mt-1 rounded text-primary cursor-pointer"
                              />
                              <div>
                                <button
                                  type="button"
                                  onClick={() => handleOpenDetails(inst.id)}
                                  className="font-label text-label-lg text-on-surface hover:text-highlight text-left cursor-pointer"
                                >
                                  {inst.name}
                                </button>
                                <p className="font-body text-body-sm text-on-surface-muted">
                                  {inst.type} · {inst.location}
                                </p>
                              </div>
                            </div>
                            {renderStatusChip(inst.status)}
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-outline-subtle">
                            <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                              {inst.usersCount.toLocaleString()} users · {inst.coursesCount} courses
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenDetails(inst.id)}
                              className="px-3 py-1.5 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Manage
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  </>
                )}
              </section>
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 2: ADD INSTITUTION WORKFLOW                          */}
          {/* ========================================================= */}
          {viewState === 'add' && (
            <form
              onSubmit={handleCreateInstitution}
              aria-label="Add institution form"
              className="flex flex-col gap-6"
            >
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setViewState('default')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_back
                  </span>
                  <span>Directory</span>
                </button>
                <h1 className="font-headline text-headline-md text-on-background">
                  Add Institution
                </h1>
              </div>

              {addFormError && (
                <div
                  role="alert"
                  className="rounded-md bg-error/10 border border-error/50 px-4 py-3 text-error font-body text-body-sm"
                >
                  {addFormError}
                </div>
              )}

              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
                <div className="xl:col-span-2 flex flex-col gap-5">
                  <section className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Section A &amp; B — Institution &amp; Contact
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="ni-name" className="font-label text-label-md text-on-surface">
                          Institution Name
                        </label>
                        <input
                          id="ni-name"
                          type="text"
                          value={newInstName}
                          onChange={(e) => setNewInstName(e.target.value)}
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="ni-type" className="font-label text-label-md text-on-surface">
                          Institution Type
                        </label>
                        <select
                          id="ni-type"
                          value={newInstType}
                          onChange={(e) =>
                            setNewInstType(e.target.value as AdminInstitutionCategory)
                          }
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                        >
                          {ADMIN_INSTITUTION_CATEGORIES.map((category) => (
                            <option key={category} value={category}>
                              {category}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="ni-email" className="font-label text-label-md text-on-surface">
                          Official Email
                        </label>
                        <input
                          id="ni-email"
                          type="email"
                          value={newOfficialEmail}
                          onChange={(e) => setNewOfficialEmail(e.target.value)}
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="ni-city" className="font-label text-label-md text-on-surface">
                          City &amp; Country
                        </label>
                        <input
                          id="ni-city"
                          type="text"
                          value={newLocation}
                          onChange={(e) => setNewLocation(e.target.value)}
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                        />
                      </div>
                    </div>
                  </section>

                  <section className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Section C &amp; D — Administrator &amp; Configuration
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="ni-admin" className="font-label text-label-md text-on-surface">
                          Primary Admin Name
                        </label>
                        <input
                          id="ni-admin"
                          type="text"
                          value={newAdminName}
                          onChange={(e) => setNewAdminName(e.target.value)}
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="ni-admin-email"
                          className="font-label text-label-md text-on-surface"
                        >
                          Primary Admin Email
                        </label>
                        <input
                          id="ni-admin-email"
                          type="email"
                          value={newAdminEmail}
                          onChange={(e) => setNewAdminEmail(e.target.value)}
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                        />
                      </div>
                    </div>
                  </section>
                </div>

                <aside className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                  <div>
                    <span className="font-label text-label-sm text-highlight">Section E</span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Review &amp; Create
                    </h2>
                  </div>
                  <dl className="flex flex-col gap-2 text-body-sm border-y border-outline-subtle py-3">
                    <div className="flex justify-between gap-2">
                      <dt className="text-on-surface-muted">Institution</dt>
                      <dd className="text-on-surface text-right truncate">
                        {newInstName.trim() || '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-on-surface-muted">Type</dt>
                      <dd className="text-highlight text-right">{newInstType}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-on-surface-muted">Location</dt>
                      <dd className="text-on-surface text-right truncate">
                        {newLocation.trim() || '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-on-surface-muted">Primary Admin</dt>
                      <dd className="text-on-surface text-right truncate">
                        {newAdminName.trim() || '—'}
                      </dd>
                    </div>
                  </dl>
                  <button
                    type="submit"
                    disabled={isSubmittingInst}
                    className="w-full py-2.5 px-4 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {isSubmittingInst ? 'Creating...' : 'Create Institution'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewState('default')}
                    className="w-full py-2 px-4 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Cancel
                  </button>
                </aside>
              </div>
            </form>
          )}

          {/* ========================================================= */}
          {/* VIEW 3: INSTITUTION PROFILE & DETAILS                     */}
          {/* ========================================================= */}
          {viewState === 'details' && inspectedInst && (
            <section aria-label="Institution profile details" className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setViewState('default')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>Directory</span>
                  </button>
                  <div>
                    <h1 className="font-headline text-headline-md text-on-background">
                      {inspectedInst.name}
                    </h1>
                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      {inspectedInst.id} · {inspectedInst.type} · {inspectedInst.location}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {inspectedInst.status === 'Pending' && (
                    <button
                      type="button"
                      onClick={() => {
                        setModalError(null);
                        setConfirmModal({ kind: 'approve-inst', inst: inspectedInst });
                      }}
                      className="px-3.5 py-2 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Approve Institution
                    </button>
                  )}
                  {(inspectedInst.status === 'Suspended' ||
                    inspectedInst.status === 'Inactive') && (
                    <button
                      type="button"
                      onClick={() => {
                        setModalError(null);
                        setConfirmModal({ kind: 'restore-inst', inst: inspectedInst });
                      }}
                      className="px-3.5 py-2 rounded-md bg-surface border border-success/50 text-success hover:bg-success/10 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Restore Institution
                    </button>
                  )}
                  {(inspectedInst.status === 'Active' ||
                    inspectedInst.status === 'Pending') && (
                    <button
                      type="button"
                      onClick={() => {
                        setModalReason('Compliance review required');
                        setModalError(null);
                        setConfirmModal({ kind: 'suspend-inst', inst: inspectedInst });
                      }}
                      className="px-3.5 py-2 rounded-md bg-surface border border-warning/50 text-warning hover:bg-warning/10 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Suspend
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-lg bg-surface-card border border-outline p-5 grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="p-4 rounded-md bg-surface border border-outline-subtle flex flex-col gap-2">
                  <h2 className="font-headline text-title-md text-on-surface">
                    Overview &amp; Verification
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Contact:{' '}
                    <span className="text-on-surface">{inspectedInst.officialEmail}</span>
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Verification:{' '}
                    <span
                      className={
                        inspectedInst.status === 'Active'
                          ? 'text-success'
                          : inspectedInst.status === 'Pending'
                          ? 'text-warning'
                          : 'text-error'
                      }
                    >
                      {inspectedInst.verificationLabel}
                    </span>
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Domain: <span className="text-on-surface">{inspectedInst.domain}</span>
                  </p>
                </div>

                <div className="p-4 rounded-md bg-surface border border-outline-subtle flex flex-col gap-2">
                  <h2 className="font-headline text-title-md text-on-surface">
                    Administrators &amp; Users
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Primary Admin:{' '}
                    <span className="text-on-surface">{inspectedInst.adminName}</span>
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Admin Email:{' '}
                    <span className="text-on-surface">{inspectedInst.adminEmail}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('/admin-users')}
                    className="self-start font-label text-label-sm text-highlight hover:text-on-surface cursor-pointer tabular-nums"
                  >
                    View All Users ({inspectedInst.usersCount.toLocaleString()})
                  </button>
                </div>

                <div className="p-4 rounded-md bg-surface border border-outline-subtle flex flex-col gap-2">
                  <h2 className="font-headline text-title-md text-on-surface">
                    Courses &amp; Programs
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {inspectedInst.coursesCount} Active Courses · {inspectedInst.programsCount}{' '}
                    Programs
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Audit Trail: {inspectedInst.auditSummary}
                  </p>
                  {inspectedInst.suspendedReason && (
                    <p className="font-body text-body-sm text-error">
                      Hold Reason: {inspectedInst.suspendedReason}
                    </p>
                  )}
                </div>
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Confirmation Modal */}
      {confirmModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="im-confirm-title"
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4 shadow-2xl">
            <h2 id="im-confirm-title" className="font-headline text-headline-sm text-on-surface">
              {confirmModal.kind === 'bulk-activate'
                ? 'Activate Selected Institutions'
                : confirmModal.kind === 'bulk-suspend'
                ? 'Suspend Selected Institutions'
                : confirmModal.kind === 'approve-inst'
                ? `Approve ${confirmModal.inst.name}?`
                : confirmModal.kind === 'restore-inst'
                ? `Restore ${confirmModal.inst.name}?`
                : `Suspend ${confirmModal.inst.name}?`}
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              {confirmModal.kind === 'bulk-activate'
                ? `Activate ${confirmModal.count} selected institution(s)? Associated users and courses remain preserved and this decision is logged.`
                : confirmModal.kind === 'bulk-suspend'
                ? `Suspend ${confirmModal.count} selected institution(s)? Associated users and courses remain preserved and this decision is logged.`
                : 'Confirm this change. Associated users and courses remain preserved and this decision is logged.'}
            </p>

            {(confirmModal.kind === 'bulk-suspend' || confirmModal.kind === 'suspend-inst') && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="im-reason-input"
                  className="font-label text-label-md text-on-surface"
                >
                  Policy Reason (Required)
                </label>
                <input
                  id="im-reason-input"
                  type="text"
                  value={modalReason}
                  onChange={(e) => setModalReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                />
              </div>
            )}

            {modalError && (
              <p role="alert" className="font-body text-body-sm text-error">
                {modalError}
              </p>
            )}

            <div className="flex justify-end gap-2.5">
              <button
                type="button"
                disabled={isMutating}
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isMutating}
                onClick={handleConfirmModalSubmit}
                className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isMutating ? 'Saving...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
