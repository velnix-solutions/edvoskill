import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_ADMIN_DASHBOARD_PAYLOAD,
  approveInstitutionRow,
  buildAdminOverviewCsv,
  canAccessAdminDashboard,
  filterAdminDashboardItems,
} from './adminDashboardData.ts';
import { UserSession } from '../types/edvoskill.ts';

const ADMIN_SESSION: UserSession = {
  id: 'admin-1',
  name: 'Marcus Vance',
  email: 'admin@pacific.edu',
  role: 'institution',
  institutionName: 'Pacific Tech Institute',
  track: 'Pacific Tech Institute · Campus Workspace',
  streakDays: 12,
  verified: true,
};

const STUDENT_SESSION: UserSession = {
  id: 'stu-1',
  name: 'Alex Johnson',
  email: 'alex@edvoskill.edu',
  role: 'student',
  track: 'Computer Science',
  streakDays: 8,
  verified: true,
};

const INSTRUCTOR_SESSION: UserSession = {
  id: 'inst-1',
  name: 'Dr. Elena Ross',
  email: 'elena@edvoskill.edu',
  role: 'instructor',
  track: 'Instructor Cohort Workspace',
  streakDays: 10,
  verified: true,
};

test('canAccessAdminDashboard restricts access to authenticated institution role', () => {
  assert.equal(canAccessAdminDashboard(null), false);
  assert.equal(canAccessAdminDashboard(STUDENT_SESSION), false);
  assert.equal(canAccessAdminDashboard(INSTRUCTOR_SESSION), false);
  assert.equal(canAccessAdminDashboard(ADMIN_SESSION), true);
});

test('filterAdminDashboardItems filters institutions, alerts, activity, and audit logs cleanly', () => {
  const filtered = filterAdminDashboardItems(INITIAL_ADMIN_DASHBOARD_PAYLOAD, 'northbridge');
  assert.equal(filtered.institutions.length, 1);
  assert.equal(filtered.institutions[0].id, 'inst-northbridge');
  assert.equal(filtered.recentActivity.length, 1);

  const empty = filterAdminDashboardItems(INITIAL_ADMIN_DASHBOARD_PAYLOAD, 'nonexistent-query');
  assert.equal(empty.institutions.length, 0);
  assert.equal(empty.auditLogs.length, 0);
});

test('approveInstitutionRow activates pending institution and records audit trail', () => {
  const updated = approveInstitutionRow(
    INITIAL_ADMIN_DASHBOARD_PAYLOAD,
    'inst-northbridge',
    'Marcus Vance'
  );
  const target = updated.institutions.find((i) => i.id === 'inst-northbridge');
  assert.equal(target?.status, 'Active');
  assert.equal(updated.kpisByRange['30d'].pendingInstitutions, 4);
  assert.equal(updated.kpisByRange['30d'].activeInstitutions, 30);
  assert.equal(updated.auditLogs[0].action, 'Approved institution onboarding');
  assert.equal(updated.auditLogs[0].target, 'Northbridge Academy');
});

test('buildAdminOverviewCsv outputs structured KPI and institution rows', () => {
  const csv = buildAdminOverviewCsv(INITIAL_ADMIN_DASHBOARD_PAYLOAD, '30d');
  assert.ok(csv.includes('EdvoSkill Admin Overview Export,Last 30 Days'));
  assert.ok(csv.includes('Total Users,4820'));
  assert.ok(csv.includes('Pacific Tech Institute,University,1240,48,Active'));
});
