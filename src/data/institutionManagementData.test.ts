import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_ADMIN_MANAGED_INSTITUTIONS,
  applyAdminInstitutionMutation,
  applyBulkAdminInstitutionAction,
  buildAdminInstitutionsCsv,
  cloneAdminManagedInstitutions,
  computeInstitutionOverviewMetrics,
  createAdminManagedInstitutionRecord,
  filterAdminManagedInstitutions,
  validateCreateInstitutionInput,
} from './institutionManagementData';

test('filterAdminManagedInstitutions filters by status tab, type dropdown, and search query', () => {
  const pending = filterAdminManagedInstitutions(INITIAL_ADMIN_MANAGED_INSTITUTIONS, {
    activeTab: 'Pending',
    searchQuery: '',
    typeFilter: 'all',
  });
  assert.equal(pending.length, 1);
  assert.equal(pending[0].id, 'INST-108');

  const byDomain = filterAdminManagedInstitutions(INITIAL_ADMIN_MANAGED_INSTITUTIONS, {
    activeTab: 'all',
    searchQuery: 'pacifictech.edu',
    typeFilter: 'University',
  });
  assert.equal(byDomain.length, 1);
  assert.equal(byDomain[0].name, 'Pacific Tech Institute');
});

test('validateCreateInstitutionInput checks required fields, email formats, and duplicate names', () => {
  const invalidEmail = validateCreateInstitutionInput(
    {
      name: 'Cascade Engineering College',
      type: 'College',
      officialEmail: 'invalid-email',
      location: 'Seattle, United States',
      adminName: 'Dr. Hannah Kim',
      adminEmail: 'h.kim@cascade.edu',
    },
    INITIAL_ADMIN_MANAGED_INSTITUTIONS
  );
  assert.equal(invalidEmail.valid, false);

  const duplicateName = validateCreateInstitutionInput(
    {
      name: 'Pacific Tech Institute',
      type: 'University',
      officialEmail: 'office@pacifictech.edu',
      location: 'San Francisco, US',
      adminName: 'Claire Bennett',
      adminEmail: 'c.bennett@pacifictech.edu',
    },
    INITIAL_ADMIN_MANAGED_INSTITUTIONS
  );
  assert.equal(duplicateName.valid, false);

  const valid = validateCreateInstitutionInput(
    {
      name: 'Cascade Engineering College',
      type: 'College',
      officialEmail: 'admin@cascade.edu',
      location: 'Seattle, United States',
      adminName: 'Dr. Hannah Kim',
      adminEmail: 'h.kim@cascade.edu',
    },
    INITIAL_ADMIN_MANAGED_INSTITUTIONS
  );
  assert.equal(valid.valid, true);
});

test('createAdminManagedInstitutionRecord and computeInstitutionOverviewMetrics update totals cleanly', () => {
  const created = createAdminManagedInstitutionRecord(
    {
      name: 'Cascade Engineering College',
      type: 'College',
      officialEmail: 'admin@cascade.edu',
      location: 'Seattle, United States',
      adminName: 'Dr. Hannah Kim',
      adminEmail: 'h.kim@cascade.edu',
    },
    INITIAL_ADMIN_MANAGED_INSTITUTIONS,
    'Marcus Vance'
  );
  assert.equal(created.initials, 'CE');
  assert.equal(created.domain, 'cascade.edu');
  assert.equal(created.status, 'Pending');

  const next = [created, ...cloneAdminManagedInstitutions()];
  const metrics = computeInstitutionOverviewMetrics(next);
  assert.equal(metrics.totalInstitutions, 35);
  assert.equal(metrics.pendingApproval, 6);
});

test('applyAdminInstitutionMutation and applyBulkAdminInstitutionAction update status and audit trail', () => {
  const approved = applyAdminInstitutionMutation(
    INITIAL_ADMIN_MANAGED_INSTITUTIONS,
    'INST-108',
    { status: 'Active' },
    'Marcus Vance'
  );
  const northbridge = approved.find((i) => i.id === 'INST-108');
  assert.equal(northbridge?.status, 'Active');
  assert.equal(northbridge?.verificationLabel, 'Verified & Active');

  const bulkSuspended = applyBulkAdminInstitutionAction(
    INITIAL_ADMIN_MANAGED_INSTITUTIONS,
    ['INST-101', 'INST-108'],
    'suspend',
    'Annual compliance audit',
    'Marcus Vance'
  );
  assert.equal(bulkSuspended.find((i) => i.id === 'INST-101')?.status, 'Suspended');
  assert.equal(
    bulkSuspended.find((i) => i.id === 'INST-108')?.suspendedReason,
    'Annual compliance audit'
  );
});

test('buildAdminInstitutionsCsv outputs structured CSV rows', () => {
  const csv = buildAdminInstitutionsCsv(INITIAL_ADMIN_MANAGED_INSTITUTIONS);
  assert.match(
    csv,
    /Institution ID,Institution Name,Type,Location,Domain,Primary Administrator,Users,Courses,Status/
  );
  assert.match(csv, /INST-101,Pacific Tech Institute,University/);
});
