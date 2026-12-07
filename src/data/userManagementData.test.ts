import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_ADMIN_MANAGED_USERS,
  applyAdminUserMutation,
  applyBulkAdminUserAction,
  buildAdminUsersCsv,
  cloneAdminManagedUsers,
  computeUserOverviewMetrics,
  createAdminManagedUserRecord,
  filterAdminManagedUsers,
  validateCreateAdminUserInput,
} from './userManagementData';

test('filterAdminManagedUsers filters by category tab, institution, status, and search query', () => {
  const instructors = filterAdminManagedUsers(INITIAL_ADMIN_MANAGED_USERS, {
    activeTab: 'Instructor',
    searchQuery: '',
    institutionFilter: 'all',
    statusFilter: 'all',
  });
  assert.equal(instructors.length, 2);
  assert.ok(instructors.every((u) => u.role === 'Instructor'));

  const pending = filterAdminManagedUsers(INITIAL_ADMIN_MANAGED_USERS, {
    activeTab: 'Pending',
    searchQuery: '',
    institutionFilter: 'all',
    statusFilter: 'all',
  });
  assert.equal(pending.length, 1);
  assert.equal(pending[0].id, 'USR-4867');

  const byQuery = filterAdminManagedUsers(INITIAL_ADMIN_MANAGED_USERS, {
    activeTab: 'all',
    searchQuery: 'usr-1104',
    institutionFilter: 'Pacific Tech Institute',
    statusFilter: 'Active',
  });
  assert.equal(byQuery.length, 1);
  assert.equal(byQuery[0].name, 'Claire Bennett');
});

test('validateCreateAdminUserInput enforces valid name, email, and duplicate check', () => {
  const invalidEmail = validateCreateAdminUserInput(
    {
      name: 'Jordan Ellis',
      email: 'not-an-email',
      role: 'Instructor',
      institution: 'Pacific Tech Institute',
      sendInvite: true,
    },
    INITIAL_ADMIN_MANAGED_USERS
  );
  assert.equal(invalidEmail.valid, false);

  const duplicateEmail = validateCreateAdminUserInput(
    {
      name: 'Elena Duplicate',
      email: 'ELENA.ROSS@pacifictech.edu',
      role: 'Instructor',
      institution: 'Pacific Tech Institute',
      sendInvite: true,
    },
    INITIAL_ADMIN_MANAGED_USERS
  );
  assert.equal(duplicateEmail.valid, false);

  const valid = validateCreateAdminUserInput(
    {
      name: 'Jordan Ellis',
      email: 'jordan.ellis@pacifictech.edu',
      role: 'Instructor',
      institution: 'Pacific Tech Institute',
      sendInvite: true,
    },
    INITIAL_ADMIN_MANAGED_USERS
  );
  assert.equal(valid.valid, true);
});

test('createAdminManagedUserRecord and computeUserOverviewMetrics update counts accurately', () => {
  const created = createAdminManagedUserRecord(
    {
      name: 'Jordan Ellis',
      email: 'jordan.ellis@pacifictech.edu',
      role: 'Instructor',
      institution: 'Pacific Tech Institute',
      sendInvite: true,
    },
    INITIAL_ADMIN_MANAGED_USERS,
    'Marcus Vance'
  );
  assert.equal(created.initials, 'JE');
  assert.equal(created.verification, 'Pending');
  assert.equal(created.status, 'Inactive');

  const nextUsers = [created, ...cloneAdminManagedUsers()];
  const metrics = computeUserOverviewMetrics(nextUsers);
  assert.equal(metrics.totalUsers, 4821);
  assert.equal(metrics.instructors, 483);
  assert.equal(metrics.pendingVerification, 49);
});

test('applyAdminUserMutation and applyBulkAdminUserAction update role, status, and audit trail', () => {
  const updatedRole = applyAdminUserMutation(
    INITIAL_ADMIN_MANAGED_USERS,
    'USR-4821',
    { role: 'Instructor' },
    'Marcus Vance'
  );
  const maya = updatedRole.find((u) => u.id === 'USR-4821');
  assert.equal(maya?.role, 'Instructor');
  assert.match(maya?.auditSummary || '', /Role changed to Instructor/);

  const bulkSuspended = applyBulkAdminUserAction(
    INITIAL_ADMIN_MANAGED_USERS,
    ['USR-2041', 'USR-4821'],
    'suspend',
    'Security audit hold',
    'Marcus Vance'
  );
  assert.equal(bulkSuspended.find((u) => u.id === 'USR-2041')?.status, 'Suspended');
  assert.equal(bulkSuspended.find((u) => u.id === 'USR-4821')?.suspendedReason, 'Security audit hold');
});

test('buildAdminUsersCsv outputs clean header and escaped rows', () => {
  const csv = buildAdminUsersCsv(INITIAL_ADMIN_MANAGED_USERS);
  assert.match(csv, /User ID,Full Name,Email,Role,Institution,Verification,Status,Last Sign-In/);
  assert.match(csv, /USR-2041,Dr\. Elena Ross,elena\.ross@pacifictech\.edu,Instructor/);
});
