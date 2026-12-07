import {
  AdminAuditCategory,
  AdminAuditCategoryTab,
  AdminAuditConfigHistoryRecord,
  AdminAuditDateRange,
  AdminAuditEventRecord,
  AdminAuditExportFormat,
  AdminAuditLogsPayload,
  AdminAuditOverviewMetrics,
  AdminAuditResult,
  AdminAuditSeverity,
} from '../types/edvoskill';

export const AUDIT_CATEGORIES: AdminAuditCategory[] = [
  'Authentication',
  'User Management',
  'Program & Course',
  'Payment',
  'System Config',
];

export const AUDIT_EXPORT_FORMATS: AdminAuditExportFormat[] = ['CSV', 'XLSX', 'PDF'];

export const INITIAL_AUDIT_EVENTS: AdminAuditEventRecord[] = [
  {
    id: 'AUD-99412',
    timestampLabel: 'Dec 6 · 03:18',
    utcLabel: 'Dec 6, 2026 · 03:18 UTC',
    dateBuckets: ['today', '7d', '30d', '90d'],
    actor: 'Marcus Vance',
    role: 'Platform Admin',
    category: 'Program & Course',
    action: 'Program Published',
    target: 'PRG-2026-104',
    result: 'Success',
    severity: 'Informational',
    correlationId: 'req_884a19c2',
    changes: [{ field: 'Status', previous: 'Draft', current: 'Active' }],
  },
  {
    id: 'AUD-99408',
    timestampLabel: 'Dec 6 · 01:12',
    utcLabel: 'Dec 6, 2026 · 01:12 UTC',
    dateBuckets: ['today', '7d', '30d', '90d'],
    actor: 'USR-8841',
    role: 'Student',
    category: 'Authentication',
    action: 'Repeated Failed Login Attempts',
    target: 'Auth Session',
    result: 'Denied',
    severity: 'Warning',
    correlationId: 'req_771f04a9',
    changes: [
      { field: 'Lockout State', previous: 'Unlocked', current: 'Cooldown (15 min)' },
      { field: 'Credential Hash', previous: '[REDACTED]', current: '[REDACTED]' },
    ],
  },
  {
    id: 'AUD-99401',
    timestampLabel: 'Dec 6 · 00:45',
    utcLabel: 'Dec 6, 2026 · 00:45 UTC',
    dateBuckets: ['today', '7d', '30d', '90d'],
    actor: 'Marcus Vance',
    role: 'Platform Admin',
    category: 'Payment',
    action: 'Refund Submitted to Provider',
    target: 'TXN-904712',
    result: 'Success',
    severity: 'Informational',
    correlationId: 'req_619c20e1',
    changes: [
      { field: 'Refund Status', previous: 'Pending Review', current: 'Submitted ($149.00 USD)' },
    ],
  },
  {
    id: 'AUD-99395',
    timestampLabel: 'Dec 5 · 22:04',
    utcLabel: 'Dec 5, 2026 · 22:04 UTC',
    dateBuckets: ['7d', '30d', '90d'],
    actor: 'USR-7120',
    role: 'Instructor',
    category: 'Authentication',
    action: 'Unauthorized Admin Route Access',
    target: '/admin-settings',
    result: 'Denied',
    severity: 'High',
    correlationId: 'req_540d88b3',
    changes: [{ field: 'Access Guard', previous: 'Instructor Scope', current: 'Blocked (403)' }],
  },
  {
    id: 'AUD-99382',
    timestampLabel: 'Dec 5 · 14:22',
    utcLabel: 'Dec 5, 2026 · 14:22 UTC',
    dateBuckets: ['7d', '30d', '90d'],
    actor: 'Marcus Vance',
    role: 'Platform Admin',
    category: 'System Config',
    action: 'Idle Session Timeout Updated',
    target: 'Security Policy',
    result: 'Success',
    severity: 'Informational',
    correlationId: 'req_492a71d0',
    changes: [{ field: 'Idle Session Timeout', previous: '45 min', current: '60 min' }],
  },
  {
    id: 'AUD-99374',
    timestampLabel: 'Dec 5 · 11:09',
    utcLabel: 'Dec 5, 2026 · 11:09 UTC',
    dateBuckets: ['7d', '30d', '90d'],
    actor: 'Marcus Vance',
    role: 'Platform Admin',
    category: 'User Management',
    action: 'User Account Suspended',
    target: 'USR-4419',
    result: 'Success',
    severity: 'Warning',
    correlationId: 'req_310e55f4',
    changes: [{ field: 'Account Status', previous: 'Active', current: 'Suspended' }],
  },
  {
    id: 'AUD-99341',
    timestampLabel: 'Nov 24 · 16:40',
    utcLabel: 'Nov 24, 2026 · 16:40 UTC',
    dateBuckets: ['30d', '90d'],
    actor: 'Marcus Vance',
    role: 'Platform Admin',
    category: 'System Config',
    action: 'Minimum Password Length Updated',
    target: 'Security Policy',
    result: 'Success',
    severity: 'Informational',
    correlationId: 'req_201b33c8',
    changes: [{ field: 'Min Password Length', previous: '8 chars', current: '10 chars' }],
  },
  {
    id: 'AUD-99290',
    timestampLabel: 'Oct 19 · 09:15',
    utcLabel: 'Oct 19, 2026 · 09:15 UTC',
    dateBuckets: ['90d'],
    actor: 'System Scheduler',
    role: 'Platform Service',
    category: 'Payment',
    action: 'Monthly Gateway Reconciliation Sync',
    target: 'Billing Ledger',
    result: 'Failed',
    severity: 'High',
    correlationId: 'req_109f44a2',
    changes: [{ field: 'Sync State', previous: 'Running', current: 'Timeout Retry Scheduled' }],
  },
];

export const INITIAL_AUDIT_CONFIG_HISTORY: AdminAuditConfigHistoryRecord[] = [
  {
    id: 'aud-cfg-1',
    setting: 'Idle Session Timeout',
    previousValue: '45 min',
    newValue: '60 min',
    updatedBy: 'Marcus Vance',
    eventId: 'AUD-99382',
    timestamp: 'Dec 5 · 14:22 UTC',
  },
  {
    id: 'aud-cfg-2',
    setting: 'Minimum Password Length',
    previousValue: '8 chars',
    newValue: '10 chars',
    updatedBy: 'Marcus Vance',
    eventId: 'AUD-99341',
    timestamp: 'Nov 24 · 16:40 UTC',
  },
];

export function cloneAdminAuditLogsPayload(): AdminAuditLogsPayload {
  return {
    latestLogLabel: 'Latest log: Dec 6, 2026 · 03:18 UTC',
    rangeLabel: 'Range: Last 30 Days',
    events: INITIAL_AUDIT_EVENTS.map((ev) => ({
      ...ev,
      dateBuckets: [...ev.dateBuckets],
      changes: ev.changes.map((c) => ({ ...c })),
    })),
    configHistory: INITIAL_AUDIT_CONFIG_HISTORY.map((c) => ({ ...c })),
  };
}

export function computeAuditOverviewMetrics(
  events: AdminAuditEventRecord[],
  dateRange: AdminAuditDateRange
): AdminAuditOverviewMetrics {
  const scoped = events.filter((ev) => ev.dateBuckets.includes(dateRange));
  const baselineCount30d = 7;
  const extraCount = Math.max(0, scoped.length - baselineCount30d);

  if (dateRange === '30d' && scoped.length >= baselineCount30d) {
    const extraSuccess = scoped
      .slice(0, extraCount)
      .filter((e) => e.result === 'Success').length;
    const extraFailed = scoped
      .slice(0, extraCount)
      .filter((e) => e.result !== 'Success').length;
    const extraSecurity = scoped
      .slice(0, extraCount)
      .filter(
        (e) =>
          e.category === 'Authentication' ||
          e.category === 'System Config' ||
          e.severity === 'High' ||
          e.severity === 'Critical'
      ).length;

    const totalEvents = 14820 + extraCount;
    const successfulEvents = 14310 + extraSuccess;
    const failedEvents = 392 + extraFailed;
    const securityEvents = 118 + extraSecurity;
    const successRatePct = `${((successfulEvents / totalEvents) * 100).toFixed(1)}%`;

    return {
      totalEvents,
      successfulEvents,
      failedEvents,
      securityEvents,
      successRatePct,
    };
  }

  const totalEvents = scoped.length;
  const successfulEvents = scoped.filter((e) => e.result === 'Success').length;
  const failedEvents = scoped.filter((e) => e.result !== 'Success').length;
  const securityEvents = scoped.filter(
    (e) =>
      e.category === 'Authentication' ||
      e.category === 'System Config' ||
      e.severity === 'High' ||
      e.severity === 'Critical'
  ).length;
  const successRatePct =
    totalEvents > 0 ? `${((successfulEvents / totalEvents) * 100).toFixed(1)}%` : '0.0%';

  return {
    totalEvents,
    successfulEvents,
    failedEvents,
    securityEvents,
    successRatePct,
  };
}

export function filterAuditEvents(
  events: AdminAuditEventRecord[],
  filters: {
    tab: AdminAuditCategoryTab;
    search: string;
    dateRange: AdminAuditDateRange;
    result: 'all' | AdminAuditResult;
    severity: 'all' | AdminAuditSeverity;
  }
): AdminAuditEventRecord[] {
  const q = filters.search.trim().toLowerCase();
  return events.filter((ev) => {
    if (!ev.dateBuckets.includes(filters.dateRange)) return false;
    if (filters.tab !== 'all' && ev.category !== filters.tab) return false;
    if (filters.result !== 'all' && ev.result !== filters.result) return false;
    if (filters.severity !== 'all' && ev.severity !== filters.severity) return false;
    if (
      q &&
      !ev.id.toLowerCase().includes(q) &&
      !ev.actor.toLowerCase().includes(q) &&
      !ev.action.toLowerCase().includes(q) &&
      !ev.target.toLowerCase().includes(q) &&
      !ev.category.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });
}

export function recordAuditExportEvent(
  current: AdminAuditLogsPayload,
  actorName: string,
  format: AdminAuditExportFormat,
  exportedCount: number
): AdminAuditLogsPayload {
  const cleanActor = actorName.trim().slice(0, 80) || 'Platform Admin';
  const nextNumber = 99420 + current.events.length;
  const newEvent: AdminAuditEventRecord = {
    id: `AUD-${nextNumber}`,
    timestampLabel: 'Dec 6 · Just now',
    utcLabel: 'Dec 6, 2026 · Just now (UTC)',
    dateBuckets: ['today', '7d', '30d', '90d'],
    actor: cleanActor,
    role: 'Platform Admin',
    category: 'System Config',
    action: `Audit Report Exported (${format})`,
    target: `${exportedCount} redacted records`,
    result: 'Success',
    severity: 'Informational',
    correlationId: `req_exp_${Date.now().toString(36)}`,
    changes: [
      { field: 'Export Format', previous: 'None', current: format },
      { field: 'Credential Redaction', previous: 'Enforced', current: 'Verified' },
    ],
  };

  return {
    ...current,
    latestLogLabel: 'Latest log: Dec 6, 2026 · Just now (UTC)',
    events: [newEvent, ...current.events],
  };
}

function escapeCsvCell(raw: string): string {
  const safe = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  const escaped = safe.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function buildAuditLogsCsv(events: AdminAuditEventRecord[]): string {
  const headers = [
    'Event ID',
    'Timestamp UTC',
    'Actor',
    'Role',
    'Category',
    'Action',
    'Target',
    'Result',
    'Severity',
    'Correlation ID',
  ];
  const rows = events.map((ev) => [
    ev.id,
    ev.utcLabel,
    ev.actor,
    ev.role,
    ev.category,
    ev.action,
    ev.target,
    ev.result,
    ev.severity,
    ev.correlationId,
  ]);
  return [headers, ...rows]
    .map((row) => row.map((cell) => escapeCsvCell(String(cell))).join(','))
    .join('\n');
}
