import React, { useEffect, useMemo, useState } from 'react';
import { ADMIN_NAV_ITEMS, canAccessAdminDashboard } from '../../data/adminDashboardData';
import {
  ADMIN_SUPPORT_CATEGORIES,
  ADMIN_SUPPORT_PRIORITIES,
  ADMIN_SUPPORT_SAVED_REPLIES,
  SupportActionType,
  appendSupportTicketMessage,
  applySupportTicketAction,
  buildSupportReportCsv,
  cloneAdminSupportWorkspace,
  computeSupportOverviewMetrics,
  createSupportTicketRecord,
  filterSupportTickets,
  validateCreateSupportTicketInput,
} from '../../data/supportManagementData';
import {
  AdminManagedSupportTicketRecord,
  AdminNavId,
  AdminSupportTabId,
  AdminSupportTicketCategory,
  AdminSupportTicketPriority,
  AdminSupportTicketStatus,
  AdminSupportWorkspacePayload,
  AdminSupportWorkspaceView,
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

interface SupportManagementPageProps {
  session: UserSession | null;
  authToken?: string | null;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

interface ActionModalState {
  title: string;
  action: SupportActionType;
  ticketIds: string[];
  agentName: string;
  priority: AdminSupportTicketPriority;
  note: string;
}

export const SupportManagementPage: React.FC<SupportManagementPageProps> = ({
  session,
  authToken,
  onNavigate,
  onSignOut,
}) => {
  const hasAdminAccess = canAccessAdminDashboard(session);

  const [payload, setPayload] = useState<AdminSupportWorkspacePayload>(() =>
    cloneAdminSupportWorkspace()
  );
  const [viewState, setViewState] = useState<AdminSupportWorkspaceView>('default');
  const [activeTab, setActiveTab] = useState<AdminSupportTabId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string>('TKT-4821');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Conversation composer state
  const [replyMode, setReplyMode] = useState<'public' | 'internal'>('public');
  const [replyTemplate, setReplyTemplate] = useState('');
  const [replyText, setReplyText] = useState('');
  const [submittingReply, setSubmittingReply] = useState(false);

  // Create ticket form state
  const [createRequester, setCreateRequester] = useState('');
  const [createCategory, setCreateCategory] =
    useState<AdminSupportTicketCategory>('Account & Auth');
  const [createPriority, setCreatePriority] = useState<AdminSupportTicketPriority>('Normal');
  const [createSubject, setCreateSubject] = useState('');
  const [createDescription, setCreateDescription] = useState('');
  const [createError, setCreateError] = useState<string | null>(null);
  const [submittingCreate, setSubmittingCreate] = useState(false);

  // Modal state
  const [actionModal, setActionModal] = useState<ActionModalState | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [submittingAction, setSubmittingAction] = useState(false);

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
    fetch('/api/admin/support', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { support?: AdminSupportWorkspacePayload } | null) => {
        if (!cancelled && data?.support) {
          setPayload(data.support);
        }
      })
      .catch(() => {
        // Keep seeded data on transient network failure
      });
    return () => {
      cancelled = true;
    };
  }, [hasAdminAccess, authToken]);

  const metrics = useMemo(
    () => computeSupportOverviewMetrics(payload.tickets),
    [payload.tickets]
  );

  const filteredTickets = useMemo(() => {
    if (viewState === 'empty') return [];
    return filterSupportTickets(payload.tickets, {
      tab: activeTab,
      categoryFilter,
      priorityFilter,
      searchQuery,
    });
  }, [payload.tickets, viewState, activeTab, categoryFilter, priorityFilter, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredTickets.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedTickets = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredTickets.slice(start, start + pageSize);
  }, [filteredTickets, safePage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, categoryFilter, priorityFilter, searchQuery]);

  const activeTicket = useMemo(
    () =>
      payload.tickets.find((t) => t.id === selectedTicketId) || payload.tickets[0] || null,
    [payload.tickets, selectedTicketId]
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allVisibleSelected =
    paginatedTickets.length > 0 && paginatedTickets.every((t) => selectedSet.has(t.id));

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
              support_agent
            </span>
          </span>
          <div className="space-y-2">
            <h1 className="font-headline text-headline-md text-on-surface">
              Support Access Restricted
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Viewing user support conversations, internal notes, and ticket escalations requires an
              active Administrator account.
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
    if (navId === 'support-management') {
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
        const res = await fetch('/api/admin/support', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { support?: AdminSupportWorkspacePayload };
          if (data.support) setPayload(data.support);
        }
      } catch {
        // Keep current payload on transient network errors
      }
    }
    notify('Support ticket queue refreshed.');
  };

  const handleExportReport = () => {
    const rows = filteredTickets.length > 0 ? filteredTickets : payload.tickets;
    const csv = buildSupportReportCsv(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'edvoskill-support-report.csv';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
    notify(`Exported ${rows.length} support ticket record(s) to CSV.`, 'download_done');
  };

  const handleClearFilters = () => {
    setActiveTab('all');
    setCategoryFilter('all');
    setPriorityFilter('all');
    setSearchQuery('');
    setViewState('default');
    notify('Support queue filters cleared.');
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(paginatedTickets.map((t) => t.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set(selectedIds);
      paginatedTickets.forEach((t) => merged.add(t.id));
      setSelectedIds(Array.from(merged));
    }
  };

  const openTicketConversation = (ticket: AdminManagedSupportTicketRecord) => {
    setSelectedTicketId(ticket.id);
    setViewState('details');
  };

  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket) return;
    const trimmed = replyText.trim();
    if (!trimmed) return;
    setSubmittingReply(true);

    if (authToken) {
      try {
        const res = await fetch(
          `/api/admin/support/tickets/${encodeURIComponent(activeTicket.id)}/messages`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({
              mode: replyMode,
              body: trimmed,
            }),
          }
        );
        const data = (await res.json()) as {
          error?: string;
          support?: AdminSupportWorkspacePayload;
        };
        if (!res.ok) {
          notify(data.error || 'Unable to record message.', 'error');
          setSubmittingReply(false);
          return;
        }
        if (data.support) setPayload(data.support);
        setReplyText('');
        setReplyTemplate('');
        setSubmittingReply(false);
        notify(
          replyMode === 'internal'
            ? 'Internal note saved to ticket history.'
            : 'Public reply queued for delivery to requester.'
        );
        return;
      } catch {
        // Fallback to local workflow
      }
    }

    const result = appendSupportTicketMessage(payload, {
      ticketId: activeTicket.id,
      mode: replyMode,
      body: trimmed,
      actorName: adminName,
    });
    if (result.error) {
      notify(result.error, 'error');
      setSubmittingReply(false);
      return;
    }
    setPayload(result.payload);
    setReplyText('');
    setReplyTemplate('');
    setSubmittingReply(false);
    notify(
      replyMode === 'internal'
        ? 'Internal note saved to ticket history.'
        : 'Public reply queued for delivery to requester.'
    );
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateError(null);
    const input = {
      requesterAccount: createRequester,
      category: createCategory,
      priority: createPriority,
      subject: createSubject,
      description: createDescription,
    };
    const validationErr = validateCreateSupportTicketInput(input);
    if (validationErr) {
      setCreateError(validationErr);
      return;
    }

    setSubmittingCreate(true);
    if (authToken) {
      try {
        const res = await fetch('/api/admin/support/tickets', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(input),
        });
        const data = (await res.json()) as {
          error?: string;
          ticket?: AdminManagedSupportTicketRecord;
          support?: AdminSupportWorkspacePayload;
        };
        if (!res.ok) {
          setCreateError(data.error || 'Unable to create support ticket.');
          setSubmittingCreate(false);
          return;
        }
        if (data.support) setPayload(data.support);
        if (data.ticket) setSelectedTicketId(data.ticket.id);
        setCreateRequester('');
        setCreateSubject('');
        setCreateDescription('');
        setSubmittingCreate(false);
        setViewState('default');
        notify(`Support ticket ${data.ticket?.id || ''} created and logged.`);
        return;
      } catch {
        // Fallback to local workflow
      }
    }

    const created = createSupportTicketRecord(payload, input, adminName);
    setPayload(created.payload);
    setSelectedTicketId(created.ticket.id);
    setCreateRequester('');
    setCreateSubject('');
    setCreateDescription('');
    setSubmittingCreate(false);
    setViewState('default');
    notify(`Support ticket ${created.ticket.id} created and logged.`);
  };

  const openModal = (
    title: string,
    action: SupportActionType,
    ticketIds: string[],
    defaultAgent = 'Marcus Vance',
    defaultPriority: AdminSupportTicketPriority = 'High'
  ) => {
    setActionError(null);
    setActionModal({
      title,
      action,
      ticketIds,
      agentName: defaultAgent === 'Unassigned' ? 'Marcus Vance' : defaultAgent,
      priority: defaultPriority,
      note: '',
    });
  };

  const handleConfirmAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionModal) return;
    setActionError(null);
    setSubmittingAction(true);

    if (authToken) {
      try {
        const res = await fetch('/api/admin/support/tickets/action', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            ticketIds: actionModal.ticketIds,
            action: actionModal.action,
            agentName: actionModal.agentName,
            priority: actionModal.priority,
            note: actionModal.note,
          }),
        });
        const data = (await res.json()) as {
          error?: string;
          support?: AdminSupportWorkspacePayload;
        };
        if (!res.ok) {
          setActionError(data.error || 'Unable to update support ticket.');
          setSubmittingAction(false);
          return;
        }
        if (data.support) setPayload(data.support);
        setSelectedIds([]);
        setSubmittingAction(false);
        setActionModal(null);
        notify('Ticket action confirmed and recorded in audit history.');
        return;
      } catch {
        // Fallback to local workflow
      }
    }

    const result = applySupportTicketAction(payload, {
      ticketIds: actionModal.ticketIds,
      action: actionModal.action,
      agentName: actionModal.agentName,
      priority: actionModal.priority,
      note: actionModal.note,
      actorName: adminName,
    });
    if (result.error) {
      setActionError(result.error);
      setSubmittingAction(false);
      return;
    }
    setPayload(result.payload);
    setSelectedIds([]);
    setSubmittingAction(false);
    setActionModal(null);
    notify('Ticket action confirmed and recorded in audit history.');
  };

  const renderStatusBadge = (status: AdminSupportTicketStatus) => {
    if (status === 'Resolved') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm whitespace-nowrap">
          Resolved
        </span>
      );
    }
    if (status === 'Escalated') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-error/10 border border-error/25 text-error font-label text-label-sm whitespace-nowrap">
          Escalated
        </span>
      );
    }
    if (status === 'New' || status === 'Open') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-secondary/15 text-secondary font-label text-label-sm whitespace-nowrap">
          {status}
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-warning/15 text-warning font-label text-label-sm whitespace-nowrap">
        {status}
      </span>
    );
  };

  const renderPriorityBadge = (priority: AdminSupportTicketPriority) => {
    if (priority === 'Urgent') {
      return (
        <span className="px-2 py-0.5 rounded-sm bg-error/10 border border-error/25 text-error font-label text-label-sm whitespace-nowrap">
          Urgent
        </span>
      );
    }
    if (priority === 'High') {
      return (
        <span className="px-2 py-0.5 rounded-sm bg-warning/15 text-warning font-label text-label-sm whitespace-nowrap">
          High
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-sm bg-surface-elevated text-on-surface-muted border border-outline font-label text-label-sm whitespace-nowrap">
        {priority}
      </span>
    );
  };

  const statusTabs: { id: AdminSupportTabId; label: string }[] = [
    { id: 'all', label: 'All Tickets' },
    { id: 'New', label: 'New' },
    { id: 'Open', label: 'Open' },
    { id: 'In Progress', label: 'In Progress' },
    { id: 'Waiting for User', label: 'Waiting for User' },
    { id: 'Escalated', label: 'Escalated' },
    { id: 'Resolved', label: 'Resolved' },
  ];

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
                const isActive = item.id === 'support-management';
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
              <p className="font-label text-label-sm text-secondary">Service Desk Active</p>
              <p className="font-body text-body-sm text-on-surface-muted mt-0.5 tabular-nums">
                {metrics.unreadRequestsCount} Unread · {metrics.resolutionRatePct}% Resolved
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
              <span className="text-on-surface font-medium">Support Management</span>
            </div>
          </div>

          <div className="flex-1 max-w-md hidden md:block">
            <label htmlFor="header-support-search" className="sr-only">
              Global search support tickets
            </label>
            <div className="relative">
              <span
                className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                id="header-support-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (viewState !== 'default') setViewState('default');
                }}
                placeholder="Search tickets by ID, subject, or requester..."
                className="w-full pl-9 pr-3 py-1.5 rounded-md bg-surface-card border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                notify(
                  `${metrics.unreadRequestsCount} new support requests and ${metrics.unassignedTickets} unassigned tickets awaiting routing.`,
                  'notifications'
                )
              }
              aria-label="Support notifications"
              className="relative inline-flex items-center justify-center w-9 h-9 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer"
            >
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                notifications
              </span>
              {metrics.unreadRequestsCount > 0 && (
                <span className="sr-only">{metrics.unreadRequestsCount} unread alerts</span>
              )}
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
                    System Settings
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
          id="support-management"
          className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-6 max-w-[1440px] w-full mx-auto"
        >
          {/* Workspace State Switcher Bar */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="font-label text-label-md text-on-surface-muted">
                Workspace View:
              </span>
              <span className="font-label text-label-sm px-2 py-0.5 rounded-sm bg-surface-elevated text-highlight border border-outline">
                Service Desk Console
              </span>
            </div>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Support workspace views"
            >
              {(
                [
                  { id: 'default', label: 'Ticket Queue' },
                  { id: 'details', label: 'Conversation' },
                  { id: 'create', label: 'Create Ticket' },
                  { id: 'team', label: 'Team & SLA' },
                  { id: 'empty', label: 'Empty' },
                  { id: 'loading', label: 'Loading' },
                  { id: 'error', label: 'Error' },
                  { id: 'denied', label: 'Restricted' },
                ] as { id: AdminSupportWorkspaceView; label: string }[]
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

          {/* Toast Notification Banner */}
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
            <section aria-label="Loading support tickets" className="flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                {Array.from({ length: 6 }).map((_, idx) => (
                  <div
                    key={idx}
                    className="h-28 rounded-lg bg-surface-card border border-outline"
                  />
                ))}
              </div>
              <div className="h-96 rounded-lg bg-surface-card border border-outline" />
            </section>
          )}

          {/* Error State */}
          {viewState === 'error' && (
            <section
              aria-label="Support service error"
              className="rounded-lg bg-surface-card border border-error/40 p-8 flex flex-col items-center text-center gap-3"
            >
              <span className="w-12 h-12 rounded-full bg-error/15 text-error inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  cloud_off
                </span>
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Support Queue
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                A network or backend error prevented retrieving support ticket records.
              </p>
              <button
                type="button"
                onClick={() => {
                  setViewState('default');
                  void handleRefresh();
                }}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap"
              >
                Retry Request
              </button>
            </section>
          )}

          {/* Restricted State */}
          {viewState === 'denied' && (
            <section
              aria-label="Restricted support access"
              className="rounded-lg bg-surface-card border border-warning/40 p-8 flex flex-col items-center text-center gap-3"
            >
              <span className="w-12 h-12 rounded-full bg-warning/15 text-warning inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  lock
                </span>
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Support Access Restricted
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                Your administrator role does not permit viewing user support conversations or
                managing ticket escalations.
              </p>
              <button
                type="button"
                onClick={() => setViewState('default')}
                className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-lg cursor-pointer whitespace-nowrap"
              >
                Return to Queue
              </button>
            </section>
          )}

          {/* VIEW 1: SUPPORT TICKET QUEUE */}
          {(viewState === 'default' || viewState === 'empty') && (
            <div className="flex flex-col gap-6">
              {/* Page Header */}
              <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background">
                      Support Management
                    </h1>
                    <span className="font-label text-label-md text-secondary tabular-nums">
                      {metrics.unreadRequestsCount} Unread Requests
                    </span>
                  </div>
                  <p className="font-body text-body-md text-on-surface-muted max-w-2xl">
                    Manage user inquiries, resolve platform issues, coordinate support teams, and
                    monitor service quality across EdvoSkill.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => setViewState('team')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      groups
                    </span>
                    <span>Team &amp; SLA</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleRefresh()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      refresh
                    </span>
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportReport}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    <span>Export Report</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewState('create')}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary hover:bg-primary/90 text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      add
                    </span>
                    <span>Create Ticket</span>
                  </button>
                </div>
              </section>

              {/* Six Support KPI Cards */}
              <section
                aria-label="Support overview metrics"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Tickets
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-highlight"
                      aria-hidden="true"
                    >
                      confirmation_number
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.totalTickets.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Last 30 days
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Open Tickets
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-secondary"
                      aria-hidden="true"
                    >
                      inbox
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.openTickets.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-secondary tabular-nums">
                    Awaiting resolution
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Unassigned
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-warning"
                      aria-hidden="true"
                    >
                      person_off
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.unassignedTickets.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-warning tabular-nums">
                    Needs agent routing
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      In Progress
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-highlight"
                      aria-hidden="true"
                    >
                      pending_actions
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.inProgressTickets.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Active investigation
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Resolved
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-success"
                      aria-hidden="true"
                    >
                      task_alt
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.resolvedTickets.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-success tabular-nums">
                    {metrics.resolutionRatePct}% resolution rate
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Avg Resolution
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-secondary"
                      aria-hidden="true"
                    >
                      timer
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.avgResolutionLabel}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Created to resolved
                  </p>
                </article>
              </section>

              {/* Support Ticket Directory Card */}
              <section className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col">
                {/* Status Tabs */}
                <div
                  className="border-b border-outline px-4 sm:px-5 pt-3 flex items-center gap-1 overflow-x-auto"
                  role="tablist"
                  aria-label="Ticket status filters"
                >
                  {statusTabs.map((tab) => {
                    const selected = activeTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setActiveTab(tab.id)}
                        className={`px-3.5 py-2.5 border-b-2 font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          selected
                            ? 'border-primary text-on-surface'
                            : 'border-transparent text-on-surface-muted hover:text-on-surface'
                        }`}
                      >
                        <span>{tab.label}</span>
                        <span className="text-on-surface-muted tabular-nums ml-1.5">
                          ({metrics.tabCounts[tab.id].toLocaleString()})
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Search & Filters */}
                <div className="p-4 sm:p-5 border-b border-outline flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[220px]">
                    <label htmlFor="sup-search" className="sr-only">
                      Search tickets
                    </label>
                    <span
                      className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    >
                      search
                    </span>
                    <input
                      id="sup-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search by ticket ID, subject, user, or institution..."
                      className="w-full pl-9 pr-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                    />
                  </div>

                  <select
                    aria-label="Filter by category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                  >
                    <option value="all">All Categories</option>
                    {ADMIN_SUPPORT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by priority"
                    value={priorityFilter}
                    onChange={(e) => setPriorityFilter(e.target.value)}
                    className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                  >
                    <option value="all">All Priorities</option>
                    {ADMIN_SUPPORT_PRIORITIES.map((prio) => (
                      <option key={prio} value={prio}>
                        {prio}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Clear Filters
                  </button>
                </div>

                {/* Bulk Selection Bar */}
                {selectedIds.length > 0 && (
                  <div className="bg-primary/15 border-b border-primary/40 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-label text-label-lg text-on-surface tabular-nums">
                      {selectedIds.length} ticket(s) selected
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          openModal('Assign Selected Tickets', 'assign', selectedIds)
                        }
                        className="px-3 py-1.5 rounded-DEFAULT bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        Assign Agent
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openModal('Change Priority for Selected', 'priority', selectedIds)
                        }
                        className="px-3 py-1.5 rounded-DEFAULT bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        Change Priority
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          openModal('Resolve Selected Tickets', 'resolve', selectedIds)
                        }
                        className="px-3 py-1.5 rounded-DEFAULT bg-success/15 border border-success/40 text-success font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        Mark Resolved
                      </button>
                    </div>
                  </div>
                )}

                {/* Empty State */}
                {paginatedTickets.length === 0 ? (
                  <div className="p-10 flex flex-col items-center text-center gap-3">
                    <span className="w-12 h-12 rounded-full bg-surface-elevated text-on-surface-muted inline-flex items-center justify-center">
                      <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                        support_agent
                      </span>
                    </span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      No Support Tickets Found
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                      Clear active search or filter criteria, or create a new support ticket.
                    </p>
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="px-3.5 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        Reset Filters
                      </button>
                      <button
                        type="button"
                        onClick={() => setViewState('create')}
                        className="px-3.5 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        Create Ticket
                      </button>
                    </div>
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
                                onChange={toggleSelectAllVisible}
                                aria-label="Select all visible tickets"
                                className="rounded text-primary cursor-pointer"
                              />
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Ticket ID
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 min-w-[260px] font-label text-label-md text-on-surface-muted"
                            >
                              Subject
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 min-w-[180px] font-label text-label-md text-on-surface-muted"
                            >
                              Requester
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Category
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Priority
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Assigned To
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Status
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-5 min-w-[110px] text-right font-label text-label-md text-on-surface-muted"
                            >
                              Action
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-subtle">
                          {paginatedTickets.map((t) => (
                            <tr key={t.id} className="hover:bg-surface/60 transition-colors">
                              <td className="py-3.5 px-4">
                                <input
                                  type="checkbox"
                                  checked={selectedSet.has(t.id)}
                                  onChange={() => toggleSelectOne(t.id)}
                                  aria-label={`Select ${t.id}`}
                                  className="rounded text-primary cursor-pointer"
                                />
                              </td>
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  onClick={() => openTicketConversation(t)}
                                  className="font-label text-label-md text-highlight hover:underline tabular-nums whitespace-nowrap cursor-pointer"
                                >
                                  {t.id}
                                </button>
                              </td>
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  onClick={() => openTicketConversation(t)}
                                  className="font-label text-label-md text-on-surface hover:text-highlight text-left cursor-pointer"
                                >
                                  {t.subject}
                                </button>
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface">
                                {t.requesterName}{' '}
                                <span className="text-on-surface-muted">· {t.requesterRole}</span>
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted whitespace-nowrap">
                                {t.category}
                              </td>
                              <td className="py-3.5 px-4">{renderPriorityBadge(t.priority)}</td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted whitespace-nowrap">
                                {t.assignedAgent}
                              </td>
                              <td className="py-3.5 px-4">{renderStatusBadge(t.status)}</td>
                              <td className="py-3.5 px-5 text-right">
                                <button
                                  type="button"
                                  onClick={() => openTicketConversation(t)}
                                  className="whitespace-nowrap px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface hover:bg-surface font-label text-label-sm cursor-pointer"
                                >
                                  Open
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Cards */}
                    <div className="lg:hidden p-4 flex flex-col gap-3">
                      {paginatedTickets.map((t) => (
                        <article
                          key={t.id}
                          className="rounded-md bg-surface border border-outline p-4 flex flex-col gap-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="font-label text-label-lg text-on-surface">{t.subject}</p>
                              <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                                {t.id} · {t.requesterName}
                              </p>
                            </div>
                            {renderStatusBadge(t.status)}
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-outline-subtle">
                            <div className="flex items-center gap-2">
                              {renderPriorityBadge(t.priority)}
                              <span className="font-body text-body-sm text-on-surface-muted">
                                {t.assignedAgent}
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => openTicketConversation(t)}
                              className="whitespace-nowrap px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface font-label text-label-sm cursor-pointer"
                            >
                              Open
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
                    Showing {filteredTickets.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
                    {Math.min(safePage * pageSize, filteredTickets.length)} of{' '}
                    {metrics.totalTickets.toLocaleString()} tickets
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className={`px-2.5 py-1 rounded-DEFAULT border border-outline font-label text-label-sm ${
                        safePage <= 1
                          ? 'bg-surface text-on-surface-muted cursor-not-allowed opacity-60'
                          : 'bg-surface text-on-surface hover:bg-surface-elevated cursor-pointer'
                      }`}
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalPages }).map((_, idx) => {
                      const pageNum = idx + 1;
                      const active = pageNum === safePage;
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setCurrentPage(pageNum)}
                          className={`px-2.5 py-1 rounded-DEFAULT font-label text-label-sm tabular-nums cursor-pointer ${
                            active
                              ? 'bg-primary text-on-primary'
                              : 'bg-surface border border-outline text-on-surface'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className={`px-2.5 py-1 rounded-DEFAULT border border-outline font-label text-label-sm ${
                        safePage >= totalPages
                          ? 'bg-surface text-on-surface-muted cursor-not-allowed opacity-60'
                          : 'bg-surface text-on-surface hover:bg-surface-elevated cursor-pointer'
                      }`}
                    >
                      Next
                    </button>
                  </div>
                </div>
              </section>
            </div>
          )}

          {/* VIEW 2: THREE-COLUMN TICKET CONVERSATION WORKSPACE */}
          {viewState === 'details' && activeTicket && (
            <section
              aria-label="Ticket conversation workspace"
              className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
            >
              {/* Left Panel: Ticket Navigation */}
              <aside className="lg:col-span-3 rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-3">
                <button
                  type="button"
                  onClick={() => setViewState('default')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md cursor-pointer self-start whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_back
                  </span>
                  <span>Back to Queue</span>
                </button>

                <div className="pt-2 border-t border-outline-subtle flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-highlight tabular-nums">
                    {activeTicket.id}
                  </span>
                  <h1 className="font-title text-title-md text-on-surface">
                    {activeTicket.subject}
                  </h1>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    {activeTicket.requesterName} · {activeTicket.requesterRole}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {renderStatusBadge(activeTicket.status)}
                  {renderPriorityBadge(activeTicket.priority)}
                </div>

                <div className="pt-3 border-t border-outline-subtle flex flex-col gap-1.5">
                  <span className="font-label text-label-sm text-on-surface-muted">
                    Active Queue Tickets
                  </span>
                  {payload.tickets.slice(0, 5).map((item) => {
                    const isCurrent = item.id === activeTicket.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setSelectedTicketId(item.id)}
                        className={`text-left px-3 py-2 rounded-DEFAULT border transition-colors cursor-pointer ${
                          isCurrent
                            ? 'bg-primary/15 border-primary/40 text-on-surface'
                            : 'bg-surface border-outline-subtle text-on-surface-muted hover:text-on-surface'
                        }`}
                      >
                        <p className="font-label text-label-sm tabular-nums text-highlight">
                          {item.id}
                        </p>
                        <p className="font-body text-body-sm truncate">{item.subject}</p>
                      </button>
                    );
                  })}
                </div>
              </aside>

              {/* Center Panel: Conversation & Composer */}
              <div className="lg:col-span-6 rounded-lg bg-surface-card border border-outline flex flex-col overflow-hidden">
                <div className="p-4 border-b border-outline flex items-center justify-between gap-2">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Conversation History
                  </h2>
                  <span className="font-body text-body-sm text-on-surface-muted">
                    Chronological · {activeTicket.messages.length} entries
                  </span>
                </div>

                <div className="p-4 flex flex-col gap-3">
                  {activeTicket.messages.map((msg) => {
                    if (msg.kind === 'internal' || msg.kind === 'audit') {
                      return (
                        <article
                          key={msg.id}
                          className="rounded-md bg-warning/10 border border-warning/30 p-3.5 flex flex-col gap-1.5"
                        >
                          <div className="flex flex-wrap justify-between gap-2 font-label text-label-sm">
                            <span className="text-warning">{msg.authorLabel}</span>
                            <span className="text-on-surface-muted tabular-nums">
                              {msg.timestamp}
                            </span>
                          </div>
                          <p className="font-body text-body-sm text-on-surface">{msg.body}</p>
                        </article>
                      );
                    }
                    if (msg.kind === 'public') {
                      return (
                        <article
                          key={msg.id}
                          className="rounded-md bg-primary/15 border border-primary/40 p-3.5 flex flex-col gap-1.5"
                        >
                          <div className="flex flex-wrap justify-between gap-2 font-label text-label-sm">
                            <span className="text-highlight">{msg.authorLabel}</span>
                            <span className="text-on-surface-muted tabular-nums">
                              {msg.timestamp}
                            </span>
                          </div>
                          <p className="font-body text-body-sm text-on-surface">{msg.body}</p>
                        </article>
                      );
                    }
                    return (
                      <article
                        key={msg.id}
                        className="rounded-md bg-surface border border-outline p-3.5 flex flex-col gap-1.5"
                      >
                        <div className="flex flex-wrap justify-between gap-2 font-label text-label-sm">
                          <span className="text-on-surface">{msg.authorLabel}</span>
                          <span className="text-on-surface-muted tabular-nums">{msg.timestamp}</span>
                        </div>
                        <p className="font-body text-body-sm text-on-surface-muted">{msg.body}</p>
                      </article>
                    );
                  })}
                </div>

                {/* Composer */}
                <form
                  onSubmit={handleSendReply}
                  className="p-4 border-t border-outline bg-surface/40 flex flex-col gap-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2" role="group" aria-label="Reply mode">
                      <button
                        type="button"
                        aria-pressed={replyMode === 'public'}
                        onClick={() => setReplyMode('public')}
                        className={`px-3 py-1 rounded-DEFAULT font-label text-label-sm cursor-pointer whitespace-nowrap ${
                          replyMode === 'public'
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-card border border-outline text-on-surface-muted'
                        }`}
                      >
                        Public Reply
                      </button>
                      <button
                        type="button"
                        aria-pressed={replyMode === 'internal'}
                        onClick={() => setReplyMode('internal')}
                        className={`px-3 py-1 rounded-DEFAULT font-label text-label-sm cursor-pointer whitespace-nowrap ${
                          replyMode === 'internal'
                            ? 'bg-warning/20 border border-warning text-warning'
                            : 'bg-surface-card border border-outline text-warning/80'
                        }`}
                      >
                        Internal Note
                      </button>
                    </div>

                    <select
                      aria-label="Insert saved reply"
                      value={replyTemplate}
                      onChange={(e) => {
                        const val = e.target.value;
                        setReplyTemplate(val);
                        if (val) setReplyText(val);
                      }}
                      className="px-2.5 py-1 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                    >
                      <option value="">Insert Saved Reply...</option>
                      {ADMIN_SUPPORT_SAVED_REPLIES.map((tpl) => (
                        <option key={tpl.label} value={tpl.value}>
                          {tpl.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <label htmlFor="sup-reply-box" className="sr-only">
                    Message
                  </label>
                  <textarea
                    id="sup-reply-box"
                    rows={3}
                    required
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={
                      replyMode === 'internal'
                        ? 'Write a private internal note (never visible to requester)...'
                        : 'Write a public reply visible to the requester...'
                    }
                    className="w-full px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                  />
                  <div className="flex justify-end gap-2">
                    <button
                      type="submit"
                      disabled={submittingReply}
                      className={`px-4 py-2 rounded-DEFAULT font-label text-label-md cursor-pointer whitespace-nowrap ${
                        replyMode === 'internal'
                          ? 'bg-warning text-on-warning'
                          : 'bg-primary text-on-primary'
                      }`}
                    >
                      {submittingReply
                        ? 'Saving...'
                        : replyMode === 'internal'
                          ? 'Save Internal Note'
                          : 'Send Public Reply'}
                    </button>
                  </div>
                </form>
              </div>

              {/* Right Panel: Ticket & Requester Info */}
              <aside className="lg:col-span-3 rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-4">
                <h2 className="font-headline text-headline-sm text-on-surface">
                  Ticket Information
                </h2>
                <div className="flex flex-col gap-2 font-body text-body-sm">
                  <div className="flex justify-between gap-2">
                    <span className="text-on-surface-muted">Category</span>
                    <span className="text-on-surface text-right">{activeTicket.category}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-on-surface-muted">Assigned Agent</span>
                    <span className="text-on-surface text-right">
                      {activeTicket.assignedAgent}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-on-surface-muted">Institution</span>
                    <span className="text-on-surface text-right">{activeTicket.institution}</span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-on-surface-muted">Email</span>
                    <span className="text-on-surface-muted text-right truncate">
                      {activeTicket.requesterEmail}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-on-surface-muted">Created</span>
                    <span className="text-on-surface-muted tabular-nums text-right">
                      {activeTicket.createdAtLabel}
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-outline-subtle flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      openModal(
                        'Assign Support Agent',
                        'assign',
                        [activeTicket.id],
                        activeTicket.assignedAgent,
                        activeTicket.priority
                      )
                    }
                    className="w-full px-3 py-2 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface hover:bg-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    Assign Agent
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openModal(
                        'Escalate Ticket',
                        'escalate',
                        [activeTicket.id],
                        activeTicket.assignedAgent,
                        'Urgent'
                      )
                    }
                    className="w-full px-3 py-2 rounded-DEFAULT bg-warning/15 border border-warning/40 text-warning hover:bg-warning/20 font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    Escalate Ticket
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openModal(
                        'Resolve Ticket',
                        'resolve',
                        [activeTicket.id],
                        activeTicket.assignedAgent,
                        activeTicket.priority
                      )
                    }
                    className="w-full px-3 py-2 rounded-DEFAULT bg-success/15 border border-success/40 text-success hover:bg-success/20 font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    Mark Resolved
                  </button>
                </div>
              </aside>
            </section>
          )}

          {/* VIEW 3: CREATE SUPPORT TICKET FORM */}
          {viewState === 'create' && (
            <section aria-label="Create support ticket" className="flex flex-col gap-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setViewState('default')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_back
                  </span>
                  <span>Queue</span>
                </button>
                <div>
                  <h1 className="font-headline text-headline-md text-on-background">
                    Create Support Ticket
                  </h1>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Log a support request linked to an existing EdvoSkill account.
                  </p>
                </div>
              </div>

              <form
                onSubmit={handleCreateTicket}
                className="rounded-lg bg-surface-card border border-outline p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-4xl"
              >
                {createError && (
                  <div
                    role="alert"
                    className="sm:col-span-2 rounded-DEFAULT bg-error/10 border border-error/30 px-3.5 py-2.5 font-body text-body-sm text-error"
                  >
                    {createError}
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="c-req" className="font-label text-label-md text-on-surface">
                    Requester Account <span className="text-error">*</span>
                  </label>
                  <input
                    id="c-req"
                    type="text"
                    required
                    value={createRequester}
                    onChange={(e) => setCreateRequester(e.target.value)}
                    placeholder="Enter user name or account email..."
                    className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="c-cat" className="font-label text-label-md text-on-surface">
                    Category
                  </label>
                  <select
                    id="c-cat"
                    value={createCategory}
                    onChange={(e) =>
                      setCreateCategory(e.target.value as AdminSupportTicketCategory)
                    }
                    className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                  >
                    {ADMIN_SUPPORT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="c-prio" className="font-label text-label-md text-on-surface">
                    Priority
                  </label>
                  <select
                    id="c-prio"
                    value={createPriority}
                    onChange={(e) =>
                      setCreatePriority(e.target.value as AdminSupportTicketPriority)
                    }
                    className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                  >
                    {ADMIN_SUPPORT_PRIORITIES.map((prio) => (
                      <option key={prio} value={prio}>
                        {prio}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label htmlFor="c-subj" className="font-label text-label-md text-on-surface">
                    Subject <span className="text-error">*</span>
                  </label>
                  <input
                    id="c-subj"
                    type="text"
                    required
                    value={createSubject}
                    onChange={(e) => setCreateSubject(e.target.value)}
                    placeholder="Brief summary of the issue"
                    className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                  />
                </div>

                <div className="flex flex-col gap-1.5 sm:col-span-2">
                  <label htmlFor="c-desc" className="font-label text-label-md text-on-surface">
                    Description <span className="text-error">*</span>
                  </label>
                  <textarea
                    id="c-desc"
                    rows={3}
                    required
                    value={createDescription}
                    onChange={(e) => setCreateDescription(e.target.value)}
                    placeholder="Include steps, affected course or transaction ID, and context..."
                    className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                  />
                </div>

                <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setViewState('default')}
                    className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submittingCreate}
                    className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    {submittingCreate ? 'Creating...' : 'Create Ticket'}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* VIEW 4: SUPPORT TEAM PERFORMANCE & SLA MONITORING */}
          {viewState === 'team' && (
            <section
              aria-label="Support team performance and SLA monitoring"
              className="flex flex-col gap-6"
            >
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setViewState('default')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-md cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_back
                  </span>
                  <span>Queue</span>
                </button>
                <div>
                  <h1 className="font-headline text-headline-md text-on-background">
                    Support Team Performance &amp; SLA
                  </h1>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Agent workload distribution and configured SLA response deadlines.
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-surface-card border border-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline bg-surface/40">
                      <th
                        scope="col"
                        className="py-3 px-4 min-w-[200px] font-label text-label-md text-on-surface-muted"
                      >
                        Support Agent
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
                        Assigned
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                      >
                        Open
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                      >
                        Resolved
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                      >
                        Avg First Response
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                      >
                        Avg Resolution
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                      >
                        SLA Compliance
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-subtle font-body text-body-sm">
                    {payload.agents.map((agent) => (
                      <tr key={agent.id} className="hover:bg-surface/60 transition-colors">
                        <td className="py-3.5 px-4 text-on-surface font-label">{agent.name}</td>
                        <td className="py-3.5 px-4 text-on-surface-muted">{agent.roleTitle}</td>
                        <td className="py-3.5 px-4 text-on-surface tabular-nums">
                          {agent.assignedCount}
                        </td>
                        <td className="py-3.5 px-4 text-secondary tabular-nums">
                          {agent.openCount}
                        </td>
                        <td className="py-3.5 px-4 text-success tabular-nums">
                          {agent.resolvedCount}
                        </td>
                        <td className="py-3.5 px-4 text-on-surface-muted tabular-nums">
                          {agent.avgFirstResponseLabel}
                        </td>
                        <td className="py-3.5 px-4 text-on-surface-muted tabular-nums">
                          {agent.avgResolutionLabel}
                        </td>
                        <td className="py-3.5 px-4 text-success tabular-nums font-label">
                          {agent.slaCompliancePct}%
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

      {/* Ticket Action Modal */}
      {actionModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="sup-modal-title"
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <form
            onSubmit={handleConfirmAction}
            className="w-full max-w-md rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="sup-modal-title" className="font-headline text-headline-sm text-on-surface">
                  {actionModal.title}
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted mt-1">
                  All ticket assignments, escalations, and resolutions are preserved in the support
                  audit history ({actionModal.ticketIds.join(', ')}).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActionModal(null)}
                aria-label="Close modal"
                className="text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {actionError && (
              <div
                role="alert"
                className="rounded-DEFAULT bg-error/10 border border-error/30 px-3 py-2 font-body text-body-sm text-error"
              >
                {actionError}
              </div>
            )}

            {actionModal.action === 'assign' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="sup-modal-agent" className="font-label text-label-md text-on-surface">
                  Assign Support Agent
                </label>
                <select
                  id="sup-modal-agent"
                  value={actionModal.agentName}
                  onChange={(e) =>
                    setActionModal((prev) =>
                      prev ? { ...prev, agentName: e.target.value } : null
                    )
                  }
                  className="px-3.5 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                >
                  {payload.agents.map((agent) => (
                    <option key={agent.id} value={agent.name}>
                      {agent.name} ({agent.roleTitle})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {actionModal.action === 'priority' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="sup-modal-prio" className="font-label text-label-md text-on-surface">
                  Target Priority Level
                </label>
                <select
                  id="sup-modal-prio"
                  value={actionModal.priority}
                  onChange={(e) =>
                    setActionModal((prev) =>
                      prev
                        ? { ...prev, priority: e.target.value as AdminSupportTicketPriority }
                        : null
                    )
                  }
                  className="px-3.5 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                >
                  {ADMIN_SUPPORT_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex flex-col gap-1.5">
              <label htmlFor="sup-modal-note" className="font-label text-label-md text-on-surface">
                Internal Note / Reason
              </label>
              <input
                id="sup-modal-note"
                type="text"
                value={actionModal.note}
                onChange={(e) =>
                  setActionModal((prev) => (prev ? { ...prev, note: e.target.value } : null))
                }
                placeholder="Add context for the support audit log..."
                className="px-3.5 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActionModal(null)}
                className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submittingAction}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md cursor-pointer whitespace-nowrap"
              >
                {submittingAction ? 'Applying...' : 'Confirm'}
              </button>
            </div>
          </form>
        </div>
      )}

      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
