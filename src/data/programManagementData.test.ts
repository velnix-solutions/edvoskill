import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addCourseToProgramRecord,
  applyBulkProgramAction,
  applyProgramStatusMutation,
  buildAdminProgramsCsv,
  cloneAdminManagedPrograms,
  computeProgramOverviewMetrics,
  createOrUpdateProgramRecord,
  filterAndSortAdminPrograms,
  validateCreateProgramInput,
} from './programManagementData';

test('cloneAdminManagedPrograms returns isolated seeded programs', () => {
  const first = cloneAdminManagedPrograms();
  const second = cloneAdminManagedPrograms();
  assert.equal(first.length, 6);
  first[0].name = 'Mutated';
  assert.notEqual(second[0].name, 'Mutated');
});

test('filterAndSortAdminPrograms filters by tab, institution, level, category, mode, search, and sorts cleanly', () => {
  const programs = cloneAdminManagedPrograms();

  const activeOnly = filterAndSortAdminPrograms(programs, {
    tab: 'Active',
    searchQuery: '',
    institutionFilter: 'all',
    levelFilter: 'all',
    categoryFilter: 'all',
    modeFilter: 'all',
    sortBy: 'updated',
  });
  assert.equal(activeOnly.length, 3);
  assert.ok(activeOnly.every((p) => p.status === 'Active'));

  const northbridgeAlpha = filterAndSortAdminPrograms(programs, {
    tab: 'all',
    searchQuery: '',
    institutionFilter: 'Northbridge Academy',
    levelFilter: 'all',
    categoryFilter: 'all',
    modeFilter: 'all',
    sortBy: 'alpha',
  });
  assert.equal(northbridgeAlpha.length, 2);
  assert.equal(northbridgeAlpha[0].name, 'Applied AI & Distributed Systems');
  assert.equal(northbridgeAlpha[1].name, 'Full-Stack TypeScript Foundations');

  const enrolledSorted = filterAndSortAdminPrograms(programs, {
    tab: 'all',
    searchQuery: '',
    institutionFilter: 'all',
    levelFilter: 'all',
    categoryFilter: 'all',
    modeFilter: 'all',
    sortBy: 'enrolled',
  });
  assert.equal(enrolledSorted[0].id, 'PRG-2025-088');
  assert.equal(enrolledSorted[enrolledSorted.length - 1].id, 'PRG-2026-115');

  const searchByCode = filterAndSortAdminPrograms(programs, {
    tab: 'all',
    searchQuery: 'PRG-2026-112',
    institutionFilter: 'all',
    levelFilter: 'all',
    categoryFilter: 'all',
    modeFilter: 'all',
    sortBy: 'updated',
  });
  assert.equal(searchByCode.length, 1);
  assert.equal(searchByCode[0].institution, 'Apex Global Training');
});

test('validateCreateProgramInput rejects invalid fields and accepts valid program payload', () => {
  assert.ok(
    validateCreateProgramInput({
      name: 'AI',
      code: 'PRG-2026-500',
      category: 'Computer Science & AI',
      level: 'Graduate',
      targetAudience: 'Engineers',
      description: 'Desc',
      institution: 'Northbridge Academy',
      duration: '24 Weeks',
      deliveryMode: 'Hybrid Cohort',
      language: 'English',
      maxCapacity: 250,
      requireInstitutionApproval: true,
      visibleInCatalog: true,
      selectedCourseIds: ['crs-301'],
    })
  );

  assert.ok(
    validateCreateProgramInput({
      name: 'Valid Program Name',
      code: 'X',
      category: 'Computer Science & AI',
      level: 'Graduate',
      targetAudience: 'Engineers',
      description: 'Desc',
      institution: 'Northbridge Academy',
      duration: '24 Weeks',
      deliveryMode: 'Hybrid Cohort',
      language: 'English',
      maxCapacity: 250,
      requireInstitutionApproval: true,
      visibleInCatalog: true,
      selectedCourseIds: ['crs-301'],
    })
  );

  assert.equal(
    validateCreateProgramInput({
      name: 'Quantum Systems Architecture',
      code: 'PRG-2026-510',
      category: 'Computer Science & AI',
      level: 'Graduate',
      targetAudience: 'Systems engineers',
      description: 'Graduate track in distributed quantum computing.',
      institution: 'Northbridge Academy (INS-1042)',
      duration: '24 Weeks (2 Terms)',
      deliveryMode: 'Hybrid Cohort',
      language: 'English',
      maxCapacity: 250,
      requireInstitutionApproval: true,
      visibleInCatalog: true,
      selectedCourseIds: ['crs-301', 'crs-308'],
    }),
    null
  );
});

test('createOrUpdateProgramRecord adds published/draft programs and updates metrics cleanly', () => {
  const initial = cloneAdminManagedPrograms();
  const baseMetrics = computeProgramOverviewMetrics(initial);
  assert.equal(baseMetrics.totalPrograms, 124);
  assert.equal(baseMetrics.activePrograms, 89);
  assert.equal(baseMetrics.draftPrograms, 14);
  assert.equal(baseMetrics.pendingReview, 9);
  assert.equal(baseMetrics.totalEnrollments, 28450);

  const { nextPrograms, record } = createOrUpdateProgramRecord(
    initial,
    {
      name: 'Applied Robotics Systems',
      code: 'PRG-2026-520',
      category: 'Computer Science & AI',
      level: 'Graduate',
      targetAudience: 'Robotics engineers',
      description: 'End-to-end robotics autonomy program.',
      institution: 'Northbridge Academy (INS-1042)',
      duration: '24 Weeks',
      deliveryMode: 'Hybrid Cohort',
      language: 'English',
      maxCapacity: 120,
      requireInstitutionApproval: true,
      visibleInCatalog: true,
      selectedCourseIds: ['crs-301', 'crs-308'],
      saveAsDraft: false,
    },
    'Marcus Vance'
  );

  assert.equal(record.id, 'PRG-2026-520');
  assert.equal(record.status, 'Active');
  assert.equal(record.institution, 'Northbridge Academy');

  const updatedMetrics = computeProgramOverviewMetrics(nextPrograms);
  assert.equal(updatedMetrics.totalPrograms, 125);
  assert.equal(updatedMetrics.activePrograms, 90);
});

test('applyProgramStatusMutation, applyBulkProgramAction, and addCourseToProgramRecord preserve audit history', () => {
  const initial = cloneAdminManagedPrograms();
  const mutated = applyProgramStatusMutation(
    initial,
    'PRG-2026-112',
    'Active',
    'Marcus Vance',
    'Compliance checklist approved'
  );
  const approved = mutated.find((p) => p.id === 'PRG-2026-112');
  assert.equal(approved?.status, 'Active');
  assert.ok(approved?.activityHistory[0].summary.includes('Compliance checklist approved'));

  const bulkArchived = applyBulkProgramAction(
    mutated,
    ['PRG-2026-109', 'PRG-2026-115'],
    'archive',
    'Marcus Vance',
    'End-of-term catalog consolidation'
  );
  assert.equal(bulkArchived.find((p) => p.id === 'PRG-2026-109')?.status, 'Archived');
  assert.equal(bulkArchived.find((p) => p.id === 'PRG-2026-115')?.status, 'Archived');

  const withCourse = addCourseToProgramRecord(
    bulkArchived,
    'PRG-2026-112',
    'crs-301',
    'Marcus Vance'
  );
  const updatedCourseProg = withCourse.find((p) => p.id === 'PRG-2026-112');
  assert.equal(updatedCourseProg?.coursesCount, 5);
  assert.ok(updatedCourseProg?.linkedCourses.some((c) => c.id === 'crs-301'));
});

test('buildAdminProgramsCsv escapes commas and preserves all rows', () => {
  const programs = cloneAdminManagedPrograms();
  programs[0].name = 'Applied AI, Cloud & Distributed Systems';
  const csv = buildAdminProgramsCsv(programs);
  const lines = csv.split('\n');
  assert.equal(lines.length, 7);
  assert.ok(lines[1].includes('"Applied AI, Cloud & Distributed Systems"'));
});
