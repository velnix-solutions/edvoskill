import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INITIAL_ASSIGNMENT_SUBMISSIONS,
  INITIAL_MANAGED_ASSIGNMENTS,
  applyManagedAssignmentStatus,
  buildAssignmentsCsv,
  cloneAssignmentSubmissions,
  cloneManagedAssignments,
  computeAssignmentOverviewMetrics,
  deleteManagedAssignment,
  filterAndSortManagedAssignments,
  filterAssignmentSubmissions,
  updateSubmissionEvaluation,
} from './assignmentManagementData.ts';

test('computeAssignmentOverviewMetrics calculates totals, active live, pending uploads, and review queue accurately', () => {
  const metrics = computeAssignmentOverviewMetrics(INITIAL_MANAGED_ASSIGNMENTS);
  assert.equal(metrics.total, 6);
  assert.equal(metrics.active, 3);
  assert.equal(metrics.pendingSubmissions, 26);
  assert.equal(metrics.awaitingReview, 19);
  assert.equal(metrics.tabCounts.Draft, 1);
  assert.equal(metrics.tabCounts.Published, 3);
  assert.equal(metrics.tabCounts.Closed, 1);
  assert.equal(metrics.tabCounts.Archived, 1);
});

test('filterAndSortManagedAssignments filters by status tab, course, query, and sorts reliably', () => {
  const filtered = filterAndSortManagedAssignments(INITIAL_MANAGED_ASSIGNMENTS, {
    tabStatus: 'Published',
    searchQuery: 'gateway',
    course: 'Full-Stack TypeScript',
    dueFilter: 'all',
    submissionFilter: 'needs-review',
    sortBy: 'due-asc',
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0]?.id, 'ASG-102');

  const bySubmissions = filterAndSortManagedAssignments(INITIAL_MANAGED_ASSIGNMENTS, {
    tabStatus: 'all',
    searchQuery: '',
    course: 'all',
    dueFilter: 'all',
    submissionFilter: 'all',
    sortBy: 'submissions',
  });
  assert.equal(bySubmissions[0]?.id, 'ASG-106');
});

test('applyManagedAssignmentStatus and deleteManagedAssignment mutate cleanly', () => {
  const cloned = cloneManagedAssignments();
  const published = applyManagedAssignmentStatus(cloned, 'ASG-104', 'Published');
  const updated = published.find((a) => a.id === 'ASG-104');
  assert.equal(updated?.status, 'Published');
  assert.notEqual(updated?.assignedDate, '—');

  const remaining = deleteManagedAssignment(published, 'ASG-106');
  assert.equal(remaining.length, cloned.length - 1);
  assert.equal(remaining.some((a) => a.id === 'ASG-106'), false);
});

test('filterAssignmentSubmissions and updateSubmissionEvaluation update grade and status cleanly', () => {
  const subs = cloneAssignmentSubmissions(INITIAL_ASSIGNMENT_SUBMISSIONS);
  const lateOnly = filterAssignmentSubmissions(subs, '', 'Submitted Late', 'all');
  assert.equal(lateOnly.length, 1);
  assert.equal(lateOnly[0]?.id, 'STU-4852');

  const graded = updateSubmissionEvaluation(
    subs,
    'STU-4821',
    96,
    100,
    'Clean Raft leader election implementation.'
  );
  const maya = graded.find((s) => s.id === 'STU-4821');
  assert.equal(maya?.evalStatus, 'Graded');
  assert.equal(maya?.subStatus, 'Graded');
  assert.equal(maya?.marks, '96 / 100');
});

test('buildAssignmentsCsv outputs RFC4180 CSV with expected header and rows', () => {
  const csv = buildAssignmentsCsv(INITIAL_MANAGED_ASSIGNMENTS);
  const lines = csv.split('\n');
  assert.equal(lines.length, INITIAL_MANAGED_ASSIGNMENTS.length + 1);
  assert.match(lines[0] || '', /^ID,Title,Course,Module,Due Date,Status/);
  assert.match(csv, /ASG-101,Distributed KV Store Replication/);
});
