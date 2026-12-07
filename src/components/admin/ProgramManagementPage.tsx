import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ADMIN_NAV_ITEMS,
  canAccessAdminDashboard,
} from '../../data/adminDashboardData';
import {
  ADMIN_PROGRAM_CATEGORIES,
  ADMIN_PROGRAM_INSTITUTIONS,
  ADMIN_PROGRAM_LEVELS,
  ADMIN_PROGRAM_MODES,
  CATALOG_ELIGIBLE_COURSES,
  PROGRAM_CATEGORY_DISTRIBUTION,
  PROGRAM_ENROLLMENT_TRENDS,
  addCourseToProgramRecord,
  applyBulkProgramAction,
  applyProgramStatusMutation,
  buildAdminProgramsCsv,
  cloneAdminManagedPrograms,
  computeProgramOverviewMetrics,
  createOrUpdateProgramRecord,
  filterAndSortAdminPrograms,
  validateCreateProgramInput,
} from '../../data/programManagementData';
import {
  AdminManagedProgramRecord,
  AdminNavId,
  AdminProgramCategory,
  AdminProgramDeliveryMode,
  AdminProgramDetailTabId,
  AdminProgramLevel,
  AdminProgramSortBy,
  AdminProgramStatus,
  AdminProgramTabId,
  AdminProgramWorkspaceView,
  AppRoute,
  CreateAdminProgramInput,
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

interface ProgramManagementPageProps {
  session: UserSession | null;
  authToken?: string | null;
  onNavigate: (route: AppRoute) => void;
  onSignOut: () => void;
}

type ModalMode =
  | { kind: 'bulk'; action: 'publish' | 'suspend' | 'archive'; title: string }
  | { kind: 'status'; programId: string; title: string }
  | { kind: 'add-course'; programId: string; title: string }
  | { kind: 'preview'; programId: string; title: string };

const DEFAULT_CREATE_FORM: CreateAdminProgramInput = {
  name: '',
  code: '',
  category: 'Computer Science & AI',
  level: 'Graduate',
  targetAudience: '',
  description: '',
  institution: 'Northbridge Academy (INS-1042)',
  duration: '24 Weeks (2 Terms)',
  deliveryMode: 'Hybrid Cohort',
  language: 'English',
  maxCapacity: 250,
  requireInstitutionApproval: true,
  visibleInCatalog: true,
  selectedCourseIds: ['crs-301', 'crs-308', 'crs-319'],
};

export const ProgramManagementPage: React.FC<ProgramManagementPageProps> = ({
  session,
  authToken,
  onNavigate,
  onSignOut,
}) => {
  const hasAdminAccess = canAccessAdminDashboard(session);

  const [programs, setPrograms] = useState<AdminManagedProgramRecord[]>(() =>
    cloneAdminManagedPrograms()
  );
  const [viewState, setViewState] = useState<AdminProgramWorkspaceView>('default');
  const [activeTab, setActiveTab] = useState<AdminProgramTabId>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [institutionFilter, setInstitutionFilter] = useState('all');
  const [levelFilter, setLevelFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [modeFilter, setModeFilter] = useState('all');
  const [sortBy, setSortBy] = useState<AdminProgramSortBy>('updated');
  const [advancedOpen, setAdvancedOpen] = useState(false);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedProgramId, setSelectedProgramId] = useState<string>('PRG-2026-104');
  const [detailTab, setDetailTab] = useState<AdminProgramDetailTabId>('overview');

  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);
  const [trendTimeframe, setTrendTimeframe] = useState<'6m' | '12m'>('6m');

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [supportModalOpen, setSupportModalOpen] = useState(false);

  const [toast, setToast] = useState<{ message: string; icon: string } | null>(null);

  // Create / Edit Program form state
  const [editingProgramId, setEditingProgramId] = useState<string | null>(null);
  const [formState, setFormState] = useState<CreateAdminProgramInput>(DEFAULT_CREATE_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittingForm, setSubmittingForm] = useState(false);

  // Confirmation / Action Modal state
  const [modalMode, setModalMode] = useState<ModalMode | null>(null);
  const [modalReason, setModalReason] = useState('');
  const [modalStatusTarget, setModalStatusTarget] = useState<AdminProgramStatus>('Active');
  const [modalCourseId, setModalCourseId] = useState<string>(CATALOG_ELIGIBLE_COURSES[0].id);
  const [modalError, setModalError] = useState<string | null>(null);

  const institutionSelectRef = useRef<HTMLSelectElement | null>(null);

  useEffect(() => {
    if (!hasAdminAccess || !authToken) return;
    let cancelled = false;
    fetch('/api/admin/programs', {
      headers: { Authorization: `Bearer ${authToken}` },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { programs?: AdminManagedProgramRecord[] } | null) => {
        if (!cancelled && data && Array.isArray(data.programs) && data.programs.length > 0) {
          setPrograms(data.programs);
        }
      })
      .catch(() => {
        // Keep seeded dataset on transient error
      });
    return () => {
      cancelled = true;
    };
  }, [hasAdminAccess, authToken]);

  const notify = (message: string, icon = 'check_circle') => {
    setToast({ message, icon });
  };

  const overviewMetrics = useMemo(() => computeProgramOverviewMetrics(programs), [programs]);

  const filteredPrograms = useMemo(() => {
    if (viewState === 'empty') return [];
    return filterAndSortAdminPrograms(programs, {
      tab: activeTab,
      searchQuery,
      institutionFilter,
      levelFilter,
      categoryFilter,
      modeFilter,
      sortBy,
    });
  }, [
    programs,
    viewState,
    activeTab,
    searchQuery,
    institutionFilter,
    levelFilter,
    categoryFilter,
    modeFilter,
    sortBy,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredPrograms.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedPrograms = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredPrograms.slice(start, start + pageSize);
  }, [filteredPrograms, safePage, pageSize]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery, institutionFilter, levelFilter, categoryFilter, modeFilter, sortBy, pageSize]);

  const selectedProgram = useMemo(
    () => programs.find((p) => p.id === selectedProgramId) || programs[0] || null,
    [programs, selectedProgramId]
  );

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allVisibleSelected =
    paginatedPrograms.length > 0 && paginatedPrograms.every((p) => selectedSet.has(p.id));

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
              admin_panel_settings
            </span>
          </span>
          <div className="space-y-2">
            <h1 className="font-headline text-headline-md text-on-surface">
              Program Access Restricted
            </h1>
            <p className="font-body text-body-md text-on-surface-muted">
              Academic program governance requires an active Administrator account. Your current role
              does not grant access to modify institutional programs.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate(session ? '/dashboard' : '/login')}
              className="px-5 py-2.5 rounded-md bg-primary hover:bg-primary/90 text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap"
            >
              {session ? 'Return to Dashboard' : 'Sign In as Administrator'}
            </button>
          </div>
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
    if (navId === 'program-management') {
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
        const res = await fetch('/api/admin/programs', {
          headers: { Authorization: `Bearer ${authToken}` },
        });
        if (res.ok) {
          const data = (await res.json()) as { programs?: AdminManagedProgramRecord[] };
          if (Array.isArray(data.programs)) setPrograms(data.programs);
        }
      } catch {
        // Retain current state on transient network errors
      }
    }
    notify('Program directory synchronized with backend records.');
  };

  const triggerCsvDownload = (rows: AdminManagedProgramRecord[], filename: string) => {
    const csv = buildAdminProgramsCsv(rows);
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

  const handleExportPrograms = () => {
    const rows = filteredPrograms.length > 0 ? filteredPrograms : programs;
    triggerCsvDownload(rows, 'edvoskill-programs-export.csv');
    notify(`Exported ${rows.length} academic program record(s) to CSV.`, 'download_done');
  };

  const handleExportSelected = () => {
    const rows = programs.filter((p) => selectedSet.has(p.id));
    if (rows.length === 0) return;
    triggerCsvDownload(rows, 'edvoskill-selected-programs.csv');
    notify(`Exported ${rows.length} selected program(s) to CSV.`, 'download_done');
  };

  const handleClearFilters = () => {
    setActiveTab('all');
    setSearchQuery('');
    setInstitutionFilter('all');
    setLevelFilter('all');
    setCategoryFilter('all');
    setModeFilter('all');
    setSortBy('updated');
    setViewState('default');
    notify('Program directory filters cleared.');
  };

  const handleOpenCreate = () => {
    setEditingProgramId(null);
    setFormState(DEFAULT_CREATE_FORM);
    setFormError(null);
    setViewState('create');
  };

  const handleOpenEdit = (program: AdminManagedProgramRecord) => {
    setEditingProgramId(program.id);
    setFormState({
      name: program.name,
      code: program.id,
      category: program.category,
      level: program.level,
      targetAudience: program.targetAudience,
      description: program.description,
      institution: `${program.institution} (${program.institutionCode})`,
      duration: program.duration,
      deliveryMode: program.deliveryMode,
      language: program.language,
      maxCapacity: program.maxCapacity,
      requireInstitutionApproval: program.requireInstitutionApproval,
      visibleInCatalog: program.visibleInCatalog,
      selectedCourseIds: program.linkedCourses.map((c) => c.id),
    });
    setFormError(null);
    setViewState('create');
  };

  const handleOpenDetails = (programId: string) => {
    setSelectedProgramId(programId);
    setDetailTab('overview');
    setViewState('details');
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleSet = new Set(paginatedPrograms.map((p) => p.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      const merged = new Set(selectedIds);
      paginatedPrograms.forEach((p) => merged.add(p.id));
      setSelectedIds(Array.from(merged));
    }
  };

  const toggleCourseSelection = (courseId: string) => {
    setFormState((prev) => {
      const exists = prev.selectedCourseIds.includes(courseId);
      const next = exists
        ? prev.selectedCourseIds.filter((id) => id !== courseId)
        : [...prev.selectedCourseIds, courseId];
      return { ...prev, selectedCourseIds: next };
    });
  };

  const submitProgramForm = async (saveAsDraft: boolean) => {
    const payload: CreateAdminProgramInput = { ...formState, saveAsDraft };
    const err = validateCreateProgramInput(payload);
    if (err) {
      setFormError(err);
      return;
    }
    setFormError(null);
    setSubmittingForm(true);

    try {
      if (authToken) {
        if (editingProgramId) {
          const res = await fetch(`/api/admin/programs/${encodeURIComponent(editingProgramId)}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ programInput: payload }),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              program?: AdminManagedProgramRecord;
              programs?: AdminManagedProgramRecord[];
            };
            if (Array.isArray(data.programs)) setPrograms(data.programs);
            setSubmittingForm(false);
            setEditingProgramId(null);
            setViewState('default');
            notify(
              saveAsDraft
                ? `${payload.name.trim()} updated and saved as Draft.`
                : `${payload.name.trim()} updated and published to catalog.`
            );
            return;
          }
        } else {
          const res = await fetch('/api/admin/programs', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify(payload),
          });
          if (res.ok) {
            const data = (await res.json()) as {
              program?: AdminManagedProgramRecord;
              programs?: AdminManagedProgramRecord[];
            };
            if (Array.isArray(data.programs)) setPrograms(data.programs);
            setSubmittingForm(false);
            setEditingProgramId(null);
            setViewState('default');
            notify(
              saveAsDraft
                ? `${data.program?.name || payload.name.trim()} saved as Draft.`
                : `${data.program?.name || payload.name.trim()} published and logged in audit trail.`
            );
            return;
          }
        }
      }
    } catch {
      // Fallback to local state mutation if offline
    }

    const { nextPrograms, record } = createOrUpdateProgramRecord(
      programs,
      payload,
      adminName,
      editingProgramId
    );
    setPrograms(nextPrograms);
    setSubmittingForm(false);
    setEditingProgramId(null);
    setViewState('default');
    notify(
      saveAsDraft
        ? `${record.name} saved as Draft.`
        : `${record.name} published to ${record.institution} catalog.`
    );
  };

  const openBulkModal = (action: 'publish' | 'suspend' | 'archive', title: string) => {
    setModalError(null);
    setModalReason('');
    setModalMode({ kind: 'bulk', action, title });
  };

  const openStatusModal = (program: AdminManagedProgramRecord) => {
    setModalError(null);
    setModalReason('');
    setModalStatusTarget(program.status === 'Active' ? 'Suspended' : 'Active');
    setModalMode({
      kind: 'status',
      programId: program.id,
      title: 'Change Program Lifecycle Status',
    });
  };

  const openAddCourseModal = (program: AdminManagedProgramRecord) => {
    setModalError(null);
    setModalReason('');
    const unlinked =
      CATALOG_ELIGIBLE_COURSES.find(
        (c) => !program.linkedCourses.some((linked) => linked.id === c.id)
      ) || CATALOG_ELIGIBLE_COURSES[0];
    setModalCourseId(unlinked.id);
    setModalMode({
      kind: 'add-course',
      programId: program.id,
      title: 'Add Existing Course to Program',
    });
  };

  const openPreviewModal = (program: AdminManagedProgramRecord) => {
    setModalError(null);
    setModalMode({
      kind: 'preview',
      programId: program.id,
      title: 'Preview Program Catalog Entry',
    });
  };

  const handleConfirmModal = async () => {
    if (!modalMode) return;

    if (modalMode.kind === 'preview') {
      setModalMode(null);
      notify('Program catalog preview verified.');
      return;
    }

    if (modalMode.kind === 'add-course') {
      const targetId = modalMode.programId;
      if (authToken) {
        try {
          const res = await fetch(`/api/admin/programs/${encodeURIComponent(targetId)}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ addCourseId: modalCourseId }),
          });
          if (res.ok) {
            const data = (await res.json()) as { programs?: AdminManagedProgramRecord[] };
            if (Array.isArray(data.programs)) setPrograms(data.programs);
            setModalMode(null);
            notify('Eligible course linked to program curriculum.');
            return;
          }
        } catch {
          // Local update fallback
        }
      }
      setPrograms((prev) => addCourseToProgramRecord(prev, targetId, modalCourseId, adminName));
      setModalMode(null);
      notify('Eligible course linked to program curriculum.');
      return;
    }

    const cleanReason = modalReason.trim();
    if (
      (modalMode.kind === 'bulk' &&
        (modalMode.action === 'suspend' || modalMode.action === 'archive') &&
        !cleanReason) ||
      (modalMode.kind === 'status' &&
        (modalStatusTarget === 'Suspended' || modalStatusTarget === 'Archived') &&
        !cleanReason)
    ) {
      setModalError('An administrative audit reason is required for this lifecycle change.');
      return;
    }

    if (modalMode.kind === 'bulk') {
      const action = modalMode.action;
      if (selectedIds.length === 0) {
        setModalMode(null);
        return;
      }
      if (authToken) {
        try {
          const res = await fetch('/api/admin/programs/bulk', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ programIds: selectedIds, action, reason: cleanReason }),
          });
          if (res.ok) {
            const data = (await res.json()) as { programs?: AdminManagedProgramRecord[] };
            if (Array.isArray(data.programs)) setPrograms(data.programs);
            setSelectedIds([]);
            setModalMode(null);
            notify(`Bulk ${action} applied and recorded in audit log.`);
            return;
          }
        } catch {
          // Local fallback
        }
      }
      setPrograms((prev) =>
        applyBulkProgramAction(prev, selectedIds, action, adminName, cleanReason)
      );
      setSelectedIds([]);
      setModalMode(null);
      notify(`Bulk ${action} applied and recorded in audit log.`);
      return;
    }

    if (modalMode.kind === 'status') {
      const targetId = modalMode.programId;
      if (authToken) {
        try {
          const res = await fetch(`/api/admin/programs/${encodeURIComponent(targetId)}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${authToken}`,
            },
            body: JSON.stringify({ status: modalStatusTarget, reason: cleanReason }),
          });
          if (res.ok) {
            const data = (await res.json()) as { programs?: AdminManagedProgramRecord[] };
            if (Array.isArray(data.programs)) setPrograms(data.programs);
            setModalMode(null);
            notify(`Program lifecycle updated to ${modalStatusTarget} and logged.`);
            return;
          }
        } catch {
          // Local fallback
        }
      }
      setPrograms((prev) =>
        applyProgramStatusMutation(prev, targetId, modalStatusTarget, adminName, cleanReason)
      );
      setModalMode(null);
      notify(`Program lifecycle updated to ${modalStatusTarget} and logged.`);
    }
  };

  const renderStatusBadge = (status: AdminProgramStatus) => {
    if (status === 'Active') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-success/15 text-success font-label text-label-sm whitespace-nowrap">
          Active
        </span>
      );
    }
    if (status === 'Pending Review') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-warning/15 text-warning font-label text-label-sm whitespace-nowrap">
          Pending Review
        </span>
      );
    }
    if (status === 'Draft') {
      return (
        <span className="px-2.5 py-0.5 rounded-full bg-surface-elevated text-highlight border border-outline font-label text-label-sm whitespace-nowrap">
          Draft
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full bg-error/10 border border-error/25 text-error font-label text-label-sm whitespace-nowrap">
        {status}
      </span>
    );
  };

  const activeTrends = PROGRAM_ENROLLMENT_TRENDS[trendTimeframe];

  return (
    <div className="min-h-screen bg-background text-on-background flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Left Sidebar Navigation */}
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
                const isActive = item.id === 'program-management';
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
              <p className="font-label text-label-sm text-secondary">Catalog Governance Active</p>
              <p className="font-body text-body-sm text-on-surface-muted mt-0.5 tabular-nums">
                {overviewMetrics.totalPrograms} Programs · {overviewMetrics.associatedInstitutions}{' '}
                Institutions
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
              <span className="text-on-surface font-medium">Program Management</span>
            </div>
          </div>

          <div className="flex-1 max-w-md hidden md:block">
            <label htmlFor="header-program-search" className="sr-only">
              Global search programs
            </label>
            <div className="relative">
              <span
                className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                id="header-program-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (viewState !== 'default') setViewState('default');
                }}
                placeholder="Search academic programs, institutions, or IDs..."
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

        {/* Main Workspace Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1600px] w-full mx-auto flex flex-col gap-6">
          {/* Workspace State Switcher Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-md bg-surface border border-outline-subtle px-4 py-2.5">
            <div className="flex items-center gap-2">
              <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                layers
              </span>
              <span className="font-label text-label-md text-on-surface-muted">
                Program Workspace View:
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Workspace state selector">
              {(
                [
                  { id: 'default', label: 'Directory' },
                  { id: 'create', label: 'Create Program' },
                  { id: 'details', label: 'Program Details' },
                  { id: 'empty', label: 'Empty' },
                  { id: 'loading', label: 'Loading' },
                  { id: 'error', label: 'Error' },
                  { id: 'denied', label: 'Restricted' },
                ] as { id: AdminProgramWorkspaceView; label: string }[]
              ).map((item) => {
                const active = viewState === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      if (item.id === 'create') {
                        handleOpenCreate();
                      } else {
                        setViewState(item.id);
                      }
                    }}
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

          {/* Live Toast Feedback Banner */}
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

          {/* Loading Skeleton View */}
          {viewState === 'loading' && (
            <section aria-label="Loading academic programs" className="flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className="h-28 rounded-lg bg-surface-card border border-outline animate-pulse"
                  />
                ))}
              </div>
              <div className="h-96 rounded-lg bg-surface-card border border-outline animate-pulse" />
            </section>
          )}

          {/* Error State View */}
          {viewState === 'error' && (
            <section
              aria-label="Program directory error"
              className="rounded-lg bg-surface-card border border-error/40 p-8 flex flex-col items-center text-center gap-3"
            >
              <span className="w-12 h-12 rounded-full bg-error/15 text-error inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  cloud_off
                </span>
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">Unable to Load Programs</h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                A network or backend error prevented retrieving academic program records. Your session
                remains intact.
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

          {/* Restricted Access Simulation View */}
          {viewState === 'denied' && (
            <section
              aria-label="Restricted program access"
              className="rounded-lg bg-surface-card border border-warning/40 p-8 flex flex-col items-center text-center gap-3"
            >
              <span className="w-12 h-12 rounded-full bg-warning/15 text-warning inline-flex items-center justify-center">
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  lock
                </span>
              </span>
              <h2 className="font-headline text-headline-sm text-on-surface">
                Program Access Restricted
              </h2>
              <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                This simulated role view restricts modifying academic program configurations across
                institutions. Contact a Super Administrator for access.
              </p>
              <button
                type="button"
                onClick={() => setViewState('default')}
                className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-lg cursor-pointer whitespace-nowrap"
              >
                Return to Directory
              </button>
            </section>
          )}

          {/* VIEW 1: PROGRAM DIRECTORY WORKSPACE */}
          {(viewState === 'default' || viewState === 'empty') && (
            <div className="flex flex-col gap-6">
              {/* Page Header */}
              <section className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="flex flex-col gap-1">
                  <h1 className="font-headline text-headline-lg-mobile sm:text-headline-lg text-on-background">
                    Program Management
                  </h1>
                  <p className="font-body text-body-md text-on-surface-muted max-w-2xl">
                    Create, organize, and manage academic programs and their associated courses across
                    EdvoSkill institutions.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => institutionSelectRef.current?.focus()}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                      apartment
                    </span>
                    <span>Institution Filter</span>
                  </button>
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
                    onClick={handleExportPrograms}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-md bg-surface-card border border-outline text-on-surface hover:bg-surface-elevated font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      download
                    </span>
                    <span>Export Programs</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleOpenCreate}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary hover:bg-primary/90 text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      add
                    </span>
                    <span>Create Program</span>
                  </button>
                </div>
              </section>

              {/* Six Program Overview Metric Cards */}
              <section
                aria-label="Program overview metrics"
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Programs
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                      school
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {overviewMetrics.totalPrograms.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-secondary tabular-nums">
                    12 academic categories
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Active Programs
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-success" aria-hidden="true">
                      verified
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {overviewMetrics.activePrograms.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-success tabular-nums">
                    {overviewMetrics.totalPrograms > 0
                      ? ((overviewMetrics.activePrograms / overviewMetrics.totalPrograms) * 100).toFixed(1)
                      : '0.0'}
                    % live catalog
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Draft Programs
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-on-surface-muted" aria-hidden="true">
                      edit_note
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {overviewMetrics.draftPrograms.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Saved in authoring
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Pending Review
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-warning" aria-hidden="true">
                      hourglass_top
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {overviewMetrics.pendingReview.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-warning tabular-nums">
                    Awaiting approval
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Associated Institutions
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-secondary" aria-hidden="true">
                      apartment
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {overviewMetrics.associatedInstitutions.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Offering active tracks
                  </p>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-4 flex flex-col justify-between gap-2 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-label text-label-md text-on-surface-muted">
                      Total Enrollments
                    </span>
                    <span className="material-symbols-outlined text-[18px] text-highlight" aria-hidden="true">
                      groups
                    </span>
                  </div>
                  <p className="font-headline text-headline-md text-on-surface tabular-nums">
                    {overviewMetrics.totalEnrollments.toLocaleString()}
                  </p>
                  <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                    Enrollment records
                  </p>
                </article>
              </section>

              {/* Program Directory Card */}
              <section className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col">
                {/* Status Tabs */}
                <div
                  className="border-b border-outline px-4 sm:px-5 pt-3 flex items-center gap-1 overflow-x-auto"
                  role="tablist"
                  aria-label="Program status filters"
                >
                  {(
                    [
                      { id: 'all', label: 'All Programs', count: overviewMetrics.totalPrograms },
                      { id: 'Active', label: 'Active', count: overviewMetrics.activePrograms },
                      { id: 'Draft', label: 'Drafts', count: overviewMetrics.draftPrograms },
                      {
                        id: 'Pending Review',
                        label: 'Pending Review',
                        count: overviewMetrics.pendingReview,
                      },
                      { id: 'Archived', label: 'Archived', count: overviewMetrics.archivedPrograms },
                    ] as { id: AdminProgramTabId; label: string; count: number }[]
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
                        className={`px-3.5 py-2.5 border-b-2 font-label text-label-lg whitespace-nowrap cursor-pointer transition-colors ${
                          selected
                            ? 'border-primary text-on-surface'
                            : 'border-transparent text-on-surface-muted hover:text-on-surface'
                        }`}
                      >
                        {tab.label}{' '}
                        <span className="text-on-surface-muted tabular-nums ml-1">
                          ({tab.count})
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Search & Filters */}
                <div className="p-4 sm:p-5 border-b border-outline flex flex-col gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative flex-1 min-w-[220px]">
                      <label htmlFor="pm-search" className="sr-only">
                        Search programs
                      </label>
                      <span
                        className="material-symbols-outlined text-[18px] text-on-surface-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        aria-hidden="true"
                      >
                        search
                      </span>
                      <input
                        id="pm-search"
                        type="search"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          if (viewState === 'empty') setViewState('default');
                        }}
                        placeholder="Search by program name, ID, institution, or category..."
                        className="w-full pl-9 pr-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface placeholder:text-on-surface-muted/70 focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                      />
                    </div>
                    <select
                      ref={institutionSelectRef}
                      aria-label="Filter by institution"
                      value={institutionFilter}
                      onChange={(e) => setInstitutionFilter(e.target.value)}
                      className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                    >
                      <option value="all">All Institutions</option>
                      {ADMIN_PROGRAM_INSTITUTIONS.map((inst) => (
                        <option key={inst.code} value={inst.name}>
                          {inst.name}
                        </option>
                      ))}
                    </select>
                    <select
                      aria-label="Filter by academic level"
                      value={levelFilter}
                      onChange={(e) => setLevelFilter(e.target.value)}
                      className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                    >
                      <option value="all">All Levels</option>
                      {ADMIN_PROGRAM_LEVELS.map((lvl) => (
                        <option key={lvl} value={lvl}>
                          {lvl}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setAdvancedOpen((prev) => !prev)}
                      aria-expanded={advancedOpen}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                    >
                      <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                        tune
                      </span>
                      <span>More Filters</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                    >
                      Clear Filters
                    </button>
                  </div>

                  {/* Collapsible Advanced Filters Row */}
                  {advancedOpen && (
                    <div className="pt-3 border-t border-outline-subtle grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <select
                        aria-label="Filter by category"
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                      >
                        <option value="all">All Categories</option>
                        {ADMIN_PROGRAM_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>
                            {cat}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Filter by delivery mode"
                        value={modeFilter}
                        onChange={(e) => setModeFilter(e.target.value)}
                        className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                      >
                        <option value="all">All Delivery Modes</option>
                        {ADMIN_PROGRAM_MODES.map((mode) => (
                          <option key={mode} value={mode}>
                            {mode}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Sort programs"
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as AdminProgramSortBy)}
                        className="px-3 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                      >
                        <option value="updated">Sort: Recently Updated</option>
                        <option value="alpha">Sort: Alphabetical</option>
                        <option value="enrolled">Sort: Most Enrolled</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => notify('Program directory filters applied.')}
                        className="px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        Apply Filters
                      </button>
                    </div>
                  )}
                </div>

                {/* Bulk Selection Bar */}
                {selectedIds.length > 0 && (
                  <div className="bg-primary/15 border-b border-primary/40 px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-label text-label-lg text-on-surface tabular-nums">
                      {selectedIds.length} program(s) selected
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleExportSelected}
                        className="px-3 py-1.5 rounded-DEFAULT bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        Export Selected
                      </button>
                      <button
                        type="button"
                        onClick={() => openBulkModal('publish', 'Publish Selected Programs')}
                        className="px-3 py-1.5 rounded-DEFAULT bg-success/15 border border-success/40 text-success font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        Publish
                      </button>
                      <button
                        type="button"
                        onClick={() => openBulkModal('suspend', 'Suspend Selected Programs')}
                        className="px-3 py-1.5 rounded-DEFAULT bg-warning/15 border border-warning/40 text-warning font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        Suspend
                      </button>
                      <button
                        type="button"
                        onClick={() => openBulkModal('archive', 'Archive Selected Programs')}
                        className="px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        Archive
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
                {paginatedPrograms.length === 0 ? (
                  <div className="p-10 flex flex-col items-center text-center gap-3">
                    <span className="w-12 h-12 rounded-full bg-surface-elevated text-on-surface-muted inline-flex items-center justify-center">
                      <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                        school
                      </span>
                    </span>
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      No Programs Match Your Criteria
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted max-w-md">
                      Clear active search or filter criteria, or create a new academic program.
                    </p>
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={handleClearFilters}
                        className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-lg cursor-pointer whitespace-nowrap"
                      >
                        Reset Filters
                      </button>
                      <button
                        type="button"
                        onClick={handleOpenCreate}
                        className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-lg cursor-pointer whitespace-nowrap"
                      >
                        Create Program
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {/* Desktop Directory Table */}
                    <div className="hidden lg:block overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-outline bg-surface/40">
                            <th scope="col" className="py-3 px-4 w-10">
                              <input
                                type="checkbox"
                                checked={allVisibleSelected}
                                onChange={toggleSelectAllVisible}
                                aria-label="Select all programs"
                                className="rounded text-primary"
                              />
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 min-w-[280px] font-label text-label-md text-on-surface-muted"
                            >
                              Program
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 min-w-[160px] font-label text-label-md text-on-surface-muted"
                            >
                              Institution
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
                              Level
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
                              Enrollments
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Duration
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Status
                            </th>
                            <th
                              scope="col"
                              className="py-3 px-4 font-label text-label-md text-on-surface-muted"
                            >
                              Updated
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
                          {paginatedPrograms.map((program) => (
                            <tr key={program.id} className="hover:bg-surface/60 transition-colors">
                              <td className="py-3.5 px-4">
                                <input
                                  type="checkbox"
                                  checked={selectedSet.has(program.id)}
                                  onChange={() => toggleSelectOne(program.id)}
                                  aria-label={`Select ${program.name}`}
                                  className="rounded text-primary"
                                />
                              </td>
                              <td className="py-3.5 px-4">
                                <div className="flex items-center gap-2.5">
                                  <span className="w-8 h-8 rounded-DEFAULT bg-primary/20 border border-primary/40 text-highlight font-label text-label-sm inline-flex items-center justify-center shrink-0">
                                    {program.initials}
                                  </span>
                                  <div>
                                    <button
                                      type="button"
                                      onClick={() => handleOpenDetails(program.id)}
                                      className="font-label text-label-md text-on-surface hover:text-highlight text-left cursor-pointer"
                                    >
                                      {program.name}
                                    </button>
                                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                                      {program.id}
                                    </p>
                                  </div>
                                </div>
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface">
                                {program.institution}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted">
                                {program.category}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted">
                                {program.level}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface tabular-nums">
                                {program.coursesCount}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface tabular-nums">
                                {program.enrollmentsCount.toLocaleString()}
                              </td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted tabular-nums whitespace-nowrap">
                                {program.duration}
                              </td>
                              <td className="py-3.5 px-4">{renderStatusBadge(program.status)}</td>
                              <td className="py-3.5 px-4 font-body text-body-sm text-on-surface-muted tabular-nums whitespace-nowrap">
                                {program.updatedAt}
                              </td>
                              <td className="py-3.5 px-5 text-right">
                                <button
                                  type="button"
                                  onClick={() => handleOpenDetails(program.id)}
                                  className="whitespace-nowrap px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface hover:border-primary/60 font-label text-label-sm cursor-pointer"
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
                      {paginatedPrograms.map((program) => (
                        <article
                          key={program.id}
                          className="rounded-md bg-surface border border-outline p-4 flex flex-col gap-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-start gap-2.5">
                              <input
                                type="checkbox"
                                checked={selectedSet.has(program.id)}
                                onChange={() => toggleSelectOne(program.id)}
                                aria-label={`Select ${program.name}`}
                                className="mt-1 rounded text-primary"
                              />
                              <div>
                                <p className="font-label text-label-lg text-on-surface">
                                  {program.name}
                                </p>
                                <p className="font-body text-body-sm text-on-surface-muted">
                                  {program.institution} · {program.level}
                                </p>
                              </div>
                            </div>
                            {renderStatusBadge(program.status)}
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-outline-subtle">
                            <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                              {program.coursesCount} courses ·{' '}
                              {program.enrollmentsCount.toLocaleString()} enrolled
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenDetails(program.id)}
                              className="whitespace-nowrap px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface font-label text-label-sm cursor-pointer"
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
                <div className="px-4 sm:px-5 py-3 border-t border-outline flex flex-wrap items-center justify-between gap-3 bg-surface/30">
                  <div className="flex items-center gap-2">
                    <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      {filteredPrograms.length === 0
                        ? 'Showing 0 programs'
                        : `Showing ${(safePage - 1) * pageSize + 1}–${Math.min(
                            safePage * pageSize,
                            filteredPrograms.length
                          )} of ${filteredPrograms.length} visible programs (${
                            overviewMetrics.totalPrograms
                          } total)`}
                    </span>
                    <select
                      aria-label="Rows per page"
                      value={pageSize}
                      onChange={(e) => setPageSize(Number(e.target.value))}
                      className="px-2 py-1 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                    >
                      <option value={10}>10 / page</option>
                      <option value={25}>25 / page</option>
                      <option value={50}>50 / page</option>
                    </select>
                  </div>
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

              {/* Compact Program Analytics & Insights */}
              <section
                aria-label="Program analytics and insights"
                className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-stretch"
              >
                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Program Enrollment Trends
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Monthly enrollment records across active programs
                      </p>
                    </div>
                    <select
                      aria-label="Enrollment timeframe"
                      value={trendTimeframe}
                      onChange={(e) => setTrendTimeframe(e.target.value as '6m' | '12m')}
                      className="px-2.5 py-1 rounded-DEFAULT bg-surface border border-outline text-on-surface font-body text-body-sm focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none"
                    >
                      <option value="6m">Last 6 Months</option>
                      <option value="12m">Last 12 Months</option>
                    </select>
                  </div>
                  <div
                    className={`grid ${
                      trendTimeframe === '12m' ? 'grid-cols-12' : 'grid-cols-6'
                    } gap-2.5 items-end h-36 pt-2`}
                  >
                    {activeTrends.map((point) => (
                      <div
                        key={point.month}
                        className="flex flex-col items-center gap-1.5 h-full justify-end"
                      >
                        <span className="font-label text-label-sm text-on-surface-muted tabular-nums">
                          {point.display}
                        </span>
                        <div
                          className={`w-full rounded-t-sm ${
                            point.accent === 'secondary' ? 'bg-secondary' : 'bg-primary/80'
                          }`}
                          style={{ height: `${point.heightPct}%` }}
                        />
                        <span className="font-label text-label-sm text-on-surface-muted">
                          {point.month}
                        </span>
                      </div>
                    ))}
                  </div>
                </article>

                <article className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col justify-between gap-4 h-full">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Distribution by Category
                      </h2>
                      <p className="font-body text-body-sm text-on-surface-muted">
                        Active programs and average completion rate
                      </p>
                    </div>
                    <span className="font-label text-label-sm px-2.5 py-1 rounded-full bg-secondary/15 text-secondary tabular-nums whitespace-nowrap">
                      78.4% Avg Completion
                    </span>
                  </div>
                  <div className="flex flex-col gap-3">
                    {PROGRAM_CATEGORY_DISTRIBUTION.map((item) => (
                      <div key={item.category} className="flex flex-col gap-1">
                        <div className="flex justify-between font-body text-body-sm">
                          <span className="text-on-surface">{item.category}</span>
                          <span className="text-on-surface-muted tabular-nums">
                            {item.count} programs · {item.completionRate}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-surface overflow-hidden">
                          <div
                            className={`h-full ${item.barColor} rounded-full`}
                            style={{ width: `${item.widthPct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              </section>
            </div>
          )}

          {/* VIEW 2: CREATE / EDIT PROGRAM WORKFLOW */}
          {viewState === 'create' && (
            <section aria-label="Create or edit academic program workflow" className="flex flex-col gap-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProgramId(null);
                      setViewState('default');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                      arrow_back
                    </span>
                    <span>Directory</span>
                  </button>
                  <div>
                    <h1 className="font-headline text-headline-md text-on-background">
                      {editingProgramId ? 'Edit Academic Program' : 'Create Academic Program'}
                    </h1>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      Configure metadata, institution association, curriculum structure, and
                      enrollment rules.
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-primary/20 text-highlight border border-primary/40 font-label text-label-sm">
                  6 Stages
                </span>
              </div>

              {formError && (
                <div
                  role="alert"
                  className="rounded-md bg-error/10 border border-error/40 px-4 py-3 text-error font-body text-body-sm"
                >
                  {formError}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitProgramForm(false);
                }}
                className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start"
              >
                <div className="lg:col-span-2 flex flex-col gap-5">
                  {/* Section A: Basic Information */}
                  <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Section A — Basic Information
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5 sm:col-span-2">
                        <label htmlFor="f-prog-name" className="font-label text-label-md text-on-surface">
                          Program Name <span className="text-error">*</span>
                        </label>
                        <input
                          id="f-prog-name"
                          type="text"
                          required
                          value={formState.name}
                          onChange={(e) => setFormState((prev) => ({ ...prev, name: e.target.value }))}
                          placeholder="e.g., Applied AI & Distributed Systems"
                          className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="f-prog-code" className="font-label text-label-md text-on-surface">
                          Program Code / ID <span className="text-error">*</span>
                        </label>
                        <input
                          id="f-prog-code"
                          type="text"
                          required
                          disabled={Boolean(editingProgramId)}
                          value={formState.code}
                          onChange={(e) => setFormState((prev) => ({ ...prev, code: e.target.value }))}
                          placeholder="PRG-2026-412"
                          className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface disabled:opacity-70 focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="f-prog-cat" className="font-label text-label-md text-on-surface">
                          Program Category
                        </label>
                        <select
                          id="f-prog-cat"
                          value={formState.category}
                          onChange={(e) =>
                            setFormState((prev) => ({
                              ...prev,
                              category: e.target.value as AdminProgramCategory,
                            }))
                          }
                          className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                        >
                          {ADMIN_PROGRAM_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="f-prog-level" className="font-label text-label-md text-on-surface">
                          Academic Level
                        </label>
                        <select
                          id="f-prog-level"
                          value={formState.level}
                          onChange={(e) =>
                            setFormState((prev) => ({
                              ...prev,
                              level: e.target.value as AdminProgramLevel,
                            }))
                          }
                          className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                        >
                          {ADMIN_PROGRAM_LEVELS.map((lvl) => (
                            <option key={lvl} value={lvl}>
                              {lvl}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="f-prog-audience"
                          className="font-label text-label-md text-on-surface"
                        >
                          Target Audience
                        </label>
                        <input
                          id="f-prog-audience"
                          type="text"
                          value={formState.targetAudience}
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, targetAudience: e.target.value }))
                          }
                          placeholder="Software engineers, systems architects"
                          className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5 sm:col-span-2">
                        <label htmlFor="f-prog-desc" className="font-label text-label-md text-on-surface">
                          Program Description &amp; Objectives
                        </label>
                        <textarea
                          id="f-prog-desc"
                          rows={3}
                          value={formState.description}
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, description: e.target.value }))
                          }
                          placeholder="Summarize curriculum scope, learning outcomes, and graduation milestones..."
                          className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section B & C: Institution & Academic Config */}
                  <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Section B &amp; C — Institution &amp; Academic Configuration
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="f-prog-inst" className="font-label text-label-md text-on-surface">
                          Primary Institution <span className="text-error">*</span>
                        </label>
                        <select
                          id="f-prog-inst"
                          value={formState.institution}
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, institution: e.target.value }))
                          }
                          className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                        >
                          {ADMIN_PROGRAM_INSTITUTIONS.map((inst) => (
                            <option key={inst.code} value={inst.label}>
                              {inst.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label
                          htmlFor="f-prog-duration"
                          className="font-label text-label-md text-on-surface"
                        >
                          Program Duration
                        </label>
                        <input
                          id="f-prog-duration"
                          type="text"
                          value={formState.duration}
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, duration: e.target.value }))
                          }
                          className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="f-prog-mode" className="font-label text-label-md text-on-surface">
                          Delivery Mode
                        </label>
                        <select
                          id="f-prog-mode"
                          value={formState.deliveryMode}
                          onChange={(e) =>
                            setFormState((prev) => ({
                              ...prev,
                              deliveryMode: e.target.value as AdminProgramDeliveryMode,
                            }))
                          }
                          className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                        >
                          {ADMIN_PROGRAM_MODES.map((mode) => (
                            <option key={mode} value={mode}>
                              {mode}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="f-prog-lang" className="font-label text-label-md text-on-surface">
                          Language
                        </label>
                        <input
                          id="f-prog-lang"
                          type="text"
                          value={formState.language}
                          onChange={(e) =>
                            setFormState((prev) => ({ ...prev, language: e.target.value }))
                          }
                          className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Section D: Curriculum Configuration */}
                  <div className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Section D — Curriculum Configuration
                      </h2>
                      <span className="font-label text-label-sm px-2.5 py-1 rounded-full bg-surface-elevated text-highlight tabular-nums">
                        {formState.selectedCourseIds.length} Courses Selected
                      </span>
                    </div>
                    <div className="flex flex-col gap-2.5">
                      {CATALOG_ELIGIBLE_COURSES.map((course) => {
                        const checked = formState.selectedCourseIds.includes(course.id);
                        return (
                          <label
                            key={course.id}
                            className={`rounded-md bg-surface border p-3.5 flex flex-wrap items-center justify-between gap-3 cursor-pointer transition-colors ${
                              checked ? 'border-primary/60' : 'border-outline'
                            }`}
                          >
                            <div className="flex items-start gap-3">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => toggleCourseSelection(course.id)}
                                className="mt-1 rounded text-primary"
                              />
                              <div>
                                <p className="font-label text-label-lg text-on-surface">
                                  {course.term} · {course.code}: {course.title}
                                </p>
                                <p className="font-body text-body-sm text-on-surface-muted">
                                  {course.category} · {course.duration} · {course.status}
                                </p>
                              </div>
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-full font-label text-label-sm ${
                                course.requirement === 'Required'
                                  ? 'bg-primary/20 text-highlight'
                                  : 'bg-secondary/15 text-secondary'
                              }`}
                            >
                              {course.requirement}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Section E & F: Enrollment & Review Sidebar */}
                <aside className="rounded-lg bg-surface-card border border-outline p-5 flex flex-col gap-4">
                  <div>
                    <span className="font-label text-label-sm text-highlight uppercase tracking-wider">
                      Section E &amp; F
                    </span>
                    <h2 className="font-headline text-headline-sm text-on-surface mt-0.5">
                      Review &amp; Publish
                    </h2>
                  </div>
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="f-prog-cap" className="font-label text-label-md text-on-surface">
                        Max Enrollment Capacity
                      </label>
                      <input
                        id="f-prog-cap"
                        type="number"
                        min={1}
                        max={50000}
                        value={formState.maxCapacity}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            maxCapacity: Number(e.target.value) || 0,
                          }))
                        }
                        className="px-3.5 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm tabular-nums"
                      />
                    </div>
                    <label className="flex items-center gap-2.5 font-body text-body-sm text-on-surface cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formState.requireInstitutionApproval}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            requireInstitutionApproval: e.target.checked,
                          }))
                        }
                        className="rounded text-primary"
                      />
                      <span>Require institution approval before enrollment</span>
                    </label>
                    <label className="flex items-center gap-2.5 font-body text-body-sm text-on-surface cursor-pointer">
                      <input
                        type="checkbox"
                        checked={formState.visibleInCatalog}
                        onChange={(e) =>
                          setFormState((prev) => ({
                            ...prev,
                            visibleInCatalog: e.target.checked,
                          }))
                        }
                        className="rounded text-primary"
                      />
                      <span>Visible in institutional program catalog</span>
                    </label>
                  </div>
                  <div className="rounded-md bg-surface border border-outline-subtle p-3.5 flex flex-col gap-1.5 font-body text-body-sm text-on-surface-muted">
                    <p>
                      Target status: <strong className="text-on-surface">Active / Published</strong>
                    </p>
                    <p>
                      Curriculum readiness:{' '}
                      <strong className="text-success tabular-nums">
                        {formState.selectedCourseIds.length} eligible courses linked
                      </strong>
                    </p>
                    <p>
                      Audit trail: <strong className="text-on-surface">Logged on confirmation</strong>
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 pt-2">
                    <button
                      type="submit"
                      disabled={submittingForm}
                      className="w-full px-4 py-2.5 rounded-md bg-primary hover:bg-primary/90 disabled:opacity-60 text-on-primary font-label text-label-lg cursor-pointer"
                    >
                      {submittingForm
                        ? 'Saving Program...'
                        : editingProgramId
                          ? 'Update & Publish'
                          : 'Publish Program'}
                    </button>
                    <button
                      type="button"
                      disabled={submittingForm}
                      onClick={() => submitProgramForm(true)}
                      className="w-full px-4 py-2.5 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-lg cursor-pointer"
                    >
                      Save Draft
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingProgramId(null);
                        setViewState('default');
                      }}
                      className="w-full px-4 py-2 rounded-md bg-surface border border-outline text-on-surface-muted hover:text-on-surface font-label text-label-md cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </aside>
              </form>
            </section>
          )}

          {/* VIEW 3: PROGRAM DETAILS WORKSPACE */}
          {viewState === 'details' && selectedProgram && (
            <section aria-label="Program profile and details" className="flex flex-col gap-6">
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
                    <span>Directory</span>
                  </button>
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="font-headline text-headline-sm sm:text-headline-md text-on-background">
                        {selectedProgram.name}
                      </h1>
                      {renderStatusBadge(selectedProgram.status)}
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted tabular-nums">
                      {selectedProgram.id} · {selectedProgram.institution} · {selectedProgram.level}{' '}
                      · Updated {selectedProgram.updatedAt}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(selectedProgram)}
                    className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    Edit Program
                  </button>
                  <button
                    type="button"
                    onClick={() => openPreviewModal(selectedProgram)}
                    className="px-3.5 py-2 rounded-md bg-surface-card border border-outline text-on-surface font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={() => openStatusModal(selectedProgram)}
                    className="px-3.5 py-2 rounded-md bg-primary text-on-primary font-label text-label-md cursor-pointer whitespace-nowrap"
                  >
                    Change Status
                  </button>
                </div>
              </div>

              {/* Detail Tabs Card */}
              <div className="rounded-lg bg-surface-card border border-outline overflow-hidden flex flex-col">
                <div
                  className="border-b border-outline px-4 sm:px-5 pt-3 flex items-center gap-1 overflow-x-auto"
                  role="tablist"
                  aria-label="Program detail sections"
                >
                  {(
                    [
                      { id: 'overview', label: 'Overview' },
                      { id: 'curriculum', label: 'Curriculum Structure' },
                      { id: 'courses', label: 'Associated Courses' },
                      { id: 'enrollments', label: 'Enrollments' },
                      { id: 'instructors', label: 'Instructors' },
                      { id: 'activity', label: 'Activity History' },
                    ] as { id: AdminProgramDetailTabId; label: string }[]
                  ).map((tab) => {
                    const selected = detailTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setDetailTab(tab.id)}
                        className={`px-3.5 py-2.5 border-b-2 font-label text-label-lg whitespace-nowrap cursor-pointer ${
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

                {/* Tab A: Overview */}
                {detailTab === 'overview' && (
                  <div className="p-5 grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 flex flex-col gap-4">
                      <div>
                        <h2 className="font-headline text-headline-sm text-on-surface mb-1">
                          Program Description
                        </h2>
                        <p className="font-body text-body-md text-on-surface-muted">
                          {selectedProgram.description}
                        </p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                        <div className="rounded-md bg-surface border border-outline-subtle p-4">
                          <h3 className="font-label text-label-md text-highlight mb-1">
                            Program Objectives
                          </h3>
                          <p className="font-body text-body-sm text-on-surface-muted">
                            {selectedProgram.objectives}
                          </p>
                        </div>
                        <div className="rounded-md bg-surface border border-outline-subtle p-4">
                          <h3 className="font-label text-label-md text-highlight mb-1">
                            Target Learners
                          </h3>
                          <p className="font-body text-body-sm text-on-surface-muted">
                            {selectedProgram.targetAudience}
                          </p>
                        </div>
                      </div>
                    </div>
                    <div className="rounded-md bg-surface border border-outline-subtle p-4 flex flex-col gap-2.5 font-body text-body-sm">
                      <h3 className="font-headline text-headline-sm text-on-surface">
                        Configuration
                      </h3>
                      <div className="flex justify-between gap-2">
                        <span className="text-on-surface-muted">Category</span>
                        <span className="text-on-surface text-right">{selectedProgram.category}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-on-surface-muted">Academic Level</span>
                        <span className="text-on-surface text-right">{selectedProgram.level}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-on-surface-muted">Duration</span>
                        <span className="text-on-surface tabular-nums">
                          {selectedProgram.duration}
                        </span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-on-surface-muted">Delivery Mode</span>
                        <span className="text-on-surface">{selectedProgram.deliveryMode}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-on-surface-muted">Language</span>
                        <span className="text-on-surface">{selectedProgram.language}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-on-surface-muted">Associated Courses</span>
                        <span className="text-secondary tabular-nums">
                          {selectedProgram.coursesCount} Courses
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab B: Curriculum Structure */}
                {detailTab === 'curriculum' && (
                  <div className="p-5 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Program → Academic Terms → Courses
                      </h2>
                      <span className="font-body text-body-sm text-on-surface-muted tabular-nums">
                        2 Academic Terms · {selectedProgram.coursesCount} Courses
                      </span>
                    </div>
                    <div className="rounded-md bg-surface border border-outline p-4 flex flex-col gap-3">
                      <h3 className="font-label text-label-lg text-highlight">
                        Term Structure &amp; Linked Modules
                      </h3>
                      {selectedProgram.linkedCourses.map((course) => (
                        <div
                          key={course.id}
                          className="flex flex-wrap items-center justify-between gap-2 py-2 border-t border-outline-subtle"
                        >
                          <div>
                            <p className="font-label text-label-lg text-on-surface">
                              {course.term} · {course.code} · {course.title}
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              Instructor: {course.instructor} · {course.status} · {course.requirement}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onNavigate('/course-details')}
                            className="px-3 py-1.5 rounded-DEFAULT bg-surface-elevated border border-outline text-on-surface font-label text-label-sm cursor-pointer whitespace-nowrap"
                          >
                            View Course
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tab C: Associated Courses */}
                {detailTab === 'courses' && (
                  <div className="p-5 flex flex-col gap-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-headline text-headline-sm text-on-surface">
                        Linked Courses ({selectedProgram.linkedCourses.length})
                      </h2>
                      <button
                        type="button"
                        onClick={() => openAddCourseModal(selectedProgram)}
                        className="px-3 py-1.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md cursor-pointer whitespace-nowrap"
                      >
                        + Add Existing Course
                      </button>
                    </div>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      All courses linked to this program meet {selectedProgram.institution}{' '}
                      eligibility rules.
                    </p>
                    <div className="flex flex-col gap-2">
                      {selectedProgram.linkedCourses.map((course) => (
                        <div
                          key={course.id}
                          className="rounded-md bg-surface border border-outline-subtle px-4 py-3 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div>
                            <p className="font-label text-label-md text-on-surface">
                              {course.code} — {course.title}
                            </p>
                            <p className="font-body text-body-sm text-on-surface-muted">
                              {course.category} · {course.duration} · {course.instructor}
                            </p>
                          </div>
                          <span className="px-2.5 py-0.5 rounded-full bg-primary/15 text-highlight font-label text-label-sm">
                            {course.requirement}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tab D: Enrollments */}
                {detailTab === 'enrollments' && (
                  <div className="p-5 flex flex-col gap-4">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Program Enrollments
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="rounded-md bg-surface border border-outline-subtle p-3.5">
                        <span className="font-label text-label-md text-on-surface-muted">
                          Total Records
                        </span>
                        <p className="font-headline text-headline-sm text-on-surface tabular-nums mt-1">
                          {selectedProgram.enrollmentsCount.toLocaleString()}
                        </p>
                      </div>
                      <div className="rounded-md bg-surface border border-outline-subtle p-3.5">
                        <span className="font-label text-label-md text-on-surface-muted">
                          Active Learners
                        </span>
                        <p className="font-headline text-headline-sm text-secondary tabular-nums mt-1">
                          {selectedProgram.activeLearnersCount.toLocaleString()}
                        </p>
                      </div>
                      <div className="rounded-md bg-surface border border-outline-subtle p-3.5">
                        <span className="font-label text-label-md text-on-surface-muted">
                          Completed
                        </span>
                        <p className="font-headline text-headline-sm text-success tabular-nums mt-1">
                          {selectedProgram.completedLearnersCount.toLocaleString()}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Tab E: Instructors */}
                {detailTab === 'instructors' && (
                  <div className="p-5 flex flex-col gap-3">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Assigned Instructors
                    </h2>
                    <p className="font-body text-body-sm text-on-surface-muted">
                      {selectedProgram.instructorsSummary}
                    </p>
                  </div>
                )}

                {/* Tab F: Activity History */}
                {detailTab === 'activity' && (
                  <div className="p-5 flex flex-col gap-3">
                    <h2 className="font-headline text-headline-sm text-on-surface">
                      Audit Activity History
                    </h2>
                    {selectedProgram.activityHistory.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-md bg-surface border border-outline-subtle p-3.5 flex flex-wrap justify-between gap-2 font-body text-body-sm"
                      >
                        <span className="text-on-surface">{entry.summary}</span>
                        <span className="text-on-surface-muted tabular-nums">
                          {entry.date} · {entry.actor}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}
        </main>
      </div>

      {/* Confirmation / Governance Action Modal */}
      {modalMode && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pm-confirm-title"
          className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-lg bg-surface-card border border-outline p-6 flex flex-col gap-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="pm-confirm-title" className="font-headline text-headline-sm text-on-surface">
                  {modalMode.title}
                </h2>
                <p className="font-body text-body-sm text-on-surface-muted mt-1">
                  This administrative action will be recorded in the EdvoSkill audit log. Associated
                  courses and historical enrollment records are preserved.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                aria-label="Close modal"
                className="text-on-surface-muted hover:text-on-surface cursor-pointer"
              >
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  close
                </span>
              </button>
            </div>

            {modalMode.kind === 'preview' && selectedProgram && (
              <div className="rounded-md bg-surface border border-outline-subtle p-4 flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-label text-label-lg text-on-surface">
                    {selectedProgram.name}
                  </span>
                  {renderStatusBadge(selectedProgram.status)}
                </div>
                <p className="font-body text-body-sm text-on-surface-muted">
                  {selectedProgram.institution} · {selectedProgram.level} ·{' '}
                  {selectedProgram.deliveryMode}
                </p>
                <p className="font-body text-body-sm text-on-surface-muted">
                  {selectedProgram.description}
                </p>
              </div>
            )}

            {modalMode.kind === 'status' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="pm-status-target" className="font-label text-label-md text-on-surface">
                  Target Program Status
                </label>
                <select
                  id="pm-status-target"
                  value={modalStatusTarget}
                  onChange={(e) => setModalStatusTarget(e.target.value as AdminProgramStatus)}
                  className="px-3.5 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                >
                  <option value="Active">Active (Published)</option>
                  <option value="Pending Review">Pending Review</option>
                  <option value="Draft">Draft</option>
                  <option value="Suspended">Suspended</option>
                  <option value="Archived">Archived</option>
                </select>
              </div>
            )}

            {modalMode.kind === 'add-course' && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="pm-course-select" className="font-label text-label-md text-on-surface">
                  Select Eligible Catalog Course
                </label>
                <select
                  id="pm-course-select"
                  value={modalCourseId}
                  onChange={(e) => setModalCourseId(e.target.value)}
                  className="px-3.5 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                >
                  {CATALOG_ELIGIBLE_COURSES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code}: {c.title} ({c.term})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(modalMode.kind === 'bulk' || modalMode.kind === 'status') && (
              <div className="flex flex-col gap-1.5">
                <label htmlFor="pm-confirm-reason" className="font-label text-label-md text-on-surface">
                  Audit Reason
                </label>
                <input
                  id="pm-confirm-reason"
                  type="text"
                  value={modalReason}
                  onChange={(e) => setModalReason(e.target.value)}
                  placeholder="Enter administrative reason for this change..."
                  className="px-3.5 py-2 rounded-DEFAULT bg-surface border border-outline text-on-surface focus:border-primary focus-visible:ring-2 focus-visible:ring-primary focus:outline-none font-body text-body-sm"
                />
              </div>
            )}

            {modalError && (
              <p role="alert" className="font-body text-body-sm text-error">
                {modalError}
              </p>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="px-4 py-2 rounded-md bg-surface-elevated border border-outline text-on-surface font-label text-label-md cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmModal}
                className="px-4 py-2 rounded-md bg-primary text-on-primary font-label text-label-md cursor-pointer"
              >
                {modalMode.kind === 'preview' ? 'Close Preview' : 'Confirm Action'}
              </button>
            </div>
          </div>
        </div>
      )}

      <SupportModal open={supportModalOpen} onClose={() => setSupportModalOpen(false)} />
    </div>
  );
};
