import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CERTIFICATE_CATEGORIES,
  INITIAL_CERTIFICATES,
  PENDING_CERTIFICATE_COURSES,
  buildCertificateDocumentText,
  computeCertificateMetrics,
  filterAndSortCertificates,
} from '../../data/certificatesData';
import {
  DEFAULT_USER_DASHBOARD_STATE,
  RECOMMENDED_DASHBOARD_COURSES,
} from '../../data/dashboardData';
import { formatRoleLabel, getPortalBreadcrumbLabel } from '../../data/roleUtils';
import {
  AppRoute,
  CertificateQuickFilter,
  CertificateSortOption,
  CertificateVerificationStatus,
  CertificateWorkspaceState,
  DashboardNavId,
  IssuedCertificate,
  UserDashboardState,
  UserSession,
} from '../../types/edvoskill';
import { DashboardHeader } from '../dashboard/DashboardHeader';
import { AiCopilotModal, SupportModal } from '../dashboard/DashboardModals';
import { DashboardSidebar } from '../dashboard/DashboardSidebar';
import {
  CertificateDetailModal,
  STATUS_DISPLAY_MAP,
  ShareCertificateModal,
} from './CertificateModals';

interface CertificatesPageProps {
  session: UserSession | null;
  authToken: string | null;
  onOpenCourseDetails: (courseId: string) => void;
  onOpenWorkspace: (courseId: string) => void;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

const VIEW_STATE_OPTIONS: { id: CertificateWorkspaceState; label: string }[] = [
  { id: 'default', label: 'Default Gallery' },
  { id: 'loading', label: 'Loading' },
  { id: 'empty-earned', label: 'No Certificates' },
  { id: 'empty-pending', label: 'No Pending' },
  { id: 'error', label: 'Service Error' },
];

const QUICK_FILTER_OPTIONS: { id: CertificateQuickFilter; label: string }[] = [
  { id: 'all', label: 'All Certificates' },
  { id: 'recent', label: 'Recently Issued' },
  { id: 'edvoskill', label: 'EdvoSkill Academy' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AJ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export const CertificatesPage: React.FC<CertificatesPageProps> = ({
  session,
  authToken,
  onOpenCourseDetails,
  onOpenWorkspace,
  onNavigate,
  onSignOut,
}) => {
  const [workspaceState, setWorkspaceState] = useState<CertificateWorkspaceState>('default');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | CertificateVerificationStatus>('all');
  const [quickFilter, setQuickFilter] = useState<CertificateQuickFilter>('all');
  const [sortBy, setSortBy] = useState<CertificateSortOption>('newest');

  const [detailCertificate, setDetailCertificate] = useState<IssuedCertificate | null>(null);
  const [shareCertificate, setShareCertificate] = useState<IssuedCertificate | null>(null);
  const [announcerMsg, setAnnouncerMsg] = useState('');

  const [downloadBanner, setDownloadBanner] = useState<{
    status: 'preparing' | 'ready' | 'error';
    certTitle: string;
    certId: string;
  } | null>(null);
  const downloadTimerRef = useRef<number | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(2);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);
  const [dashboardSnapshot, setDashboardSnapshot] = useState<UserDashboardState>(
    DEFAULT_USER_DASHBOARD_STATE
  );

  useEffect(() => {
    return () => {
      if (downloadTimerRef.current !== null) {
        window.clearTimeout(downloadTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!authToken) return;
    let cancelled = false;
    fetch('/api/dashboard', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { dashboard?: UserDashboardState } | null) => {
        if (!cancelled && data?.dashboard) {
          setDashboardSnapshot({
            ...DEFAULT_USER_DASHBOARD_STATE,
            ...data.dashboard,
          });
        }
      })
      .catch(() => {
        // Retain static certificate defaults when offline
      });
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  const userName = session?.name || 'Alex Johnson';
  const userEmail = session?.email || 'alex.johnson@edvoskill.edu';
  const userInitials = getInitials(userName);

  const certificates = useMemo(
    () =>
      INITIAL_CERTIFICATES.map((cert) => ({
        ...cert,
        recipient: userName,
      })),
    [userName]
  );

  const metrics = useMemo(
    () => computeCertificateMetrics(certificates, PENDING_CERTIFICATE_COURSES),
    [certificates]
  );

  const filteredCertificates = useMemo(
    () =>
      filterAndSortCertificates(certificates, {
        query: searchQuery,
        category: categoryFilter,
        status: statusFilter,
        quickFilter,
        sortBy,
      }),
    [certificates, searchQuery, categoryFilter, statusFilter, quickFilter, sortBy]
  );

  const handleNavSelect = (navId: DashboardNavId) => {
    setMobileSidebarOpen(false);
    if (navId === 'certificates') return;
    if (navId === 'dashboard') onNavigate('/dashboard');
    else if (navId === 'courses') onOpenWorkspace('full-stack-web');
    else if (navId === 'discover') onNavigate('/courses');
    else if (navId === 'assignments') onNavigate('/assignments');
    else if (navId === 'quizzes') onNavigate('/assessment');
    else if (navId === 'progress') onNavigate('/progress');
    else if (navId === 'live-classes') onNavigate('/live-classroom');
    else if (navId === 'ai-assistant') onNavigate('/ai-assistant');
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setQuickFilter('all');
    setSortBy('newest');
    setAnnouncerMsg('Certificate filters reset.');
  };

  const triggerDownload = (cert: IssuedCertificate) => {
    if (downloadTimerRef.current !== null) {
      window.clearTimeout(downloadTimerRef.current);
    }
    setDownloadBanner({
      status: 'preparing',
      certTitle: cert.title,
      certId: cert.id,
    });

    downloadTimerRef.current = window.setTimeout(() => {
      const content = buildCertificateDocumentText(cert);
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `${cert.id}.txt`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      setDownloadBanner({
        status: 'ready',
        certTitle: cert.title,
        certId: cert.id,
      });
      setAnnouncerMsg(`Certificate PDF record retrieved successfully for ${cert.title}.`);
    }, 500);
  };

  const handleSimulateDownloadError = () => {
    if (downloadTimerRef.current !== null) {
      window.clearTimeout(downloadTimerRef.current);
    }
    setDownloadBanner((prev) =>
      prev
        ? { ...prev, status: 'error' }
        : { status: 'error', certTitle: 'Certificate Document', certId: 'EDV-CERT' }
    );
    setAnnouncerMsg('Certificate download failed.');
  };

  return (
    <div className="min-h-screen bg-background text-on-background flex flex-col lg:flex-row overflow-x-hidden">
      <DashboardSidebar
        activeNav="certificates"
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        userName={userName}
        userInitials={userInitials}
        userRoleLabel={formatRoleLabel(session?.role)}
        isAuthenticated={Boolean(session)}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onCloseMobile={() => setMobileSidebarOpen(false)}
        onSelectNav={handleNavSelect}
        onOpenNotifications={() => onNavigate('/notifications')}
        onOpenHelp={() => setSupportModalOpen(true)}
        onOpenSettings={() => onNavigate('/settings')}
        onNavigate={onNavigate}
        onSignOut={onSignOut}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <DashboardHeader
          pageTitle="My Certificates"
          breadcrumbLabel="Certificates"
          parentCrumb={{ label: getPortalBreadcrumbLabel(session?.role), onClick: () => onNavigate('/dashboard') }}
          userName={userName}
          userEmail={userEmail}
          userInitials={userInitials}
          isAuthenticated={Boolean(session)}
          courses={dashboardSnapshot.courses}
          recommended={RECOMMENDED_DASHBOARD_COURSES}
          unreadCount={unreadCount}
          notifOpen={notifOpen}
          onToggleNotif={() => setNotifOpen((o) => !o)}
          onMarkAllRead={() => setUnreadCount(0)}
          onOpenMobileSidebar={() => setMobileSidebarOpen(true)}
          onOpenAiModal={() => setAiModalOpen(true)}
          onOpenHelp={() => setSupportModalOpen(true)}
          onOpenSettings={() => onNavigate('/settings')}
          onSelectCourse={(courseId) => onOpenCourseDetails(courseId)}
          onSelectRecommended={(rec) => onOpenCourseDetails(rec.id)}
          onNavigate={onNavigate}
          onSignOut={onSignOut}
        />

        <main
          id="certificates-workspace"
          className="flex-1 p-4 sm:p-6 lg:p-8 flex flex-col gap-8 max-w-[1440px] w-full mx-auto"
        >
          <div aria-live="polite" className="sr-only">
            {announcerMsg}
          </div>

          {/* Workspace State Switcher */}
          <div className="rounded-md bg-surface border border-outline-subtle px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="font-label text-label-md text-on-surface-muted">
              Certificate Workspace State:
            </span>
            <div
              className="flex flex-wrap items-center gap-1.5"
              role="group"
              aria-label="Preview certificate workspace states"
            >
              {VIEW_STATE_OPTIONS.map((opt) => {
                const active = workspaceState === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setWorkspaceState(opt.id);
                      setAnnouncerMsg(`Workspace view updated to ${opt.label}`);
                    }}
                    className={`px-2.5 py-1 rounded-DEFAULT font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                      active
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-card border border-outline text-on-surface-muted hover:text-on-surface'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Download Progress / Status Banner */}
          {downloadBanner && (
            <div
              role="status"
              className={`rounded-lg bg-surface-card border p-4 flex flex-wrap items-center justify-between gap-4 ${
                downloadBanner.status === 'error' ? 'border-error/60' : 'border-outline'
              }`}
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className={`material-symbols-outlined text-[22px] ${
                    downloadBanner.status === 'ready'
                      ? 'text-success'
                      : downloadBanner.status === 'error'
                      ? 'text-error'
                      : 'text-secondary'
                  }`}
                >
                  {downloadBanner.status === 'ready'
                    ? 'check_circle'
                    : downloadBanner.status === 'error'
                    ? 'error'
                    : 'downloading'}
                </span>
                <div>
                  <p className="font-label text-label-lg text-on-surface">
                    {downloadBanner.status === 'ready'
                      ? 'Certificate PDF Ready'
                      : downloadBanner.status === 'error'
                      ? 'Certificate Download Failed'
                      : `Retrieving PDF: ${downloadBanner.certTitle}`}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted">
                    {downloadBanner.status === 'ready'
                      ? `${downloadBanner.certTitle} (${downloadBanner.certId}) retrieved successfully.`
                      : downloadBanner.status === 'error'
                      ? 'The document could not be retrieved from the certificate service. Please retry.'
                      : `Authorizing certificate ${downloadBanner.certId} via EdvoSkill Certificate Service...`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                {downloadBanner.status !== 'error' && (
                  <div className="w-36 h-2 rounded-full bg-surface-elevated overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-surface-enter ${
                        downloadBanner.status === 'ready' ? 'w-full bg-success' : 'w-1/2 bg-secondary'
                      }`}
                    />
                  </div>
                )}
                <button
                  type="button"
                  onClick={handleSimulateDownloadError}
                  className="px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Simulate Error
                </button>
                <button
                  type="button"
                  aria-label="Dismiss notification"
                  onClick={() => setDownloadBanner(null)}
                  className="inline-flex items-center justify-center w-8 h-8 rounded-DEFAULT text-on-surface-muted hover:text-on-surface cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                    close
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Loading Skeleton */}
          {workspaceState === 'loading' && (
            <section className="flex flex-col gap-6 animate-pulse" aria-label="Loading certificates">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="h-28 rounded-lg bg-surface-card border border-outline" />
                <div className="h-28 rounded-lg bg-surface-card border border-outline" />
                <div className="h-28 rounded-lg bg-surface-card border border-outline" />
              </div>
              <div className="h-14 rounded-lg bg-surface-card border border-outline" />
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                <div className="h-80 rounded-lg bg-surface-card border border-outline" />
                <div className="h-80 rounded-lg bg-surface-card border border-outline" />
                <div className="h-80 rounded-lg bg-surface-card border border-outline" />
              </div>
            </section>
          )}

          {/* Service Error State */}
          {workspaceState === 'error' && (
            <section className="rounded-lg bg-surface-card border border-error/60 p-10 text-center flex flex-col items-center gap-4">
              <span className="material-symbols-outlined text-[40px] text-error" aria-hidden="true">
                cloud_off
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Certificate Service Unavailable
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                We could not verify or retrieve your certificate records from the issuing service right now. Please try again shortly.
              </p>
              <button
                type="button"
                onClick={() => setWorkspaceState('default')}
                className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
              >
                Retry Connection
              </button>
            </section>
          )}

          {/* Active Gallery & Progress Sections */}
          {workspaceState !== 'loading' && workspaceState !== 'error' && (
            <div className="flex flex-col gap-8">
              {/* Overview Header + 3 Metrics */}
              <section className="flex flex-col gap-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div className="flex flex-col gap-1.5">
                    <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background text-balance">
                      Your Achievements, Recognized.
                    </h1>
                    <p className="font-body text-body-md text-on-surface-muted max-w-2xl text-pretty">
                      Explore your earned certificates and celebrate the skills and knowledge you&apos;ve developed.
                    </p>
                  </div>
                  <span className="font-label text-label-md text-on-surface-muted">
                    {session?.role === 'professional'
                      ? 'Verified Career Credentials · EdvoSkill Registry'
                      : 'Verified Academic Records · EdvoSkill Registry'}
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-5 items-stretch">
                  <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-3 h-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-md text-on-surface-muted">
                        Certificates Earned
                      </span>
                      <span className="material-symbols-outlined text-[20px] text-highlight" aria-hidden="true">
                        workspace_premium
                      </span>
                    </div>
                    <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                      {workspaceState === 'empty-earned' ? 0 : metrics.earnedTotal}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      {workspaceState === 'empty-earned'
                        ? 'Complete eligible courses to earn credentials'
                        : `Issued records (${metrics.verifiedCount} Verified, ${metrics.pendingVerificationCount} Pending, ${metrics.revokedCount} Revoked)`}
                    </p>
                  </div>

                  <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-3 h-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-md text-on-surface-muted">
                        Courses Completed
                      </span>
                      <span className="material-symbols-outlined text-[20px] text-secondary" aria-hidden="true">
                        task_alt
                      </span>
                    </div>
                    <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                      {metrics.coursesCompletedCount}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      {metrics.earnedTotal} certificate-eligible courses completed
                    </p>
                  </div>

                  <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-3 h-full">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-label text-label-md text-on-surface-muted">
                        Pending Certificates
                      </span>
                      <span className="material-symbols-outlined text-[20px] text-warning" aria-hidden="true">
                        pending_actions
                      </span>
                    </div>
                    <p className="font-headline text-headline-lg text-on-surface tabular-nums">
                      {workspaceState === 'empty-pending' ? 0 : metrics.pendingCoursesCount}
                    </p>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Courses awaiting final eligibility requirements
                    </p>
                  </div>
                </div>
              </section>

              {/* Empty Earned State */}
              {workspaceState === 'empty-earned' ? (
                <section className="rounded-lg bg-surface-card border border-outline p-10 text-center flex flex-col items-center gap-4">
                  <div className="w-14 h-14 rounded-full bg-primary-container border border-primary/40 flex items-center justify-center text-on-primary-container">
                    <span className="material-symbols-outlined text-[28px]" aria-hidden="true">
                      workspace_premium
                    </span>
                  </div>
                  <h2 className="font-headline text-headline-sm text-on-surface text-balance">
                    Your First Certificate Starts Here
                  </h2>
                  <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                    Complete an eligible course to earn your first EdvoSkill certificate.
                  </p>
                  <button
                    type="button"
                    onClick={() => onNavigate('/courses')}
                    className="px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-label-lg hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer transition-opacity"
                  >
                    Explore Courses
                  </button>
                </section>
              ) : (
                /* Certificates Gallery + Filter Bar */
                <section className="flex flex-col gap-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-baseline gap-3">
                      <h2 className="font-headline text-headline-md text-on-background">
                        My Certificates
                      </h2>
                      <span className="font-label text-label-md text-on-surface-muted tabular-nums">
                        · {filteredCertificates.length} shown
                      </span>
                    </div>
                  </div>

                  {/* Filter & Search Toolbar */}
                  <div className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col gap-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-3 items-center">
                      <div className="relative xl:col-span-4">
                        <label htmlFor="cert-search-input" className="sr-only">
                          Search certificates by name, course, or ID
                        </label>
                        <span
                          className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        >
                          search
                        </span>
                        <input
                          id="cert-search-input"
                          type="search"
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          placeholder="Search by title, course, or certificate ID..."
                          className="w-full pl-9 pr-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus:ring-2 focus:ring-primary/30 focus:outline-none font-body text-body-sm"
                        />
                      </div>

                      <div className="xl:col-span-3">
                        <label htmlFor="filter-category" className="sr-only">
                          Filter by course category
                        </label>
                        <select
                          id="filter-category"
                          value={categoryFilter}
                          onChange={(e) => setCategoryFilter(e.target.value)}
                          className="w-full px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 font-body text-body-sm"
                        >
                          <option value="all">All Categories</option>
                          {CERTIFICATE_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="xl:col-span-2">
                        <label htmlFor="filter-status" className="sr-only">
                          Filter by verification status
                        </label>
                        <select
                          id="filter-status"
                          value={statusFilter}
                          onChange={(e) =>
                            setStatusFilter(e.target.value as 'all' | CertificateVerificationStatus)
                          }
                          className="w-full px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 font-body text-body-sm"
                        >
                          <option value="all">All Statuses</option>
                          <option value="verified">Verified</option>
                          <option value="pending">Verification Pending</option>
                          <option value="revoked">Revoked</option>
                        </select>
                      </div>

                      <div className="xl:col-span-2">
                        <label htmlFor="sort-certs" className="sr-only">
                          Sort certificates
                        </label>
                        <select
                          id="sort-certs"
                          value={sortBy}
                          onChange={(e) => setSortBy(e.target.value as CertificateSortOption)}
                          className="w-full px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus:ring-2 focus:ring-primary/30 font-body text-body-sm"
                        >
                          <option value="newest">Newest First</option>
                          <option value="oldest">Oldest First</option>
                          <option value="alpha">Alphabetical</option>
                        </select>
                      </div>

                      <div className="xl:col-span-1 flex justify-end">
                        <button
                          type="button"
                          onClick={handleResetFilters}
                          className="w-full xl:w-auto px-3 py-2 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Reset
                        </button>
                      </div>
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-2 pt-2 border-t border-outline-subtle"
                      role="group"
                      aria-label="Quick certificate filters"
                    >
                      {QUICK_FILTER_OPTIONS.map((qf) => {
                        const active = quickFilter === qf.id;
                        return (
                          <button
                            key={qf.id}
                            type="button"
                            aria-pressed={active}
                            onClick={() => setQuickFilter(qf.id)}
                            className={`px-3 py-1.5 rounded-DEFAULT font-label text-label-md whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                              active
                                ? 'bg-primary text-on-primary'
                                : 'bg-surface border border-outline text-on-surface-muted hover:text-on-surface'
                            }`}
                          >
                            {qf.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Certificate Cards Grid or No Search Results */}
                  {filteredCertificates.length === 0 ? (
                    <div className="rounded-lg bg-surface-card border border-outline p-10 text-center flex flex-col items-center gap-4">
                      <span
                        className="material-symbols-outlined text-[36px] text-on-surface-muted"
                        aria-hidden="true"
                      >
                        search_off
                      </span>
                      <h3 className="font-headline text-headline-sm text-on-surface">
                        No Matching Certificates
                      </h3>
                      <p className="font-body text-body-sm text-on-surface-muted max-w-md text-pretty">
                        No issued certificates match your current search or filter criteria.
                      </p>
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-lg whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Reset Filters
                      </button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 items-stretch">
                      {filteredCertificates.map((cert) => {
                        const statusMeta = STATUS_DISPLAY_MAP[cert.status];
                        const canShare = cert.status === 'verified';
                        return (
                          <article
                            key={cert.id}
                            className="rounded-lg bg-surface-card border border-outline hover:border-primary/70 transition-colors duration-state-change p-5 flex flex-col justify-between gap-4 h-full"
                          >
                            <div className="flex flex-col gap-4">
                              {/* Miniature Certificate Diploma Sheet */}
                              <div className="rounded-md bg-on-background text-background p-4 border border-primary/30 flex flex-col justify-between gap-3 aspect-[1.5/1]">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="font-label text-label-sm text-primary">
                                    EdvoSkill Certificate
                                  </span>
                                  <span className="font-label text-label-sm text-background/60 tabular-nums">
                                    {cert.id}
                                  </span>
                                </div>
                                <div className="my-auto">
                                  <p className="font-body text-body-sm text-background/70">
                                    Awarded to {cert.recipient}
                                  </p>
                                  <p className="font-headline text-title-md text-background leading-snug mt-0.5 text-balance">
                                    {cert.title}
                                  </p>
                                </div>
                                <div className="flex items-center justify-between gap-2 pt-2 border-t border-background/15 font-label text-label-sm text-background/70">
                                  <span>{cert.instructor}</span>
                                  <span className="tabular-nums">{cert.issueDate}</span>
                                </div>
                              </div>

                              {/* Certificate Metadata */}
                              <div className="flex flex-col gap-1.5">
                                <h3 className="font-label text-label-lg text-on-surface">
                                  {cert.title}
                                </h3>
                                <div className="flex flex-wrap items-center gap-2 font-body text-body-sm text-on-surface-muted">
                                  <span
                                    className={`inline-flex items-center gap-1 font-label text-label-md ${statusMeta.textClass}`}
                                  >
                                    <span
                                      className="material-symbols-outlined text-[15px]"
                                      aria-hidden="true"
                                    >
                                      {statusMeta.icon}
                                    </span>
                                    <span>{statusMeta.label}</span>
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums">{cert.issueDate}</span>
                                </div>
                                <div className="flex items-center justify-between gap-2 font-body text-body-sm text-on-surface-muted">
                                  <span className="truncate">
                                    {cert.issuer} · {cert.category}
                                  </span>
                                  <span className="font-label text-label-sm tabular-nums whitespace-nowrap shrink-0">
                                    {cert.hoursLabel}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-outline-subtle">
                              <button
                                type="button"
                                onClick={() => setDetailCertificate(cert)}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <span>View Details</span>
                              </button>
                              <button
                                type="button"
                                aria-label={`Download ${cert.title} PDF`}
                                onClick={() => triggerDownload(cert)}
                                className="inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT bg-surface border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer"
                              >
                                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                  download
                                </span>
                              </button>
                              {canShare && (
                                <button
                                  type="button"
                                  aria-label={`Share ${cert.title}`}
                                  onClick={() => setShareCertificate(cert)}
                                  className="inline-flex items-center justify-center w-9 h-9 rounded-DEFAULT bg-surface border border-outline text-on-surface hover:bg-surface-elevated cursor-pointer"
                                >
                                  <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                                    share
                                  </span>
                                </button>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              )}

              {/* Certificates in Progress */}
              <section className="flex flex-col gap-5 pt-2 border-t border-outline-subtle">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="font-headline text-headline-md text-on-background">
                      Certificates in Progress
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Complete all required lessons and assessments to unlock certificate eligibility.
                    </p>
                  </div>
                </div>

                {workspaceState === 'empty-pending' ? (
                  <div className="rounded-lg bg-surface-card border border-outline p-6 flex items-center gap-3">
                    <span
                      className="material-symbols-outlined text-[24px] text-on-surface-muted shrink-0"
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      There are currently no courses with pending certificate eligibility awaiting issuance.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
                    {PENDING_CERTIFICATE_COURSES.map((pending) => (
                      <article
                        key={pending.id}
                        className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4 h-full"
                      >
                        <div className="flex flex-col gap-3">
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <span
                                className={`font-label text-label-md ${
                                  pending.categoryTone === 'highlight'
                                    ? 'text-highlight'
                                    : 'text-secondary'
                                }`}
                              >
                                {pending.category}
                              </span>
                              <h3 className="font-headline text-headline-sm text-on-surface mt-0.5">
                                {pending.title}
                              </h3>
                            </div>
                            <span className="inline-flex items-center gap-1 font-label text-label-md text-warning whitespace-nowrap shrink-0">
                              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                                pending_actions
                              </span>
                              <span>Requirements Incomplete</span>
                            </span>
                          </div>

                          <div className="flex flex-col gap-1.5">
                            <div className="flex items-center justify-between font-label text-label-md">
                              <span className="text-on-surface-muted">Course Progress</span>
                              <span className="text-on-surface tabular-nums">
                                {pending.progressPercent}%
                              </span>
                            </div>
                            <div
                              className="w-full h-2 rounded-full bg-surface-elevated overflow-hidden"
                              role="progressbar"
                              aria-valuenow={pending.progressPercent}
                              aria-valuemin={0}
                              aria-valuemax={100}
                              aria-label={`${pending.title} progress`}
                            >
                              <div
                                style={{ width: `${pending.progressPercent}%` }}
                                className={`h-full rounded-full ${
                                  pending.progressTone === 'primary' ? 'bg-primary' : 'bg-secondary'
                                }`}
                              />
                            </div>
                          </div>

                          <div className="pt-2 border-t border-outline-subtle flex flex-col gap-2">
                            <p className="font-label text-label-md text-on-surface">
                              Remaining Requirements
                            </p>
                            <ul className="flex flex-col gap-1.5 font-body text-body-sm text-on-surface-muted">
                              {pending.requirements.map((req) => (
                                <li key={req} className="flex items-center gap-2">
                                  <span
                                    className="material-symbols-outlined text-[16px] text-warning shrink-0"
                                    aria-hidden="true"
                                  >
                                    radio_button_unchecked
                                  </span>
                                  <span>{req}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-3 pt-3 border-t border-outline-subtle">
                          <span className="font-body text-body-sm text-on-surface-muted">
                            Issued after verification
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenWorkspace(pending.courseId)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md hover:opacity-90 whitespace-nowrap shrink-0 cursor-pointer transition-opacity"
                          >
                            <span>Continue Learning</span>
                            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                              arrow_forward
                            </span>
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </main>
      </div>

      <CertificateDetailModal
        certificate={detailCertificate}
        onClose={() => setDetailCertificate(null)}
        onDownload={triggerDownload}
        onOpenShare={(cert) => setShareCertificate(cert)}
        onAnnounce={(msg) => setAnnouncerMsg(msg)}
      />

      <ShareCertificateModal
        certificate={shareCertificate}
        onClose={() => setShareCertificate(null)}
        onAnnounce={(msg) => setAnnouncerMsg(msg)}
      />

      <AiCopilotModal open={aiModalOpen} onClose={() => setAiModalOpen(false)} />

      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
