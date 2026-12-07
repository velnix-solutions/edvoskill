import React, { useEffect, useMemo, useState } from 'react';
import { ADMIN_NAV_ITEMS, canAccessAdminDashboard } from '../../data/adminDashboardData';
import { ANALYTICS_EXPORT_FORMATS } from '../../data/platformAnalyticsData';
import {
  ADMIN_FINANCIAL_REPORT_TYPES,
  ADMIN_PAYMENT_DATE_RANGE_LABELS,
  ADMIN_PAYMENT_METHODS,
  buildFinancialReportCsv,
  buildTransactionsCsv,
  cloneAdminPaymentWorkspace,
  computePaymentOverviewMetrics,
  filterAndSortTransactions,
  submitRefundWorkflow,
} from '../../data/paymentManagementData';
import {
  AdminFinancialReportType,
  AdminManagedInvoiceRecord,
  AdminManagedRefundRecord,
  AdminNavId,
  AdminPaymentDateRange,
  AdminPaymentSortBy,
  AdminPaymentTabId,
  AdminPaymentWorkspacePayload,
  AdminPaymentWorkspaceView,
  AdminTransactionStatus,
  AppRoute,
  PlatformAnalyticsExportFormat,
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

interface PaymentManagementPageProps {
  session: UserSession | null;
  authToken?: string | null;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

export const PaymentManagementPage: React.FC<PaymentManagementPageProps> = ({
  session,
  authToken,
  onNavigate,
  onSignOut,
}) => {
  const hasAdminAccess = canAccessAdminDashboard(session);

  const [payload, setPayload] = useState<AdminPaymentWorkspacePayload>(() =>
    cloneAdminPaymentWorkspace()
  );
  const [viewState, setViewState] = useState<AdminPaymentWorkspaceView>('default');
  const [dateRange, setDateRange] = useState<AdminPaymentDateRange>('30d');
  const [activeTab, setActiveTab] = useState<AdminPaymentTabId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('all');
  const [sortBy, setSortBy] = useState<AdminPaymentSortBy>('newest');

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedTxnId, setSelectedTxnId] = useState<string>('TXN-904821');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const [showGrossLine, setShowGrossLine] = useState(true);
  const [showNetLine, setShowNetLine] = useState(true);

  const [reportType, setReportType] = useState<AdminFinancialReportType>('Revenue Report');
  const [reportFormat, setReportFormat] = useState<PlatformAnalyticsExportFormat>('CSV');

  // Refund Modal state
  const [refundTarget, setRefundTarget] = useState<{
    refundId?: string;
    transactionId: string;
    customerName: string;
    amountUsd: number;
    refundableUsd: number;
  } | null>(null);
  const [refundReason, setRefundReason] = useState('');
  const [refundError, setRefundError] = useState<string | null>(null);
  const [submittingRefund, setSubmittingRefund] = useState(false);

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
    fetch('/api/admin/payments', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { payments?: AdminPaymentWorkspacePayload } | null) => {
        if (!cancelled && data?.payments) {
          setPayload(data.payments);
        }
      })
      .catch(() => {
        // Keep seeded data on transient error
      });
    return () => {
      cancelled = true;
    };
  }, [hasAdminAccess, authToken]);

  const metrics = useMemo(
    () => computePaymentOverviewMetrics(payload.transactions, payload.refunds, dateRange),
    [payload.transactions, payload.refunds, dateRange]
  );

  const filteredTxns = useMemo(() => {
    if (viewState === 'empty') return [];
    return filterAndSortTransactions(payload.transactions, {
      tab: activeTab,
      methodFilter,
      searchQuery,
      sortBy,
    });
  }, [payload.transactions, viewState, activeTab, methodFilter, searchQuery, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filteredTxns.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedTxns = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredTxns.slice(start, start + pageSize);
  }, [filteredTxns, safePage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, methodFilter, searchQuery, sortBy]);

  const selectedTxn = useMemo(
    () =>
      payload.transactions.find((t) => t.id === selectedTxnId) || payload.transactions[0] || null,
    [payload.transactions, selectedTxnId]
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allVisibleSelected =
    paginatedTxns.length > 0 && paginatedTxns.every((t) => selectedSet.has(t.id));

  const pendingRefundReviewsCount = useMemo(
    () => payload.refunds.filter((r) => r.status === 'Under Review').length,
    [payload.refunds]
  );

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
              payments
            </span>
          </span>
          <div className="space-y-2">
            <h1 className="font-headline text-headline-md text-on-surface">
              Financial Access Restricted
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Payment settlement, refund approvals, and financial reporting require an active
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
    if (navId === 'payment-management') {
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
        const res = await fetch('/api/admin/payments', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { payments?: AdminPaymentWorkspacePayload };
          if (data.payments) setPayload(data.payments);
        }
      } catch {
        // Keep current payload
      }
    }
    notify('Transactions synchronized with payment provider records.');
  };

  const downloadFile = (content: string, filename: string, mimeType: string) => {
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

  const handleExportAllTransactions = () => {
    const rows = filteredTxns.length > 0 ? filteredTxns : payload.transactions;
    downloadFile(
      buildTransactionsCsv(rows),
      'edvoskill-transactions-export.csv',
      'text/csv;charset=utf-8'
    );
    notify(`Exported ${rows.length} transaction record(s) to CSV.`, 'download_done');
  };

  const handleExportSelected = () => {
    const rows = payload.transactions.filter((t) => selectedSet.has(t.id));
    if (rows.length === 0) return;
    downloadFile(
      buildTransactionsCsv(rows),
      'edvoskill-selected-transactions.csv',
      'text/csv;charset=utf-8'
    );
    notify(`Exported ${rows.length} selected transaction(s) to CSV.`, 'download_done');
  };

  const handleGenerateReport = (e: React.FormEvent) => {
    e.preventDefault();
    const { filename, content } = buildFinancialReportCsv(
      reportType,
      reportFormat,
      payload,
      dateRange
    );
    const mime = reportFormat === 'CSV' ? 'text/csv;charset=utf-8' : 'text/plain;charset=utf-8';
    downloadFile(content, filename, mime);
    notify(`${reportType} (${reportFormat}) generated and downloaded.`, 'download_done');
  };

  const handleDownloadInvoice = (invoice: AdminManagedInvoiceRecord) => {
    const content = [
      'EDVOSKILL OFFICIAL RECEIPT',
      `Invoice Number: ${invoice.id}`,
      `Transaction ID: ${invoice.transactionId}`,
      `Customer: ${invoice.customerName}`,
      `Item: ${invoice.purchaseTitle}`,
      `Amount Paid: $${invoice.amountUsd.toFixed(2)} USD`,
      `Issue Date: ${invoice.issueDate}`,
      `Status: ${invoice.status}`,
    ].join('\n');
    downloadFile(content, `${invoice.id}.txt`, 'text/plain;charset=utf-8');
    notify(`Invoice ${invoice.id} prepared for authorized download.`, 'download_done');
  };

  const handleClearFilters = () => {
    setActiveTab('all');
    setMethodFilter('all');
    setSearchQuery('');
    setSortBy('newest');
    setViewState('default');
    notify('Transaction filters cleared.');
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visible = new Set(paginatedTxns.map((t) => t.id));
      setSelectedIds((prev) => prev.filter((id) => !visible.has(id)));
    } else {
      const merged = new Set(selectedIds);
      paginatedTxns.forEach((t) => merged.add(t.id));
      setSelectedIds(Array.from(merged));
    }
  };

  const openRefundModalForRecord = (refund: AdminManagedRefundRecord) => {
    setRefundError(null);
    setRefundReason(refund.reason);
    setRefundTarget({
      refundId: refund.id,
      transactionId: refund.transactionId,
      customerName: refund.customerName,
      amountUsd: refund.amountUsd,
      refundableUsd: refund.refundableUsd,
    });
  };

  const openRefundModalForTxn = (txnId: string) => {
    const txn = payload.transactions.find((t) => t.id === txnId);
    if (!txn) return;
    if (txn.status !== 'Successful') {
      notify(`Transaction ${txn.id} is ${txn.status} and cannot be refunded.`, 'info');
      return;
    }
    setRefundError(null);
    setRefundReason('');
    setRefundTarget({
      transactionId: txn.id,
      customerName: txn.customerName,
      amountUsd: txn.amountUsd,
      refundableUsd: txn.amountUsd,
    });
  };

  const handleSubmitRefund = async () => {
    if (!refundTarget) return;
    setRefundError(null);
    setSubmittingRefund(true);

    if (authToken) {
      try {
        const res = await fetch('/api/admin/payments/refunds', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            refundId: refundTarget.refundId,
            transactionId: refundTarget.transactionId,
            reason: refundReason,
          }),
        });
        const data = (await res.json()) as {
          error?: string;
          payments?: AdminPaymentWorkspacePayload;
        };
        if (!res.ok) {
          setRefundError(data.error || 'Unable to submit refund.');
          setSubmittingRefund(false);
          return;
        }
        if (data.payments) setPayload(data.payments);
        setSubmittingRefund(false);
        setRefundTarget(null);
        notify('Refund request submitted to payment provider; awaiting settlement confirmation.');
        return;
      } catch {
        // Fallback to local workflow
      }
    }

    const result = submitRefundWorkflow(payload, {
      refundId: refundTarget.refundId,
      transactionId: refundTarget.transactionId,
      reason: refundReason,
      actorName: adminName,
    });
    if (result.error) {
      setRefundError(result.error);
      setSubmittingRefund(false);
      return;
    }
    setPayload(result.payload);
    setSubmittingRefund(false);
    setRefundTarget(null);
    notify('Refund request submitted to payment provider; awaiting settlement confirmation.');
  };

  const renderTxnBadge = (status: AdminTransactionStatus) => {
    if (status === 'Successful') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm whitespace-nowrap">
          Successful
        </span>
      );
    }
    if (status === 'Pending') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-warning/15 text-warning font-label text-label-sm whitespace-nowrap">
          Pending
        </span>
      );
    }
    if (status === 'Refunded') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-surface-elevated text-highlight border border-outline font-label text-label-sm whitespace-nowrap">
          Refunded
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-error/10 border border-error/25 text-error font-label text-label-sm whitespace-nowrap">
        {status}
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
                const isActive = item.id === 'payment-management';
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
              <p className="font-label text-label-sm text-secondary">Settlement Channel Active</p>
              <p className="font-body text-body-sm text-on-surface-muted mt-0.5 tabular-nums">
                ${metrics.netRevenueUsd.toLocaleString()} Net · USD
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
              <span className="text-on-surface font-medium">Payment Management</span>
            </div>
          </div>

          <div className="flex-1 max-w-md hidden md:block">
            <label htmlFor="header-payment-search" className="sr-only">
              Global search payments
            </label>
            <div className="relative">
              <span
                className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                id="header-payment-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (viewState !== 'default') setViewState('default');
                }}
                placeholder="Search transactions, invoices, or customers..."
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
                payments
              </span>
              <span className="font-label text-label-md text-on-surface-muted">
                Payment Workspace View:
              </span>
            </div>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Payment management workspace states"
            >
              {(
                [
                  { id: 'default', label: 'Overview' },
                  { id: 'details', label: 'Transaction Details' },
                  { id: 'refunds', label: 'Refunds' },
                  { id: 'invoices', label: 'Invoices' },
                  { id: 'gateways', label: 'Gateways' },
                  { id: 'empty', label: 'Empty' },
                  { id: 'loading', label: 'Loading' },
                  { id: 'error', label: 'Error' },
                  { id: 'denied', label: 'Restricted' },
                ] as { id: AdminPaymentWorkspaceView; label: string }[]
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
            <section aria-label="Loading financial records" className="flex flex-col gap-5">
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

          {/* Error State */}
          {viewState === 'error' && (
            <section
              aria-label="Financial data error"
              className="rounded-lg bg-surface-card border border-error/40 p-8 flex flex-col items-center text-center gap-3"
            >
              <span className="w-12 h-12 rounded-full bg-error/15 text-error inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  cloud_off
                </span>
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Unable to Load Payment Records
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                A network or gateway synchronization error prevented retrieving transaction records.
              </p>
              <button
                type="button"
                onClick={() => {
                  setViewState('default');
                  handleRefresh();
                }}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap"
              >
                Retry Request
              </button>
            </section>
          )}

          {/* Restricted Simulation View */}
          {viewState === 'denied' && (
            <section
              aria-label="Restricted financial access"
              className="rounded-lg bg-surface-card border border-warning/40 p-8 flex flex-col items-center text-center gap-3"
            >
              <span className="w-12 h-12 rounded-full bg-warning/15 text-warning inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  lock
                </span>
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Financial Access Restricted
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                This simulated administrator role does not include financial settlement, refund
                approval, or payment export permissions.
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

          {/* VIEW 1: PAYMENT OVERVIEW & TRANSACTIONS */}
          {(viewState === 'default' || viewState === 'empty') && (
            <div className="flex flex-col gap-6">
              {/* Page Header */}
              <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background">
                    Payment Management
                  </h1>
                  <p className="font-body text-body-md text-on-surface-muted max-w-2xl">
                    Monitor transactions, manage payment records, review refunds, and oversee
                    financial activity across EdvoSkill.
                  </p>
                  <p className="font-body text-body-sm text-secondary tabular-nums mt-0.5">
                    Reporting Period: {ADMIN_PAYMENT_DATE_RANGE_LABELS[dateRange]} · Currency: USD
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <select
                    aria-label="Financial date range"
                    value={dateRange}
                    onChange={(e) => setDateRange(e.target.value as AdminPaymentDateRange)}
                    className="px-3 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                  >
                    <option value="30d">Last 30 Days</option>
                    <option value="7d">Last 7 Days</option>
                    <option value="90d">Last 90 Days</option>
                    <option value="12m">Last 12 Months</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleRefresh}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      refresh
                    </span>
                    <span>Refresh</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewState('gateways')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      settings
                    </span>
                    <span>Payment Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportAllTransactions}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary hover:bg-primary/90 text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    <span>Export Report</span>
                  </button>
                </div>
              </section>

              {/* Six Financial KPI Cards */}
              <section
                aria-label="Financial overview KPI cards"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">Net Revenue</span>
                    <span
                      className="material-symbols-outlined text-[18px] text-secondary"
                      aria-hidden="true"
                    >
                      account_balance_wallet
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    ${metrics.netRevenueUsd.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-success tabular-nums">
                    Collected net of refunds
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">Successful</span>
                    <span className="material-symbols-outlined text-[18px] text-success" aria-hidden="true">
                      check_circle
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.successfulCount.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-success tabular-nums">96.4% settled</p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">Pending</span>
                    <span className="material-symbols-outlined text-[18px] text-warning" aria-hidden="true">
                      schedule
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.pendingCount}
                  </p>
                  <p className="font-body text-body-sm text-warning tabular-nums">
                    ${metrics.pendingVolumeUsd.toLocaleString()} awaiting settle
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">Failed</span>
                    <span className="material-symbols-outlined text-[18px] text-error" aria-hidden="true">
                      error
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {metrics.failedCount}
                  </p>
                  <p className="font-body text-body-sm text-error tabular-nums">Provider declined</p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">Refunds</span>
                    <span
                      className="material-symbols-outlined text-[18px] text-highlight"
                      aria-hidden="true"
                    >
                      assignment_return
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    ${metrics.processedRefundsUsd.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    {metrics.refundsCount} processed refunds
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Avg Transaction
                    </span>
                    <span
                      className="material-symbols-outlined text-[18px] text-secondary"
                      aria-hidden="true"
                    >
                      payments
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    ${metrics.avgTransactionUsd.toFixed(2)}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Eligible settled orders
                  </p>
                </article>
              </section>

              {/* Revenue Performance Chart */}
              <section
                aria-label="Revenue performance"
                className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Revenue Performance
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Gross payment volume vs. net revenue after refunds and fees (USD)
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      aria-pressed={showGrossLine}
                      onClick={() => setShowGrossLine((prev) => !prev)}
                      className={`px-2.5 py-1 rounded-full bg-primary/20 border border-primary text-highlight font-label text-label-sm cursor-pointer whitespace-nowrap transition-opacity ${
                        showGrossLine ? 'opacity-100' : 'opacity-40'
                      }`}
                    >
                      Gross Volume
                    </button>
                    <button
                      type="button"
                      aria-pressed={showNetLine}
                      onClick={() => setShowNetLine((prev) => !prev)}
                      className={`px-2.5 py-1 rounded-full bg-secondary/15 border border-secondary text-secondary font-label text-label-sm cursor-pointer whitespace-nowrap transition-opacity ${
                        showNetLine ? 'opacity-100' : 'opacity-40'
                      }`}
                    >
                      Net Revenue
                    </button>
                  </div>
                </div>
                <div className="rounded-md bg-surface border border-outline-subtle p-4">
                  <svg
                    viewBox="0 0 800 180"
                    className="w-full h-44"
                    role="img"
                    aria-label="Revenue performance chart"
                  >
                    <line x1="40" y1="30" x2="780" y2="30" stroke="#1E2942" strokeWidth="1" />
                    <line x1="40" y1="90" x2="780" y2="90" stroke="#1E2942" strokeWidth="1" />
                    <line x1="40" y1="150" x2="780" y2="150" stroke="#293653" strokeWidth="1" />
                    {showGrossLine && (
                      <polyline
                        fill="none"
                        stroke="#7047FF"
                        strokeWidth="3"
                        points="50,124 190,108 330,86 470,74 610,58 750,42"
                      />
                    )}
                    {showNetLine && (
                      <polyline
                        fill="none"
                        stroke="#19C6D2"
                        strokeWidth="3"
                        points="50,132 190,118 330,96 470,84 610,68 750,52"
                      />
                    )}
                    <text x="50" y="170" fill="#A6B1CA" fontSize="11" textAnchor="middle">
                      Wk 1
                    </text>
                    <text x="190" y="170" fill="#A6B1CA" fontSize="11" textAnchor="middle">
                      Wk 2
                    </text>
                    <text x="330" y="170" fill="#A6B1CA" fontSize="11" textAnchor="middle">
                      Wk 3
                    </text>
                    <text x="470" y="170" fill="#A6B1CA" fontSize="11" textAnchor="middle">
                      Wk 4
                    </text>
                    <text x="610" y="170" fill="#A6B1CA" fontSize="11" textAnchor="middle">
                      Wk 5
                    </text>
                    <text x="750" y="170" fill="#A6B1CA" fontSize="11" textAnchor="middle">
                      Wk 6
                    </text>
                  </svg>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="rounded-md bg-surface border border-outline-subtle p-3">
                    <span className="font-label text-label-sm text-on-surface-muted">
                      Gross Collected
                    </span>
                    <p className="font-headline text-headline-sm text-on-surface tabular-nums mt-0.5">
                      ${metrics.grossCollectedUsd.toLocaleString()}.00
                    </p>
                  </div>
                  <div className="rounded-md bg-surface border border-outline-subtle p-3">
                    <span className="font-label text-label-sm text-on-surface-muted">
                      Processed Refunds
                    </span>
                    <p className="font-headline text-headline-sm text-error tabular-nums mt-0.5">
                      -${metrics.processedRefundsUsd.toLocaleString()}.00
                    </p>
                  </div>
                  <div className="rounded-md bg-surface border border-outline-subtle p-3">
                    <span className="font-label text-label-sm text-on-surface-muted">
                      Gateway Fees
                    </span>
                    <p className="font-headline text-headline-sm text-on-surface-muted tabular-nums mt-0.5">
                      -${metrics.gatewayFeesUsd.toLocaleString()}.00
                    </p>
                  </div>
                  <div className="rounded-md bg-surface border border-outline-subtle p-3">
                    <span className="font-label text-label-sm text-on-surface-muted">
                      Net Revenue
                    </span>
                    <p className="font-headline text-headline-sm text-secondary tabular-nums mt-0.5">
                      ${metrics.netRevenueUsd.toLocaleString()}.00
                    </p>
                  </div>
                </div>
              </section>

              {/* Transaction Management Directory */}
              <section className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col">
                <div
                  className="border-b border-outline px-4 sm:px-5 pt-3 flex items-center gap-1 overflow-x-auto"
                  role="tablist"
                  aria-label="Transaction status filters"
                >
                  {(
                    [
                      {
                        id: 'all',
                        label: 'All Transactions',
                        count: metrics.totalTransactionsCount,
                      },
                      { id: 'Successful', label: 'Successful', count: metrics.successfulCount },
                      { id: 'Pending', label: 'Pending', count: metrics.pendingCount },
                      { id: 'Failed', label: 'Failed', count: metrics.failedCount },
                      { id: 'Refunded', label: 'Refunded', count: metrics.refundsCount },
                    ] as { id: AdminPaymentTabId; label: string; count: number }[]
                  ).map((tab) => {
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
                        className={`px-3.5 py-2.5 border-b-2 font-label text-label-lg whitespace-nowrap cursor-pointer ${
                          selected
                            ? 'border-primary text-on-surface'
                            : 'border-transparent text-on-surface-muted hover:text-on-surface'
                        }`}
                      >
                        {tab.label}{' '}
                        <span className="text-on-surface-muted tabular-nums ml-1">
                          ({tab.count.toLocaleString()})
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Search & Filters */}
                <div className="p-4 sm:p-5 border-b border-outline flex flex-wrap items-center gap-3">
                  <div className="relative flex-1 min-w-[220px]">
                    <label htmlFor="pay-search" className="sr-only">
                      Search transactions
                    </label>
                    <span
                      className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                      aria-hidden="true"
                    >
                      search
                    </span>
                    <input
                      id="pay-search"
                      type="search"
                      value={searchQuery}
                      onChange={(e) => {
                        setSearchQuery(e.target.value);
                        if (viewState === 'empty') setViewState('default');
                      }}
                      placeholder="Search by transaction ID, customer, or invoice..."
                      className="w-full pl-9 pr-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                    />
                  </div>
                  <select
                    aria-label="Filter by payment method"
                    value={methodFilter}
                    onChange={(e) => setMethodFilter(e.target.value)}
                    className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                  >
                    <option value="all">All Methods</option>
                    {ADMIN_PAYMENT_METHODS.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Sort transactions"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as AdminPaymentSortBy)}
                    className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                  >
                    <option value="newest">Sort: Newest First</option>
                    <option value="highest">Sort: Highest Amount</option>
                    <option value="lowest">Sort: Lowest Amount</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    Clear Filters
                  </button>
                </div>

                {/* Bulk Selection Bar */}
                {selectedIds.length > 0 && (
                  <div className="bg-primary/15 border-b border-primary/40 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-label text-label-lg text-on-surface tabular-nums">
                      {selectedIds.length} transaction(s) selected
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleExportSelected}
                        className="px-3 py-1.5 rounded-DEFAULT bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        Export Selected
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedIds([])}
                        className="px-2.5 py-1.5 rounded-DEFAULT text-on-surface-muted hover:text-on-surface font-label text-label-sm cursor-pointer whitespace-nowrap"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                )}

                {/* Empty State */}
                {paginatedTxns.length === 0 ? (
                  <div className="p-10 flex flex-col items-center text-center gap-3">
                    <span className="w-12 h-12 rounded-full bg-surface-elevated text-on-surface-muted inline-flex items-center justify-center">
                      <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                        receipt_long
                      </span>
                    </span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      No Transactions Match Criteria
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                      Adjust active filters or clear search terms to view platform payment records.
                    </p>
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md cursor-pointer whitespace-nowrap"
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
                                onChange={toggleSelectAllVisible}
                                aria-label="Select all transactions"
                                className="rounded text-primary"
                              />
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 min-w-[140px] font-label text-label-md text-on-surface-muted"
                            >
                              Transaction ID
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 min-w-[180px] font-label text-label-md text-on-surface-muted"
                            >
                              Customer
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 min-w-[220px] font-label text-label-md text-on-surface-muted"
                            >
                              Description
                            </th>
                            <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                              Amount
                            </th>
                            <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                              Method
                            </th>
                            <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                              Date
                            </th>
                            <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                              Status
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-5 min-w-[120px] text-right font-label text-label-md text-on-surface-muted"
                            >
                              Actions
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-outline-subtle">
                          {paginatedTxns.map((txn) => (
                            <tr key={txn.id} className="hover:bg-surface/60 transition-colors">
                              <td className="py-3.5 px-4">
                                <input
                                  type="checkbox"
                                  checked={selectedSet.has(txn.id)}
                                  onChange={() => toggleSelectOne(txn.id)}
                                  aria-label={`Select ${txn.id}`}
                                  className="rounded text-primary"
                                />
                              </td>
                              <td className="py-3.5 px-4">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedTxnId(txn.id);
                                    setViewState('details');
                                  }}
                                  className="font-label text-label-md text-highlight hover:underline tabular-nums cursor-pointer"
                                >
                                  {txn.id}
                                </button>
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface">
                                {txn.customerName}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted">
                                {txn.description}
                              </td>
                              <td className="py-3.5 px-4 font-label text-label-md text-on-surface tabular-nums whitespace-nowrap">
                                ${txn.amountUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted whitespace-nowrap">
                                {txn.method}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted tabular-nums whitespace-nowrap">
                                {txn.date}
                              </td>
                              <td className="py-3.5 px-4">{renderTxnBadge(txn.status)}</td>
                              <td className="py-3.5 px-5 text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedTxnId(txn.id);
                                    setViewState('details');
                                  }}
                                  className="whitespace-nowrap px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface hover:border-primary/60 font-label text-label-sm cursor-pointer"
                                >
                                  Inspect
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Cards */}
                    <div className="lg:hidden p-4 flex flex-col gap-3">
                      {paginatedTxns.map((txn) => (
                        <article
                          key={txn.id}
                          className="rounded-md bg-surface border border-outline p-4 flex flex-col gap-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="font-label text-label-lg text-on-surface tabular-nums">
                                {txn.id} · ${txn.amountUsd.toFixed(2)}
                              </p>
                              <p className="font-body text-body-sm text-on-surface-muted">
                                {txn.customerName} · {txn.method}
                              </p>
                            </div>
                            {renderTxnBadge(txn.status)}
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-outline-subtle">
                            <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                              {txn.date}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTxnId(txn.id);
                                setViewState('details');
                              }}
                              className="whitespace-nowrap px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface font-label text-label-sm cursor-pointer"
                            >
                              Inspect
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
                    {filteredTxns.length === 0
                      ? 'Showing 0 transactions'
                      : `Showing ${(safePage - 1) * pageSize + 1}–${Math.min(
                          safePage * pageSize,
                          filteredTxns.length
                        )} of ${filteredTxns.length} visible (${metrics.totalTransactionsCount.toLocaleString()} total)`}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="px-2.5 py-1 rounded-DEFAULT bg-surface border border-outline text-on-surface-muted disabled:opacity-50 font-label text-label-sm cursor-pointer disabled:cursor-not-allowed"
                    >
                      Previous
                    </button>
                    {Array.from({ length: totalPages }, (_, idx) => idx + 1).map((pageNum) => (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => setCurrentPage(pageNum)}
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
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="px-2.5 py-1 rounded-DEFAULT bg-surface border border-outline text-on-surface disabled:opacity-50 font-label text-label-sm cursor-pointer disabled:cursor-not-allowed"
                    >
                      Next
                    </button>
                  </div>
                </div>
              </section>

              {/* Financial Reports & Payment Alerts */}
              <section
                aria-label="Financial reports and payment alerts"
                className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch"
              >
                <article className="lg:col-span-2 rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4 h-full">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Financial Reports
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Generate permission-scoped financial statements and reconciliation exports
                    </p>
                  </div>
                  <form
                    onSubmit={handleGenerateReport}
                    className="grid grid-cols-1 sm:grid-cols-3 gap-3"
                  >
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="fin-rep-type" className="font-label text-label-md text-on-surface">
                        Report Type
                      </label>
                      <select
                        id="fin-rep-type"
                        value={reportType}
                        onChange={(e) => setReportType(e.target.value as AdminFinancialReportType)}
                        className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                      >
                        {ADMIN_FINANCIAL_REPORT_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {type}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="fin-rep-fmt" className="font-label text-label-md text-on-surface">
                        Format
                      </label>
                      <select
                        id="fin-rep-fmt"
                        value={reportFormat}
                        onChange={(e) =>
                          setReportFormat(e.target.value as PlatformAnalyticsExportFormat)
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
                        className="w-full px-4 py-2 rounded-DEFAULT bg-primary hover:bg-primary/90 text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap"
                      >
                        Generate Report
                      </button>
                    </div>
                  </form>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-3 h-full">
                  <div>
                    <h2 className="font-headline text-headline-sm text-on-surface">Payment Alerts</h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Recorded exceptions requiring review
                    </p>
                  </div>
                  <div className="rounded-md bg-surface border border-warning/30 p-3 flex flex-col gap-1">
                    <span className="font-label text-label-sm text-warning tabular-nums">
                      {pendingRefundReviewsCount > 0
                        ? `${pendingRefundReviewsCount} Pending Refund Review(s)`
                        : 'All Refunds Processed'}
                    </span>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      {pendingRefundReviewsCount > 0
                        ? 'Refund requests awaiting administrator approval.'
                        : 'No pending refund requests in queue.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => setViewState('refunds')}
                      className="text-left font-label text-label-sm text-highlight hover:underline cursor-pointer mt-1"
                    >
                      Review Refunds →
                    </button>
                  </div>
                </article>
              </section>
            </div>
          )}

          {/* VIEW 2: TRANSACTION DETAILS */}
          {viewState === 'details' && selectedTxn && (
            <section aria-label="Transaction details" className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setViewState('default')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>Transactions</span>
                  </button>
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="font-headline text-headline-sm sm:text-headline-md text-on-background tabular-nums">
                        {selectedTxn.id}
                      </h1>
                      {renderTxnBadge(selectedTxn.status)}
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      ${selectedTxn.amountUsd.toFixed(2)} USD · {selectedTxn.date} ·{' '}
                      {selectedTxn.customerName} · {selectedTxn.method}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setViewState('invoices')}
                    className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    View Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => openRefundModalForTxn(selectedTxn.id)}
                    className="px-3.5 py-2 rounded-md bg-primary text-on-primary font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    Initiate Refund
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 flex flex-col gap-4">
                  <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-3">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Payment Summary &amp; Breakdown
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 font-body text-body-sm">
                      <div className="flex justify-between py-1.5 border-b border-outline-subtle">
                        <span className="text-on-surface-muted">Subtotal</span>
                        <span className="text-on-surface tabular-nums">
                          ${selectedTxn.subtotalUsd.toFixed(2)} USD
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-outline-subtle">
                        <span className="text-on-surface-muted">Discount Applied</span>
                        <span className="text-secondary tabular-nums">
                          -${selectedTxn.discountUsd.toFixed(2)} USD
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-outline-subtle">
                        <span className="text-on-surface-muted">Applicable Tax</span>
                        <span className="text-on-surface tabular-nums">
                          ${selectedTxn.taxUsd.toFixed(2)} USD
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5 border-b border-outline-subtle">
                        <span className="text-on-surface-muted">Total Charged</span>
                        <span className="text-on-surface font-label tabular-nums">
                          ${selectedTxn.amountUsd.toFixed(2)} USD
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <span className="text-on-surface-muted">Gateway Fee</span>
                        <span className="text-on-surface-muted tabular-nums">
                          -${selectedTxn.gatewayFeeUsd.toFixed(2)} USD
                        </span>
                      </div>
                      <div className="flex justify-between py-1.5">
                        <span className="text-on-surface-muted">Net Settlement</span>
                        <span className="text-success font-label tabular-nums">
                          ${selectedTxn.netSettlementUsd.toFixed(2)} USD
                        </span>
                      </div>
                    </div>
                  </article>

                  <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-3">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Transaction Timeline
                    </h2>
                    <div className="flex flex-col gap-2 font-body text-body-sm">
                      {selectedTxn.timeline.map((event, idx) => (
                        <div
                          key={`${event.timestamp}-${idx}`}
                          className="flex flex-wrap justify-between gap-2 py-1.5 border-b border-outline-subtle last:border-b-0"
                        >
                          <span className="text-on-surface">{event.label}</span>
                          <span className="text-on-surface-muted tabular-nums">
                            {event.timestamp}
                          </span>
                        </div>
                      ))}
                    </div>
                  </article>
                </div>

                <aside className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Customer &amp; Purchase
                  </h2>
                  <div className="flex flex-col gap-2 font-body text-body-sm">
                    <p className="text-on-surface font-label">
                      {selectedTxn.customerName} ({selectedTxn.customerId})
                    </p>
                    <p className="text-on-surface-muted">{selectedTxn.customerEmail}</p>
                    <p className="text-on-surface-muted">{selectedTxn.institution}</p>
                    <button
                      type="button"
                      onClick={() => onNavigate('/admin-users')}
                      className="text-left font-label text-label-sm text-highlight hover:underline mt-1 cursor-pointer"
                    >
                      View User Record →
                    </button>
                  </div>
                  <div className="pt-3 border-t border-outline-subtle flex flex-col gap-1.5 font-body text-body-sm">
                    <span className="font-label text-label-md text-on-surface">
                      {selectedTxn.description}
                    </span>
                    <span className="text-on-surface-muted">
                      Payment Method: {selectedTxn.methodDetail}
                    </span>
                    <span className="text-on-surface-muted tabular-nums">
                      Invoice: {selectedTxn.invoiceId}
                    </span>
                  </div>
                </aside>
              </div>
            </section>
          )}

          {/* VIEW 3: REFUND MANAGEMENT */}
          {viewState === 'refunds' && (
            <section aria-label="Refund management" className="flex flex-col gap-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setViewState('default')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_back
                  </span>
                  <span>Overview</span>
                </button>
                <div>
                  <h1 className="font-headline text-headline-md text-on-background">
                    Refund Management
                  </h1>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Review eligible refund requests and submit confirmed reversals to the payment
                    provider.
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-surface-card border border-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline bg-surface/40">
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Refund ID
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Original Txn
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 min-w-[170px] font-label text-label-md text-on-surface-muted"
                      >
                        Customer
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Amount
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 min-w-[200px] font-label text-label-md text-on-surface-muted"
                      >
                        Reason
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Status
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
                    {payload.refunds.map((refund) => (
                      <tr key={refund.id} className="hover:bg-surface/40">
                        <td className="py-3.5 px-4 text-on-surface tabular-nums">{refund.id}</td>
                        <td className="py-3.5 px-4 text-highlight tabular-nums">
                          {refund.transactionId}
                        </td>
                        <td className="py-3.5 px-4 text-on-surface">{refund.customerName}</td>
                        <td className="py-3.5 px-4 text-on-surface tabular-nums">
                          ${refund.amountUsd.toFixed(2)} USD
                        </td>
                        <td className="py-3.5 px-4 text-on-surface-muted">{refund.reason}</td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${
                              refund.status === 'Under Review'
                                ? 'bg-warning/15 text-warning'
                                : refund.status === 'Submitted'
                                  ? 'bg-primary/20 text-highlight'
                                  : 'bg-success/15 text-success'
                            }`}
                          >
                            {refund.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {refund.status === 'Under Review' ? (
                            <button
                              type="button"
                              onClick={() => openRefundModalForRecord(refund)}
                              className="whitespace-nowrap px-3 py-1.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-sm cursor-pointer"
                            >
                              Review
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTxnId(refund.transactionId);
                                setViewState('details');
                              }}
                              className="whitespace-nowrap px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface font-label text-label-sm cursor-pointer"
                            >
                              Details
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW 4: INVOICES & RECEIPTS */}
          {viewState === 'invoices' && (
            <section aria-label="Invoices and receipts" className="flex flex-col gap-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setViewState('default')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_back
                  </span>
                  <span>Overview</span>
                </button>
                <div>
                  <h1 className="font-headline text-headline-md text-on-background">
                    Invoices &amp; Receipts
                  </h1>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Audit-ready billing records and downloadable receipts.
                  </p>
                </div>
              </div>

              <div className="rounded-lg bg-surface-card border border-outline overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-outline bg-surface/40">
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Invoice #
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 min-w-[170px] font-label text-label-md text-on-surface-muted"
                      >
                        Customer
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 min-w-[220px] font-label text-label-md text-on-surface-muted"
                      >
                        Purchase
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Amount
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Issue Date
                      </th>
                      <th scope="col" className="py-3 px-4 font-label text-label-md text-on-surface-muted">
                        Status
                      </th>
                      <th
                        scope="col"
                        className="py-3 px-4 text-right font-label text-label-md text-on-surface-muted"
                      >
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-subtle font-body text-body-sm">
                    {payload.invoices.map((inv) => (
                      <tr key={inv.id} className="hover:bg-surface/40">
                        <td className="py-3.5 px-4 text-on-surface tabular-nums">{inv.id}</td>
                        <td className="py-3.5 px-4 text-on-surface">{inv.customerName}</td>
                        <td className="py-3.5 px-4 text-on-surface-muted">{inv.purchaseTitle}</td>
                        <td className="py-3.5 px-4 text-on-surface tabular-nums">
                          ${inv.amountUsd.toFixed(2)} USD
                        </td>
                        <td className="py-3.5 px-4 text-on-surface-muted tabular-nums">
                          {inv.issueDate}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${
                              inv.status === 'Paid'
                                ? 'bg-success/15 text-success'
                                : inv.status === 'Pending'
                                  ? 'bg-warning/15 text-warning'
                                  : 'bg-surface-elevated text-highlight border border-outline'
                            }`}
                          >
                            {inv.status}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => handleDownloadInvoice(inv)}
                            className="whitespace-nowrap px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface font-label text-label-sm cursor-pointer"
                          >
                            Download Receipt
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* VIEW 5: PAYMENT METHODS & GATEWAY STATUS */}
          {viewState === 'gateways' && (
            <section aria-label="Payment methods and gateway status" className="flex flex-col gap-6">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setViewState('default')}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    arrow_back
                  </span>
                  <span>Overview</span>
                </button>
                <div>
                  <h1 className="font-headline text-headline-md text-on-background">
                    Payment Methods &amp; Gateway Status
                  </h1>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    Configured provider status and supported settlement channels. Secret keys are
                    never exposed.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {payload.gateways.map((gw) => (
                  <article
                    key={gw.id}
                    className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-headline text-headline-sm text-on-surface">{gw.name}</h2>
                      <span
                        className={`px-2.5 py-0.5 rounded-full font-label text-label-sm whitespace-nowrap ${
                          gw.badgeTone === 'success'
                            ? 'bg-success/15 text-success'
                            : 'bg-warning/15 text-warning'
                        }`}
                      >
                        {gw.badgeLabel}
                      </span>
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted">{gw.description}</p>
                    <span className="font-body text-body-sm text-secondary tabular-nums">
                      {gw.summaryLine}
                    </span>
                  </article>
                ))}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Refund Confirmation Modal */}
      {refundTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pay-refund-title"
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="pay-refund-title" className="font-headline text-headline-sm text-on-surface">
                  Confirm Refund Submission
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted mt-1 tabular-nums">
                  Original Transaction: {refundTarget.transactionId} ($
                  {refundTarget.amountUsd.toFixed(2)} USD) · Remaining Refundable: $
                  {refundTarget.refundableUsd.toFixed(2)} USD. Status updates only after provider
                  confirmation.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                aria-label="Close modal"
                className="text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="pay-refund-reason" className="font-label text-label-md text-on-surface">
                Audit Reason
              </label>
              <input
                id="pay-refund-reason"
                type="text"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Enter refund authorization note..."
                className="px-3.5 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
              />
            </div>

            {refundError && (
              <p role="alert" className="font-body text-body-sm text-error">
                {refundError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setRefundTarget(null)}
                className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submittingRefund}
                onClick={handleSubmitRefund}
                className="px-4 py-2 rounded-md bg-primary disabled:opacity-60 text-on-primary font-label text-label-md cursor-pointer"
              >
                {submittingRefund ? 'Submitting...' : 'Submit to Provider'}
              </button>
            </div>
          </div>
        </div>
      )}

      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
