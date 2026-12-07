import React, { useEffect, useMemo, useState } from 'react';
import { AuthBrandLogo } from '../auth/AuthShowcasePanel';
import { SupportModal } from '../dashboard/DashboardModals';
import { ADMIN_NAV_ITEMS, canAccessAdminDashboard } from '../../data/adminDashboardData';
import { getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  ADMIN_MANAGED_USER_ROLES,
  ADMIN_USER_INSTITUTIONS,
  INITIAL_ADMIN_MANAGED_USERS,
  applyAdminUserMutation,
  applyBulkAdminUserAction,
  buildAdminUsersCsv,
  cloneAdminManagedUsers,
  computeUserOverviewMetrics,
  createAdminManagedUserRecord,
  filterAdminManagedUsers,
  validateCreateAdminUserInput,
} from '../../data/userManagementData';
import {
  AdminManagedUserRecord,
  AdminManagedUserRole,
  AdminManagedUserStatus,
  AdminNavId,
  AdminUserTabId,
  AdminUserWorkspaceView,
  AppRoute,
  UserSession,
} from '../../types/edvoskill';

interface UserManagementPageProps {
  session: UserSession | null;
  authToken: string | null;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

const WORKSPACE_VIEW_STATES: { id: AdminUserWorkspaceView; label: string }[] = [
  { id: 'default', label: 'Directory' },
  { id: 'add', label: 'Add User' },
  { id: 'profile', label: 'User Profile' },
  { id: 'empty', label: 'Empty' },
  { id: 'loading', label: 'Loading' },
  { id: 'error', label: 'Error' },
  { id: 'denied', label: 'Restricted' },
];

const USER_TABS: { id: AdminUserTabId; label: string }[] = [
  { id: 'all', label: 'All Users' },
  { id: 'Student', label: 'Students' },
  { id: 'Instructor', label: 'Instructors' },
  { id: 'Institution Admin', label: 'Institution Admins' },
  { id: 'Platform Admin', label: 'Platform Admins' },
  { id: 'Pending', label: 'Pending Verification' },
];

const PAGE_SIZE = 6;

type ConfirmModalKind =
  | { kind: 'bulk-activate'; count: number }
  | { kind: 'bulk-suspend'; count: number }
  | { kind: 'change-role'; user: AdminManagedUserRecord }
  | { kind: 'suspend-user'; user: AdminManagedUserRecord }
  | { kind: 'activate-user'; user: AdminManagedUserRecord };

function getInitials(name: string): string {
  const cleaned = name.replace(/^Dr\.\s+/i, '');
  const parts = cleaned.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'MV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function renderStatusChip(status: AdminManagedUserStatus) {
  if (status === 'Active') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm whitespace-nowrap">
        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
          check_circle
        </span>
        <span>Active</span>
      </span>
    );
  }
  if (status === 'Suspended') {
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-warning/15 text-warning font-label text-label-sm whitespace-nowrap">
        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
          pause_circle
        </span>
        <span>Suspended</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-surface border border-outline text-on-surface-muted font-label text-label-sm whitespace-nowrap">
      <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
        schedule
      </span>
      <span>Inactive</span>
    </span>
  );
}

export const UserManagementPage: React.FC<UserManagementPageProps> = ({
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

  const [viewState, setViewState] = useState<AdminUserWorkspaceView>('default');
  const [users, setUsers] = useState<AdminManagedUserRecord[]>(() =>
    cloneAdminManagedUsers(INITIAL_ADMIN_MANAGED_USERS)
  );
  const [activeTab, setActiveTab] = useState<AdminUserTabId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [institutionFilter, setInstitutionFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [inspectedUserId, setInspectedUserId] = useState<string>('USR-2041');

  // Add User form state
  const [newName, setNewName] = useState('Jordan Ellis');
  const [newEmail, setNewEmail] = useState('jordan.ellis@pacifictech.edu');
  const [newRole, setNewRole] = useState<AdminManagedUserRole>('Instructor');
  const [newInstitution, setNewInstitution] = useState('Pacific Tech Institute');
  const [newSendInvite, setNewSendInvite] = useState(true);
  const [addFormError, setAddFormError] = useState<string | null>(null);
  const [isSubmittingUser, setIsSubmittingUser] = useState(false);

  // Confirmation modal state
  const [confirmModal, setConfirmModal] = useState<ConfirmModalKind | null>(null);
  const [modalRole, setModalRole] = useState<AdminManagedUserRole>('Instructor');
  const [modalReason, setModalReason] = useState('Policy review requested');
  const [modalError, setModalError] = useState<string | null>(null);
  const [isApplyingMutation, setIsApplyingMutation] = useState(false);

  const [toast, setToast] = useState<{ message: string; icon: string } | null>(null);
  const [announcerMsg, setAnnouncerMsg] = useState('');

  const notify = (message: string, icon = 'check_circle') => {
    setToast({ message, icon });
    setAnnouncerMsg(message);
  };

  useEffect(() => {
    if (!authToken || !hasAccess) return;
    let cancelled = false;
    fetch('/api/admin/users', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { users?: AdminManagedUserRecord[] } | null) => {
        if (!cancelled && Array.isArray(data?.users)) {
          setUsers(data.users);
        }
      })
      .catch(() => {
        // Keep seeded directory if backend fetch fails transiently
      });
    return () => {
      cancelled = true;
    };
  }, [authToken, hasAccess]);

  const metrics = useMemo(() => computeUserOverviewMetrics(users), [users]);

  const institutionOptions = useMemo(() => {
    const set = new Set(ADMIN_USER_INSTITUTIONS);
    users.forEach((u) => set.add(u.institution));
    return Array.from(set);
  }, [users]);

  const filteredUsers = useMemo(() => {
    if (viewState === 'empty') return [];
    return filterAdminManagedUsers(users, {
      activeTab,
      searchQuery,
      institutionFilter,
      statusFilter,
    });
  }, [users, viewState, activeTab, searchQuery, institutionFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredUsers.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pagedUsers = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredUsers.slice(start, start + PAGE_SIZE);
  }, [filteredUsers, safePage]);

  const inspectedUser = useMemo(
    () => users.find((u) => u.id === inspectedUserId) || users[0] || INITIAL_ADMIN_MANAGED_USERS[0],
    [users, inspectedUserId]
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allVisibleSelected =
    pagedUsers.length > 0 && pagedUsers.every((u) => selectedSet.has(u.id));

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
              manage_accounts
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="font-headline text-headline-md text-on-surface">
              Administrative Access Required
            </h1>
            <p className="font-body text-body-md text-on-surface-muted text-pretty">
              {isLoggedInOtherRole
                ? `You are currently signed in as ${session?.name} (${session?.role}). Switch to an Institution Administrator account to manage platform users.`
                : 'Sign in with an Institution Administrator account to manage users, roles, and access permissions.'}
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
    if (navId === 'user-management') {
      setViewState('default');
      window.scrollTo({ top: 0, behavior: 'smooth' });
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
    onNavigate('/admin-dashboard');
  };

  const handleRefreshUsers = async () => {
    if (authToken) {
      try {
        const res = await fetch('/api/admin/users', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { users?: AdminManagedUserRecord[] };
          if (Array.isArray(data.users)) setUsers(data.users);
        }
      } catch {
        // Keep current list on transient error
      }
    }
    notify('User directory refreshed.');
  };

  const triggerCsvDownload = (rows: AdminManagedUserRecord[], filename: string) => {
    const csv = buildAdminUsersCsv(rows);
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

  const handleExportUsers = () => {
    const rows = filteredUsers.length > 0 ? filteredUsers : users;
    triggerCsvDownload(rows, 'edvoskill-users-export.csv');
    notify(`Exported ${rows.length} user record(s) to CSV.`, 'download_done');
  };

  const handleExportSelected = () => {
    const rows = users.filter((u) => selectedSet.has(u.id));
    if (rows.length === 0) return;
    triggerCsvDownload(rows, 'edvoskill-selected-users.csv');
    notify(`Exported ${rows.length} selected user(s) to CSV.`, 'download_done');
  };

  const handleClearFilters = () => {
    setActiveTab('all');
    setSearchQuery('');
    setInstitutionFilter('all');
    setStatusFilter('all');
    setCurrentPage(1);
    setViewState('default');
  };

  const handleToggleSelectUser = (userId: string) => {
    setSelectedIds((prev) =>
      prev.includes(userId) ? prev.filter((id) => id !== userId) : [...prev, userId]
    );
  };

  const handleToggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleIds = new Set(pagedUsers.map((u) => u.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      const next = new Set(selectedIds);
      pagedUsers.forEach((u) => next.add(u.id));
      setSelectedIds(Array.from(next));
    }
  };

  const handleOpenProfile = (userId: string) => {
    setInspectedUserId(userId);
    setViewState('profile');
  };

  const handleCreateUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const input = {
      name: newName,
      email: newEmail,
      role: newRole,
      institution: newInstitution,
      sendInvite: newSendInvite,
    };

    const validation = validateCreateAdminUserInput(input, users);
    if (!validation.valid) {
      setAddFormError(validation.error || 'Full Name and a valid Email Address are required.');
      return;
    }

    setAddFormError(null);
    setIsSubmittingUser(true);

    let synced = false;
    if (authToken) {
      try {
        const res = await fetch('/api/admin/users', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(input),
        });
        if (res.ok) {
          const data = (await res.json()) as { users?: AdminManagedUserRecord[] };
          if (Array.isArray(data.users)) {
            setUsers(data.users);
            synced = true;
          }
        } else {
          const errData = (await res.json().catch(() => null)) as { error?: string } | null;
          if (errData?.error) {
            setAddFormError(errData.error);
            setIsSubmittingUser(false);
            return;
          }
        }
      } catch {
        // Fallback to local update if server unreachable
      }
    }

    if (!synced) {
      const created = createAdminManagedUserRecord(input, users, adminName);
      setUsers((prev) => [created, ...prev]);
    }

    setIsSubmittingUser(false);
    setCurrentPage(1);
    setViewState('default');
    notify(
      newSendInvite
        ? `User account created and invitation sent to ${input.email.trim().toLowerCase()}.`
        : `User account created for ${input.name.trim()}.`,
      'person_add'
    );
  };

  const handleVerifyUserEmail = async (user: AdminManagedUserRecord) => {
    if (user.verification === 'Verified') return;
    let synced = false;
    if (authToken) {
      try {
        const res = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({ verification: 'Verified', status: 'Active' }),
        });
        if (res.ok) {
          const data = (await res.json()) as { users?: AdminManagedUserRecord[] };
          if (Array.isArray(data.users)) {
            setUsers(data.users);
            synced = true;
          }
        }
      } catch {
        // Fallback below
      }
    }

    if (!synced) {
      setUsers((prev) =>
        applyAdminUserMutation(
          prev,
          user.id,
          { verification: 'Verified', status: 'Active' },
          adminName
        )
      );
    }
    notify(`Verified and activated account for ${user.name}.`, 'verified_user');
  };

  const handleConfirmModalSubmit = async () => {
    if (!confirmModal) return;
    const requiresReason =
      confirmModal.kind === 'bulk-suspend' || confirmModal.kind === 'suspend-user';
    if (requiresReason && !modalReason.trim()) {
      setModalError('A policy reason is required when suspending accounts.');
      return;
    }

    setModalError(null);
    setIsApplyingMutation(true);

    if (confirmModal.kind === 'bulk-activate' || confirmModal.kind === 'bulk-suspend') {
      const action = confirmModal.kind === 'bulk-activate' ? 'activate' : 'suspend';
      let synced = false;
      if (authToken) {
        try {
          const res = await fetch('/api/admin/users/bulk', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              userIds: selectedIds,
              action,
              reason: modalReason.trim(),
            }),
          });
          if (res.ok) {
            const data = (await res.json()) as { users?: AdminManagedUserRecord[] };
            if (Array.isArray(data.users)) {
              setUsers(data.users);
              synced = true;
            }
          }
        } catch {
          // Fallback below
        }
      }

      if (!synced) {
        setUsers((prev) =>
          applyBulkAdminUserAction(prev, selectedIds, action, modalReason.trim(), adminName)
        );
      }

      const count = selectedIds.length;
      setSelectedIds([]);
      setIsApplyingMutation(false);
      setConfirmModal(null);
      notify(
        action === 'activate'
          ? `Activated ${count} selected account(s) and logged audit event.`
          : `Suspended ${count} selected account(s) and logged audit event.`
      );
      return;
    }

    const targetUser = confirmModal.user;
    const payloadBody =
      confirmModal.kind === 'change-role'
        ? { role: modalRole }
        : confirmModal.kind === 'suspend-user'
        ? { status: 'Suspended' as AdminManagedUserStatus, reason: modalReason.trim() }
        : { status: 'Active' as AdminManagedUserStatus, verification: 'Verified' as const };

    let synced = false;
    if (authToken) {
      try {
        const res = await fetch(`/api/admin/users/${encodeURIComponent(targetUser.id)}`, {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(payloadBody),
        });
        if (res.ok) {
          const data = (await res.json()) as { users?: AdminManagedUserRecord[] };
          if (Array.isArray(data.users)) {
            setUsers(data.users);
            synced = true;
          }
        }
      } catch {
        // Fallback below
      }
    }

    if (!synced) {
      setUsers((prev) => applyAdminUserMutation(prev, targetUser.id, payloadBody, adminName));
    }

    setIsApplyingMutation(false);
    setConfirmModal(null);
    if (confirmModal.kind === 'change-role') {
      notify(`Updated role for ${targetUser.name} to ${modalRole}.`, 'manage_accounts');
    } else if (confirmModal.kind === 'suspend-user') {
      notify(`Suspended ${targetUser.name} and recorded policy reason.`, 'pause_circle');
    } else {
      notify(`Restored active access for ${targetUser.name}.`, 'verified_user');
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
              const active = item.id === 'user-management';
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
                <span className="text-highlight whitespace-nowrap">User Management</span>
              </nav>
              <p className="font-headline text-headline-sm text-on-background">User Management</p>
            </div>
          </div>

          <div className="relative basis-full md:basis-auto md:flex-1 max-w-none md:max-w-md order-3 md:order-2">
            <label htmlFor="um-header-search" className="sr-only">
              Global search
            </label>
            <span
              className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            >
              search
            </span>
            <input
              id="um-header-search"
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
                if (viewState !== 'default' && viewState !== 'empty') setViewState('default');
              }}
              placeholder="Search by name, email, or user ID..."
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
              {metrics.pendingVerification > 0 && (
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
          id="user-management"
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
              aria-label="Preview user management states"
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
              aria-label="Loading users"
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
                Unable to Load User Directory
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                User account records could not be retrieved right now. Please retry.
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
                User Access Restricted
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                Your administrator role does not have permission to manage platform user accounts.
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
          {/* VIEW 1: USER DIRECTORY                                    */}
          {/* ========================================================= */}
          {(viewState === 'default' || viewState === 'empty') && (
            <div className="flex flex-col gap-6">
              {/* Page Header */}
              <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background text-balance">
                    User Management
                  </h1>
                  <p className="font-body text-body-md text-on-surface-muted text-pretty">
                    Manage platform users, account statuses, roles, and access permissions from one
                    centralized workspace.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    aria-label="Refresh users"
                    onClick={handleRefreshUsers}
                    className="inline-flex items-center justify-center w-10 h-10 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      refresh
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportUsers}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span
                      className="material-symbols-outlined text-[18px] text-secondary"
                      aria-hidden="true"
                    >
                      download
                    </span>
                    <span>Export Users</span>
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
                      person_add
                    </span>
                    <span>Add New User</span>
                  </button>
                </div>
              </section>

              {/* Six Overview Metric Cards */}
              <section
                aria-label="User overview metrics"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex items-center justify-between">
                  <div>
                    <p className="font-label text-label-md text-on-surface-muted">Total Users</p>
                    <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
                      {metrics.totalUsers.toLocaleString()}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[22px] text-highlight" aria-hidden="true">
                    group
                  </span>
                </article>
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex items-center justify-between">
                  <div>
                    <p className="font-label text-label-md text-on-surface-muted">Students</p>
                    <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
                      {metrics.students.toLocaleString()}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[22px] text-primary" aria-hidden="true">
                    school
                  </span>
                </article>
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex items-center justify-between">
                  <div>
                    <p className="font-label text-label-md text-on-surface-muted">Instructors</p>
                    <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
                      {metrics.instructors.toLocaleString()}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[22px] text-secondary" aria-hidden="true">
                    cast_for_education
                  </span>
                </article>
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex items-center justify-between">
                  <div>
                    <p className="font-label text-label-md text-on-surface-muted">
                      Institution Admins
                    </p>
                    <p className="font-headline text-headline-md text-on-surface tabular-nums mt-1">
                      {metrics.institutionAdmins.toLocaleString()}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[22px] text-highlight" aria-hidden="true">
                    apartment
                  </span>
                </article>
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex items-center justify-between">
                  <div>
                    <p className="font-label text-label-md text-on-surface-muted">Active Users</p>
                    <p className="font-headline text-headline-md text-success tabular-nums mt-1">
                      {metrics.activeUsers.toLocaleString()}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[22px] text-success" aria-hidden="true">
                    verified_user
                  </span>
                </article>
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex items-center justify-between">
                  <div>
                    <p className="font-label text-label-md text-on-surface-muted">
                      Pending Verification
                    </p>
                    <p className="font-headline text-headline-md text-warning tabular-nums mt-1">
                      {metrics.pendingVerification.toLocaleString()}
                    </p>
                  </div>
                  <span className="material-symbols-outlined text-[22px] text-warning" aria-hidden="true">
                    mark_email_unread
                  </span>
                </article>
              </section>

              {/* Bulk Selection Toolbar */}
              {selectedIds.length > 0 && (
                <div className="rounded-md bg-surface-elevated border border-primary/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <span className="font-label text-label-md text-on-surface tabular-nums">
                    {selectedIds.length} user(s) selected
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
                        setModalReason('Policy review requested');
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

              {/* User Directory Card */}
              <section className="rounded-lg bg-surface-card border border-outline flex flex-col">
                {/* Category Tabs */}
                <div
                  className="px-4 sm:px-6 pt-4 border-b border-outline flex items-center gap-2 overflow-x-auto"
                  role="tablist"
                  aria-label="User category tabs"
                >
                  {USER_TABS.map((tab) => {
                    const selected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => {
                          setActiveTab(tab.id);
                          setCurrentPage(1);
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

                {/* Search & Filters */}
                <div className="p-4 sm:px-6 border-b border-outline-subtle bg-surface/60 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  <div className="lg:col-span-2">
                    <label htmlFor="um-search" className="sr-only">
                      Filter users
                    </label>
                    <input
                      id="um-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        setCurrentPage(1);
                        if (viewState === 'empty') setViewState('default');
                      }}
                      placeholder="Filter by name, email, or ID..."
                      className="w-full px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="um-inst-filter" className="sr-only">
                      Filter by institution
                    </label>
                    <select
                      id="um-inst-filter"
                      value={institutionFilter}
                      onChange={(e) => {
                        setInstitutionFilter(e.target.value);
                        setCurrentPage(1);
                        if (viewState === 'empty') setViewState('default');
                      }}
                      className="w-full px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                    >
                      <option value="all">Institution: All</option>
                      {institutionOptions.map((inst) => (
                        <option key={inst} value={inst}>
                          {inst}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="um-status-filter" className="sr-only">
                      Filter by status
                    </label>
                    <select
                      id="um-status-filter"
                      value={statusFilter}
                      onChange={(e) => {
                        setStatusFilter(e.target.value);
                        setCurrentPage(1);
                        if (viewState === 'empty') setViewState('default');
                      }}
                      className="w-full px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                    >
                      <option value="all">Status: All</option>
                      <option value="Active">Active</option>
                      <option value="Suspended">Suspended</option>
                      <option value="Inactive">Inactive</option>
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

                {/* Empty State */}
                {pagedUsers.length === 0 ? (
                  <div className="p-12 text-center flex flex-col items-center gap-3">
                    <span
                      className="material-symbols-outlined text-[36px] text-on-surface-muted"
                      aria-hidden="true"
                    >
                      person_search
                    </span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      No Matching Users
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Adjust your search or role filters to view accounts.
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
                                aria-label="Select all visible users"
                                className="rounded text-primary cursor-pointer"
                              />
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 min-w-[210px] font-label text-label-md text-on-surface-muted"
                            >
                              User
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              User ID
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Role
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Institution
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Verification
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
                          {pagedUsers.map((user) => (
                            <tr key={user.id} className="hover:bg-surface/60 transition-colors">
                              <td className="py-3.5 px-4">
                                <input
                                  type="checkbox"
                                  checked={selectedSet.has(user.id)}
                                  onChange={() => handleToggleSelectUser(user.id)}
                                  aria-label={`Select ${user.name}`}
                                  className="rounded text-primary cursor-pointer"
                                />
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-2.5">
                                  <span className="w-8 h-8 rounded-full bg-primary/20 border border-primary/40 text-highlight font-label text-label-sm inline-flex items-center justify-center shrink-0">
                                    {user.initials}
                                  </span>
                                  <div>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenProfile(user.id)}
                                      className="font-label text-label-md text-on-surface hover:text-highlight text-left cursor-pointer"
                                    >
                                      {user.name}
                                    </button>
                                    <p className="font-body text-body-sm text-on-surface-muted">
                                      {user.email}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-mono text-body-sm text-on-surface-muted tabular-nums whitespace-nowrap">
                                {user.id}
                              </td>
                              <td className="py-3.5 px-4 font-label text-label-sm text-highlight whitespace-nowrap">
                                {user.role}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted">
                                {user.institution}
                              </td>
                              <td
                                className={`py-3.5 px-4 font-label text-label-sm whitespace-nowrap ${
                                  user.verification === 'Verified'
                                    ? 'text-secondary'
                                    : 'text-warning'
                                }`}
                              >
                                {user.verification}
                              </td>
                              <td className="py-3.5 px-4">{renderStatusChip(user.status)}</td>
                              <td className="py-3.5 px-5 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleOpenProfile(user.id)}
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
                      {pagedUsers.map((user) => (
                        <article
                          key={user.id}
                          className="rounded-md bg-surface border border-outline p-4 flex flex-col gap-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5">
                              <input
                                type="checkbox"
                                checked={selectedSet.has(user.id)}
                                onChange={() => handleToggleSelectUser(user.id)}
                                aria-label={`Select ${user.name}`}
                                className="mt-1 rounded text-primary cursor-pointer"
                              />
                              <div>
                                <button
                                  type="button"
                                  onClick={() => handleOpenProfile(user.id)}
                                  className="font-label text-label-lg text-on-surface hover:text-highlight text-left cursor-pointer"
                                >
                                  {user.name}
                                </button>
                                <p className="font-body text-body-sm text-on-surface-muted">
                                  {user.email}
                                </p>
                              </div>
                            </div>
                            {renderStatusChip(user.status)}
                          </div>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline-subtle">
                            <div className="font-body text-body-sm text-on-surface-muted flex items-center gap-2">
                              <span className="font-label text-label-sm text-highlight">
                                {user.role}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="tabular-nums">{user.id}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleOpenProfile(user.id)}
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

                {/* Pagination Footer */}
                <div className="p-4 sm:px-6 border-t border-outline-subtle flex flex-wrap items-center justify-between gap-3">
                  <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Showing {filteredUsers.length} of {metrics.totalUsers.toLocaleString()} users
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface disabled:opacity-50 font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    <span className="font-label text-label-sm text-on-surface tabular-nums px-2">
                      Page {safePage} of {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="px-3 py-1.5 rounded-md bg-surface border border-outline text-on-surface hover:border-primary disabled:opacity-50 font-label text-label-sm whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* ========================================================= */}
          {/* VIEW 2: ADD NEW USER WORKFLOW                             */}
          {/* ========================================================= */}
          {viewState === 'add' && (
            <form
              onSubmit={handleCreateUserSubmit}
              aria-label="Add new user form"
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
                  <span>Back to Users</span>
                </button>
                <h1 className="font-headline text-headline-md text-on-background">Add New User</h1>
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
                      Section A — Basic Information
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="nu-name" className="font-label text-label-md text-on-surface">
                          Full Name
                        </label>
                        <input
                          id="nu-name"
                          type="text"
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="nu-email" className="font-label text-label-md text-on-surface">
                          Email Address
                        </label>
                        <input
                          id="nu-email"
                          type="email"
                          value={newEmail}
                          onChange={(e) => setNewEmail(e.target.value)}
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                        />
                      </div>
                    </div>
                  </section>

                  <section className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Section B — Role Assignment
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="nu-role" className="font-label text-label-md text-on-surface">
                          Select Role
                        </label>
                        <select
                          id="nu-role"
                          value={newRole}
                          onChange={(e) => setNewRole(e.target.value as AdminManagedUserRole)}
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                        >
                          {ADMIN_MANAGED_USER_ROLES.map((role) => (
                            <option key={role} value={role}>
                              {role}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="nu-inst" className="font-label text-label-md text-on-surface">
                          Institution
                        </label>
                        <select
                          id="nu-inst"
                          value={newInstitution}
                          onChange={(e) => setNewInstitution(e.target.value)}
                          className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                        >
                          {institutionOptions.map((inst) => (
                            <option key={inst} value={inst}>
                              {inst}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </section>

                  <section className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-3">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Section C — Account Configuration
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Users receive a secure email verification and password-setup invitation.
                      Administrators never set or view raw passwords.
                    </p>
                    <label className="flex items-center justify-between p-3 rounded-md bg-surface border border-outline cursor-pointer gap-3">
                      <span className="font-label text-label-md text-on-surface">
                        Send Account Invitation Email Immediately
                      </span>
                      <input
                        type="checkbox"
                        checked={newSendInvite}
                        onChange={(e) => setNewSendInvite(e.target.checked)}
                        className="rounded text-primary cursor-pointer"
                      />
                    </label>
                  </section>
                </div>

                <aside className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                  <div>
                    <span className="font-label text-label-sm text-highlight">Section D</span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Review &amp; Create
                    </h2>
                  </div>
                  <dl className="flex flex-col gap-2 text-body-sm border-y border-outline-subtle py-3">
                    <div className="flex justify-between gap-2">
                      <dt className="text-on-surface-muted">Name</dt>
                      <dd className="text-on-surface text-right truncate">
                        {newName.trim() || '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-on-surface-muted">Email</dt>
                      <dd className="text-on-surface text-right truncate">
                        {newEmail.trim() || '—'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-on-surface-muted">Role</dt>
                      <dd className="text-highlight text-right">{newRole}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-on-surface-muted">Institution</dt>
                      <dd className="text-on-surface text-right truncate">{newInstitution}</dd>
                    </div>
                  </dl>
                  <button
                    type="submit"
                    disabled={isSubmittingUser}
                    className="w-full py-2.5 px-4 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {isSubmittingUser ? 'Creating User...' : 'Create User & Send Invite'}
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
          {/* VIEW 3: USER PROFILE & ROLE DETAILS                       */}
          {/* ========================================================= */}
          {viewState === 'profile' && inspectedUser && (
            <section aria-label="User profile details" className="flex flex-col gap-6">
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
                      {inspectedUser.name}
                    </h1>
                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      {inspectedUser.email} · {inspectedUser.id} · {inspectedUser.role}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {inspectedUser.verification === 'Pending' && (
                    <button
                      type="button"
                      onClick={() => handleVerifyUserEmail(inspectedUser)}
                      className="px-3.5 py-2 rounded-md bg-secondary/15 border border-secondary/50 text-secondary font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Verify Email
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setModalRole(inspectedUser.role);
                      setModalError(null);
                      setConfirmModal({ kind: 'change-role', user: inspectedUser });
                    }}
                    className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Change Role
                  </button>
                  {inspectedUser.status === 'Suspended' || inspectedUser.status === 'Inactive' ? (
                    <button
                      type="button"
                      onClick={() => {
                        setModalError(null);
                        setConfirmModal({ kind: 'activate-user', user: inspectedUser });
                      }}
                      className="px-3.5 py-2 rounded-md bg-surface border border-success/50 text-success hover:bg-success/10 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Restore Account
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setModalReason('Policy review requested');
                        setModalError(null);
                        setConfirmModal({ kind: 'suspend-user', user: inspectedUser });
                      }}
                      className="px-3.5 py-2 rounded-md bg-surface border border-warning/50 text-warning hover:bg-warning/10 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Suspend Account
                    </button>
                  )}
                </div>
              </div>

              <div className="rounded-lg bg-surface-card border border-outline p-5 grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="p-4 rounded-md bg-surface border border-outline-subtle flex flex-col gap-2">
                  <h2 className="font-headline text-title-md text-on-surface">Account Overview</h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Institution:{' '}
                    <span className="text-on-surface">{inspectedUser.institution}</span>
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Verification:{' '}
                    <span
                      className={
                        inspectedUser.verification === 'Verified' ? 'text-success' : 'text-warning'
                      }
                    >
                      {inspectedUser.verification}
                    </span>
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Status:{' '}
                    <span
                      className={
                        inspectedUser.status === 'Active'
                          ? 'text-success'
                          : inspectedUser.status === 'Suspended'
                          ? 'text-warning'
                          : 'text-on-surface'
                      }
                    >
                      {inspectedUser.status}
                    </span>
                  </p>
                </div>

                <div className="p-4 rounded-md bg-surface border border-outline-subtle flex flex-col gap-2">
                  <h2 className="font-headline text-title-md text-on-surface">
                    Role &amp; Permissions
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Assigned Role: <span className="text-highlight">{inspectedUser.role}</span>
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Scope: <span className="text-on-surface">{inspectedUser.scopeSummary}</span>
                  </p>
                  {inspectedUser.suspendedReason && (
                    <p className="font-body text-body-sm text-warning">
                      Suspension Reason: {inspectedUser.suspendedReason}
                    </p>
                  )}
                </div>

                <div className="p-4 rounded-md bg-surface border border-outline-subtle flex flex-col gap-2">
                  <h2 className="font-headline text-title-md text-on-surface">Recent Activity</h2>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Last sign-in: {inspectedUser.lastSignInLabel}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Audit Trail: {inspectedUser.auditSummary}
                  </p>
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
          aria-labelledby="um-confirm-title"
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4 shadow-2xl">
            <h2 id="um-confirm-title" className="font-headline text-headline-sm text-on-surface">
              {confirmModal.kind === 'bulk-activate'
                ? 'Activate Selected Accounts'
                : confirmModal.kind === 'bulk-suspend'
                ? 'Suspend Selected Accounts'
                : confirmModal.kind === 'change-role'
                ? `Change Role for ${confirmModal.user.name}?`
                : confirmModal.kind === 'suspend-user'
                ? `Suspend ${confirmModal.user.name}?`
                : `Restore ${confirmModal.user.name}?`}
            </h2>
            <p className="font-body text-body-sm text-on-surface-muted">
              {confirmModal.kind === 'bulk-activate'
                ? `Activate and verify ${confirmModal.count} selected account(s)? All changes are recorded in the audit log.`
                : confirmModal.kind === 'bulk-suspend'
                ? `Suspend ${confirmModal.count} selected account(s)? Suspended users cannot sign in until restored.`
                : confirmModal.kind === 'change-role'
                ? 'Updating privileged roles adjusts course and administrative access immediately and is recorded in the audit log.'
                : confirmModal.kind === 'suspend-user'
                ? 'Suspended users cannot sign in or access courses until restored by an administrator.'
                : 'Restoring this account re-enables sign-in and authorized portal access immediately.'}
            </p>

            {confirmModal.kind === 'change-role' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="um-modal-role" className="font-label text-label-md text-on-surface">
                  New Role
                </label>
                <select
                  id="um-modal-role"
                  value={modalRole}
                  onChange={(e) => setModalRole(e.target.value as AdminManagedUserRole)}
                  className="w-full px-3 py-2 rounded-md bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus:outline-none"
                >
                  {ADMIN_MANAGED_USER_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(confirmModal.kind === 'bulk-suspend' || confirmModal.kind === 'suspend-user') && (
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="um-reason-input"
                  className="font-label text-label-md text-on-surface"
                >
                  Reason (Required by policy)
                </label>
                <input
                  id="um-reason-input"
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
                disabled={isApplyingMutation}
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isApplyingMutation}
                onClick={handleConfirmModalSubmit}
                className="px-4 py-2 rounded-md bg-primary text-on-primary hover:bg-primary/90 font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
              >
                {isApplyingMutation ? 'Saving...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}

      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
