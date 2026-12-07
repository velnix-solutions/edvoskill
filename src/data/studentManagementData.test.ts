import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_MANAGED_STUDENTS,
  appendStudentMessageNote,
  applyEnrollmentAction,
  buildStudentsCsv,
  computeStudentDirectoryMetrics,
  filterAndSortManagedStudents,
} from './studentManagementData';

test('filterAndSortManagedStudents filters by search query, course, and status and sorts reliably', () => {
  const bySearch = filterAndSortManagedStudents(INITIAL_MANAGED_STUDENTS, {
    query: 'maya',
    course: 'all',
    status: 'all',
    sort: 'recent',
  });
  assert.equal(bySearch.length, 1);
  assert.equal(bySearch[0].id, 'STU-2026-0512');

  const byCourseAndStatus = filterAndSortManagedStudents(INITIAL_MANAGED_STUDENTS, {
    query: '',
    course: 'AI Agents & Prompt Systems',
    status: 'pending',
    sort: 'recent',
  });
  assert.equal(byCourseAndStatus.length, 1);
  assert.equal(byCourseAndStatus[0].name, 'Sofia Garcia');

  const highProgress = filterAndSortManagedStudents(INITIAL_MANAGED_STUDENTS, {
    query: '',
    course: 'all',
    status: 'all',
    sort: 'high',
  });
  assert.equal(highProgress[0].name, 'Noah Kim');
  assert.equal(highProgress[highProgress.length - 1].name, 'Sofia Garcia');

  const alphaSorted = filterAndSortManagedStudents(INITIAL_MANAGED_STUDENTS, {
    query: '',
    course: 'all',
    status: 'all',
    sort: 'alpha',
  });
  assert.equal(alphaSorted[0].name, 'Alex Johnson');
  assert.equal(alphaSorted[alphaSorted.length - 1].name, 'Sofia Garcia');
});

test('computeStudentDirectoryMetrics calculates baseline and live enrollment deltas accurately', () => {
  const baseMetrics = computeStudentDirectoryMetrics(INITIAL_MANAGED_STUDENTS);
  assert.deepEqual(baseMetrics, {
    totalStudents: 116,
    activeStudents: 94,
    requiringAttention: 6,
    pendingEnrollments: 2,
  });

  const approved = applyEnrollmentAction(INITIAL_MANAGED_STUDENTS, 'STU-2026-0719', 'approve');
  const afterApproveMetrics = computeStudentDirectoryMetrics(approved);
  assert.equal(afterApproveMetrics.pendingEnrollments, 1);
  assert.equal(afterApproveMetrics.activeStudents, 95);
});

test('applyEnrollmentAction approves, suspends, reinstates, and removes student records cleanly', () => {
  const approved = applyEnrollmentAction(INITIAL_MANAGED_STUDENTS, 'STU-2026-0719', 'approve');
  const sofia = approved.find((s) => s.id === 'STU-2026-0719');
  assert.equal(sofia?.status, 'active');
  assert.match(sofia?.timeline[0].text ?? '', /Enrollment approved/);

  const suspended = applyEnrollmentAction(approved, 'STU-2026-0418', 'suspend');
  const alexSuspended = suspended.find((s) => s.id === 'STU-2026-0418');
  assert.equal(alexSuspended?.status, 'suspended');

  const reinstated = applyEnrollmentAction(suspended, 'STU-2026-0418', 'reinstate');
  const alexReinstated = reinstated.find((s) => s.id === 'STU-2026-0418');
  assert.equal(alexReinstated?.status, 'active');

  const removed = applyEnrollmentAction(reinstated, 'STU-2026-0604', 'remove');
  assert.equal(removed.some((s) => s.id === 'STU-2026-0604'), false);
  assert.equal(removed.length, INITIAL_MANAGED_STUDENTS.length - 1);
});

test('appendStudentMessageNote records instructor message and buildStudentsCsv outputs RFC4180 CSV', () => {
  const messaged = appendStudentMessageNote(
    INITIAL_MANAGED_STUDENTS,
    'STU-2026-0604',
    'Checking in on your Tool-Calling Quiz progress!'
  );
  const liam = messaged.find((s) => s.id === 'STU-2026-0604');
  assert.match(liam?.timeline[0].text ?? '', /Checking in on your Tool-Calling Quiz progress/);

  const csv = buildStudentsCsv(INITIAL_MANAGED_STUDENTS);
  const lines = csv.split('\n');
  assert.equal(lines.length, 6);
  assert.match(lines[0], /^Student ID,Name,Email,Course/);
  assert.match(lines[1], /^STU-2026-0418,Alex Johnson,/);
});
