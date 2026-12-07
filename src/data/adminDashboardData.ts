import {
  AdminDashboardPayload,
  AdminDateRange,
  AdminNavId,
  UserSession,
} from '../types/edvoskill';

export const ADMIN_NAV_ITEMS: { id: AdminNavId; label: string; icon: string }[] = [
  { id: 'admin-dashboard', label: 'Admin Dashboard', icon: 'admin_panel_settings' },
  { id: 'user-management', label: 'User Management', icon: 'manage_accounts' },
  { id: 'institution-management', label: 'Institution Management', icon: 'apartment' },
  { id: 'program-management', label: 'Program Management', icon: 'school' },
  { id: 'platform-analytics', label: 'Platform Analytics', icon: 'monitoring' },
  { id: 'payment-management', label: 'Payment Management', icon: 'payments' },
  { id: 'support-management', label: 'Support Management', icon: 'support_agent' },
  { id: 'system-settings', label: 'System Settings', icon: 'tune' },
  { id: 'audit-logs', label: 'Audit Logs', icon: 'history' },
];

export const ADMIN_DATE_RANGE_LABELS: Record<AdminDateRange, string> = {
  today: 'Today',
  '7d': 'Last 7 Days',
  '30d': 'Last 30 Days',
  '90d': 'Last 90 Days',
  all: 'All Time',
  custom: 'Custom Range',
};

const BASE_30D_KPI = {
  totalUsers: 4820,
  usersDeltaLabel: '+142 in period',
  activeUsers: 3140,
  activePctLabel: '65.1% active',
  totalInstitutions: 34,
  pendingInstitutions: 5,
  activeInstitutions: 29,
  totalCourses: 186,
  publishedCourses: 142,
  draftCourses: 31,
  archivedCourses: 13,
  totalEnrollments: 11490,
  revenueUsd: 148250,
};

export const INITIAL_ADMIN_DASHBOARD_PAYLOAD: AdminDashboardPayload = {
  updatedLabel: 'Updated Dec 06, 2026 · 02:30 PST',
  kpisByRange: {
    today: {
      ...BASE_30D_KPI,
      usersDeltaLabel: '+19 today',
      activeUsers: 1280,
      activePctLabel: '26.6% active',
      totalEnrollments: 184,
      revenueUsd: 6420,
    },
    '7d': {
      ...BASE_30D_KPI,
      usersDeltaLabel: '+48 in period',
      activeUsers: 2490,
      activePctLabel: '51.7% active',
      totalEnrollments: 2840,
      revenueUsd: 38900,
    },
    '30d': { ...BASE_30D_KPI },
    '90d': {
      ...BASE_30D_KPI,
      usersDeltaLabel: '+418 in period',
      activeUsers: 3690,
      activePctLabel: '76.6% active',
      totalEnrollments: 28450,
      revenueUsd: 412800,
    },
    all: {
      ...BASE_30D_KPI,
      usersDeltaLabel: 'All time',
      activeUsers: 4180,
      activePctLabel: '86.7% active',
      totalEnrollments: 49620,
      revenueUsd: 1284500,
    },
    custom: {
      ...BASE_30D_KPI,
      usersDeltaLabel: '+215 custom',
      activeUsers: 3320,
      activePctLabel: '68.9% active',
      totalEnrollments: 14920,
      revenueUsd: 184600,
    },
  },
  roleDistribution: [
    { role: 'Students', count: 4210, percentLabel: '87.3%', colorClass: 'bg-primary' },
    { role: 'Instructors', count: 482, percentLabel: '10.0%', colorClass: 'bg-secondary' },
    { role: 'Institution Admins', count: 116, percentLabel: '2.4%', colorClass: 'bg-highlight' },
    { role: 'Platform Admins', count: 12, percentLabel: '0.3%', colorClass: 'bg-outline' },
  ],
  growthSeries: {
    'New User Registrations': {
      Daily: [
        { label: 'Mon', value: 18 },
        { label: 'Tue', value: 24 },
        { label: 'Wed', value: 21 },
        { label: 'Thu', value: 29 },
        { label: 'Fri', value: 34 },
        { label: 'Sat', value: 16 },
        { label: 'Sun', value: 22 },
      ],
      Weekly: [
        { label: 'W1', value: 92 },
        { label: 'W2', value: 118 },
        { label: 'W3', value: 132 },
        { label: 'W4', value: 164 },
        { label: 'W5', value: 186 },
        { label: 'W6', value: 204 },
        { label: 'W7', value: 228 },
      ],
      Monthly: [
        { label: 'Jun', value: 390 },
        { label: 'Jul', value: 440 },
        { label: 'Aug', value: 520 },
        { label: 'Sep', value: 640 },
        { label: 'Oct', value: 710 },
        { label: 'Nov', value: 825 },
        { label: 'Dec', value: 912 },
      ],
    },
    'New Course Enrollments': {
      Daily: [
        { label: 'Mon', value: 44 },
        { label: 'Tue', value: 59 },
        { label: 'Wed', value: 52 },
        { label: 'Thu', value: 76 },
        { label: 'Fri', value: 84 },
        { label: 'Sat', value: 41 },
        { label: 'Sun', value: 49 },
      ],
      Weekly: [
        { label: 'W1', value: 260 },
        { label: 'W2', value: 312 },
        { label: 'W3', value: 348 },
        { label: 'W4', value: 402 },
        { label: 'W5', value: 445 },
        { label: 'W6', value: 492 },
        { label: 'W7', value: 540 },
      ],
      Monthly: [
        { label: 'Jun', value: 1120 },
        { label: 'Jul', value: 1340 },
        { label: 'Aug', value: 1580 },
        { label: 'Sep', value: 1890 },
        { label: 'Oct', value: 2140 },
        { label: 'Nov', value: 2490 },
        { label: 'Dec', value: 2780 },
      ],
    },
    'Published Courses': {
      Daily: [
        { label: 'Mon', value: 2 },
        { label: 'Tue', value: 3 },
        { label: 'Wed', value: 1 },
        { label: 'Thu', value: 4 },
        { label: 'Fri', value: 3 },
        { label: 'Sat', value: 1 },
        { label: 'Sun', value: 2 },
      ],
      Weekly: [
        { label: 'W1', value: 12 },
        { label: 'W2', value: 14 },
        { label: 'W3', value: 16 },
        { label: 'W4', value: 19 },
        { label: 'W5', value: 21 },
        { label: 'W6', value: 24 },
        { label: 'W7', value: 27 },
      ],
      Monthly: [
        { label: 'Jun', value: 88 },
        { label: 'Jul', value: 96 },
        { label: 'Aug', value: 108 },
        { label: 'Sep', value: 119 },
        { label: 'Oct', value: 128 },
        { label: 'Nov', value: 136 },
        { label: 'Dec', value: 142 },
      ],
    },
  },
  institutions: [
    {
      id: 'inst-pacific-tech',
      name: 'Pacific Tech Institute',
      type: 'University',
      usersCount: 1240,
      coursesCount: 48,
      status: 'Active',
      domain: 'pacifictech.edu',
      submittedLabel: 'Verified Oct 14, 2026',
    },
    {
      id: 'inst-northbridge',
      name: 'Northbridge Academy',
      type: 'College',
      usersCount: 380,
      coursesCount: 14,
      status: 'Pending',
      domain: 'northbridge.edu',
      submittedLabel: 'Submitted 12m ago',
    },
    {
      id: 'inst-cascade-systems',
      name: 'Cascade Cloud University',
      type: 'Enterprise',
      usersCount: 610,
      coursesCount: 22,
      status: 'Active',
      domain: 'cascadecloud.io',
      submittedLabel: 'Verified Nov 02, 2026',
    },
    {
      id: 'inst-summit-poly',
      name: 'Summit Polytechnic',
      type: 'University',
      usersCount: 295,
      coursesCount: 9,
      status: 'Pending',
      domain: 'summitpoly.edu',
      submittedLabel: 'Submitted 3h ago',
    },
  ],
  courseProgramSummary: {
    published: 142,
    drafts: 31,
    pendingApproval: 6,
    activePrograms: 18,
  },
  alerts: [
    {
      id: 'alert-inst-approvals',
      title: '5 Institution Approvals Pending',
      subtitle: 'Verification documents submitted · Warning',
      severity: 'Warning',
      targetNav: 'institution-management',
      actionLabel: 'Review',
    },
    {
      id: 'alert-payment-retries',
      title: '2 Failed Payment Retries',
      subtitle: 'Enterprise invoice settlement · Critical',
      severity: 'Critical',
      targetNav: 'payment-management',
      actionLabel: 'Inspect',
    },
  ],
  recentActivity: [
    {
      id: 'act-1',
      message: 'New institution registered: Northbridge Academy',
      timeAgo: '12m ago',
      category: 'Institutions',
    },
    {
      id: 'act-2',
      message: 'Course published: Distributed Databases by Dr. Elena Ross',
      timeAgo: '1h ago',
      category: 'Catalog',
    },
    {
      id: 'act-3',
      message: 'Program created: Cloud Systems Engineering',
      timeAgo: '3h ago',
      category: 'Programs',
    },
  ],
  systemHealth: [
    { id: 'svc-api', service: 'API Service', status: 'Operational' },
    { id: 'svc-db', service: 'Database Cluster', status: 'Operational' },
    { id: 'svc-workers', service: 'Background Workers', status: 'Operational' },
    { id: 'svc-storage', service: 'Storage Service', status: 'Operational' },
  ],
  auditLogs: [
    {
      id: 'aud-101',
      actor: 'Marcus Vance',
      action: 'Updated SAML SSO policy',
      target: 'Pacific Tech Institute',
      timestamp: 'Dec 06, 2026 · 01:45 PST',
    },
    {
      id: 'aud-102',
      actor: 'System Automated Check',
      action: 'Flagged enterprise invoice retry',
      target: 'Cascade Cloud University',
      timestamp: 'Dec 06, 2026 · 00:20 PST',
    },
    {
      id: 'aud-103',
      actor: 'Dr. Elena Ross',
      action: 'Published course catalog update',
      target: 'Distributed Databases',
      timestamp: 'Dec 05, 2026 · 19:10 PST',
    },
  ],
};

export function canAccessAdminDashboard(session: UserSession | null): boolean {
  return Boolean(session && session.role === 'institution');
}

export function cloneAdminDashboardPayload(
  source: AdminDashboardPayload = INITIAL_ADMIN_DASHBOARD_PAYLOAD
): AdminDashboardPayload {
  return {
    updatedLabel: source.updatedLabel,
    kpisByRange: {
      today: { ...source.kpisByRange.today },
      '7d': { ...source.kpisByRange['7d'] },
      '30d': { ...source.kpisByRange['30d'] },
      '90d': { ...source.kpisByRange['90d'] },
      all: { ...source.kpisByRange.all },
      custom: { ...source.kpisByRange.custom },
    },
    roleDistribution: source.roleDistribution.map((r) => ({ ...r })),
    growthSeries: {
      'New User Registrations': {
        Daily: source.growthSeries['New User Registrations'].Daily.map((p) => ({ ...p })),
        Weekly: source.growthSeries['New User Registrations'].Weekly.map((p) => ({ ...p })),
        Monthly: source.growthSeries['New User Registrations'].Monthly.map((p) => ({ ...p })),
      },
      'New Course Enrollments': {
        Daily: source.growthSeries['New Course Enrollments'].Daily.map((p) => ({ ...p })),
        Weekly: source.growthSeries['New Course Enrollments'].Weekly.map((p) => ({ ...p })),
        Monthly: source.growthSeries['New Course Enrollments'].Monthly.map((p) => ({ ...p })),
      },
      'Published Courses': {
        Daily: source.growthSeries['Published Courses'].Daily.map((p) => ({ ...p })),
        Weekly: source.growthSeries['Published Courses'].Weekly.map((p) => ({ ...p })),
        Monthly: source.growthSeries['Published Courses'].Monthly.map((p) => ({ ...p })),
      },
    },
    institutions: source.institutions.map((inst) => ({ ...inst })),
    courseProgramSummary: { ...source.courseProgramSummary },
    alerts: source.alerts.map((a) => ({ ...a })),
    recentActivity: source.recentActivity.map((act) => ({ ...act })),
    systemHealth: source.systemHealth.map((s) => ({ ...s })),
    auditLogs: source.auditLogs.map((l) => ({ ...l })),
  };
}

export function filterAdminDashboardItems(payload: AdminDashboardPayload, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) {
    return {
      institutions: payload.institutions,
      alerts: payload.alerts,
      recentActivity: payload.recentActivity,
      auditLogs: payload.auditLogs,
    };
  }

  return {
    institutions: payload.institutions.filter(
      (i) =>
        i.name.toLowerCase().includes(q) ||
        i.type.toLowerCase().includes(q) ||
        i.status.toLowerCase().includes(q) ||
        i.domain.toLowerCase().includes(q)
    ),
    alerts: payload.alerts.filter(
      (a) =>
        a.title.toLowerCase().includes(q) ||
        a.subtitle.toLowerCase().includes(q) ||
        a.severity.toLowerCase().includes(q)
    ),
    recentActivity: payload.recentActivity.filter(
      (act) => act.message.toLowerCase().includes(q) || act.category.toLowerCase().includes(q)
    ),
    auditLogs: payload.auditLogs.filter(
      (log) =>
        log.actor.toLowerCase().includes(q) ||
        log.action.toLowerCase().includes(q) ||
        log.target.toLowerCase().includes(q)
    ),
  };
}

export function approveInstitutionRow(
  payload: AdminDashboardPayload,
  institutionId: string,
  actorName = 'Marcus Vance'
): AdminDashboardPayload {
  const target = payload.institutions.find((inst) => inst.id === institutionId);
  if (!target || target.status === 'Active') {
    return payload;
  }

  const next = cloneAdminDashboardPayload(payload);
  const nextInst = next.institutions.find((inst) => inst.id === institutionId);
  if (nextInst) {
    nextInst.status = 'Active';
    nextInst.submittedLabel = 'Approved Just now';
  }

  (Object.keys(next.kpisByRange) as AdminDateRange[]).forEach((rangeKey) => {
    const snap = next.kpisByRange[rangeKey];
    if (snap.pendingInstitutions > 0) {
      snap.pendingInstitutions -= 1;
      snap.activeInstitutions += 1;
    }
  });

  const pendingAfter = next.kpisByRange['30d'].pendingInstitutions;
  next.alerts = next.alerts.map((alert) =>
    alert.id === 'alert-inst-approvals'
      ? {
          ...alert,
          title:
            pendingAfter > 0
              ? `${pendingAfter} Institution Approvals Pending`
              : 'All Institution Approvals Up to Date',
          subtitle:
            pendingAfter > 0
              ? 'Verification documents submitted · Warning'
              : 'No queued verification requests',
        }
      : alert
  );

  next.recentActivity.unshift({
    id: `act-approve-${institutionId}`,
    message: `Institution approved: ${target.name}`,
    timeAgo: 'Just now',
    category: 'Institutions',
  });

  next.auditLogs.unshift({
    id: `aud-${Date.now()}`,
    actor: actorName,
    action: 'Approved institution onboarding',
    target: target.name,
    timestamp: 'Just now',
  });

  return next;
}

export function buildAdminOverviewCsv(
  payload: AdminDashboardPayload,
  dateRange: AdminDateRange
): string {
  const kpi = payload.kpisByRange[dateRange];
  const escape = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    `EdvoSkill Admin Overview Export,${escape(ADMIN_DATE_RANGE_LABELS[dateRange])}`,
    `Updated,${escape(payload.updatedLabel)}`,
    '',
    'KPI Metric,Value,Detail',
    `Total Users,${kpi.totalUsers},${escape(kpi.usersDeltaLabel)}`,
    `Active Users,${kpi.activeUsers},${escape(kpi.activePctLabel)}`,
    `Total Institutions,${kpi.totalInstitutions},${kpi.activeInstitutions} active / ${kpi.pendingInstitutions} pending`,
    `Total Courses,${kpi.totalCourses},${kpi.publishedCourses} published / ${kpi.draftCourses} draft / ${kpi.archivedCourses} archived`,
    `Total Enrollments,${kpi.totalEnrollments},Course records`,
    `Platform Revenue (USD),${kpi.revenueUsd},Authorized financial total`,
    '',
    'Institution,Type,Users,Courses,Status',
    ...payload.institutions.map((i) =>
      [escape(i.name), escape(i.type), i.usersCount, i.coursesCount, escape(i.status)].join(',')
    ),
  ];

  return lines.join('\n');
}
