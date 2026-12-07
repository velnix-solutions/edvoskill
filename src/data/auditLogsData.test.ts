import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAuditLogsCsv,
  cloneAdminAuditLogsPayload,
  computeAuditOverviewMetrics,
  filterAuditEvents,
  recordAuditExportEvent,
} from './auditLogsData';

test('cloneAdminAuditLogsPayload provides isolated events and config history', () => {
  const a = cloneAdminAuditLogsPayload();
  const b = cloneAdminAuditLogsPayload();
  a.events[0].action = 'Mutated';
  a.configHistory[0].newValue = '999 min';
  assert.notEqual(b.events[0].action, 'Mutated');
  assert.notEqual(b.configHistory[0].newValue, '999 min');
});

test('filterAuditEvents filters by date range, category tab, result, severity, and search', () => {
  const { events } = cloneAdminAuditLogsPayload();

  const authEvents = filterAuditEvents(events, {
    tab: 'Authentication',
    search: '',
    dateRange: '30d',
    result: 'all',
    severity: 'all',
  });
  assert.equal(authEvents.length, 2);
  assert.ok(authEvents.every((e) => e.category === 'Authentication'));

  const highDenied = filterAuditEvents(events, {
    tab: 'all',
    search: 'USR-7120',
    dateRange: '30d',
    result: 'Denied',
    severity: 'High',
  });
  assert.equal(highDenied.length, 1);
  assert.equal(highDenied[0].id, 'AUD-99395');

  const todayEvents = filterAuditEvents(events, {
    tab: 'all',
    search: '',
    dateRange: 'today',
    result: 'all',
    severity: 'all',
  });
  assert.equal(todayEvents.length, 3);
});

test('computeAuditOverviewMetrics reports baseline 30d counts and scoped window metrics', () => {
  const { events } = cloneAdminAuditLogsPayload();

  const m30 = computeAuditOverviewMetrics(events, '30d');
  assert.equal(m30.totalEvents, 14820);
  assert.equal(m30.successfulEvents, 14310);
  assert.equal(m30.failedEvents, 392);

  const mToday = computeAuditOverviewMetrics(events, 'today');
  assert.equal(mToday.totalEvents, 3);
  assert.equal(mToday.successfulEvents, 2);
  assert.equal(mToday.failedEvents, 1);
});

test('recordAuditExportEvent prepends a redacted export event and buildAuditLogsCsv neutralizes formulas', () => {
  const payload = cloneAdminAuditLogsPayload();
  const updated = recordAuditExportEvent(payload, 'Marcus Vance', 'CSV', 7);
  assert.equal(updated.events.length, payload.events.length + 1);
  assert.equal(updated.events[0].action, 'Audit Report Exported (CSV)');
  assert.equal(updated.events[0].target, '7 redacted records');

  const csv = buildAuditLogsCsv([
    {
      ...updated.events[0],
      action: '=CMD("calc")',
    },
  ]);
  assert.ok(csv.includes('"\'=CMD(""calc"")"'));
  assert.ok(csv.startsWith('"Event ID","Timestamp UTC"'));
});
