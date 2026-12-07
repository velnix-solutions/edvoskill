import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyEvaluationAction,
  cloneEvaluationQueue,
  computeEvaluationOverviewMetrics,
  computeRubricTotals,
  filterAndSortEvaluationQueue,
} from './evaluationWorkspaceData.ts';

test('computeRubricTotals calculates sum, percentage, and flags out-of-range scores', () => {
  const valid = computeRubricTotals([
    { id: 'r1', title: 'Understanding', max: 20, score: 18 },
    { id: 'r2', title: 'Accuracy', max: 30, score: 27 },
  ]);
  assert.equal(valid.totalScore, 45);
  assert.equal(valid.maxTotal, 50);
  assert.equal(valid.percent, 90);
  assert.equal(valid.hasError, false);

  const exceeded = computeRubricTotals([
    { id: 'r1', title: 'Understanding', max: 20, score: 25 },
  ]);
  assert.equal(exceeded.hasError, true);

  const negative = computeRubricTotals([
    { id: 'r1', title: 'Understanding', max: 20, score: -1 },
  ]);
  assert.equal(negative.hasError, true);
});

test('computeEvaluationOverviewMetrics counts queue buckets and overview totals cleanly', () => {
  const queue = cloneEvaluationQueue();
  const metrics = computeEvaluationOverviewMetrics(queue);
  assert.equal(metrics.totalCount, 5);
  assert.equal(metrics.pendingCount, 2);
  assert.equal(metrics.inProgressCount, 1);
  assert.equal(metrics.evaluatedCount, 1);
  assert.equal(metrics.returnedCount, 1);
  assert.equal(metrics.pendingOverviewTotal, 14);
  assert.equal(metrics.inProgressOverviewTotal, 5);
  assert.equal(metrics.evaluatedOverviewTotal, 38);
});

test('filterAndSortEvaluationQueue filters by tab, course, assignment, query and sorts accurately', () => {
  const queue = cloneEvaluationQueue();
  const pendingOnly = filterAndSortEvaluationQueue(queue, {
    tab: 'Pending Review',
    course: 'all',
    assignment: 'all',
    query: '',
    sortBy: 'submitted-desc',
  });
  assert.equal(pendingOnly.length, 2);
  assert.equal(pendingOnly[0].id, 'SUB-03');

  const dueSorted = filterAndSortEvaluationQueue(queue, {
    tab: 'all',
    course: 'Distributed Databases',
    assignment: 'all',
    query: 'maya',
    sortBy: 'due-asc',
  });
  assert.equal(dueSorted.length, 1);
  assert.equal(dueSorted[0].studentName, 'Maya Lin');

  const statusSorted = filterAndSortEvaluationQueue(queue, {
    tab: 'all',
    course: 'all',
    assignment: 'all',
    query: '',
    sortBy: 'status',
  });
  assert.equal(statusSorted[0].status, 'Pending Review');
  assert.equal(statusSorted[statusSorted.length - 1].status, 'Evaluated');
});

test('applyEvaluationAction updates save-draft, return-revision, and finalize cleanly', () => {
  const queue = cloneEvaluationQueue();
  const sampleRubric = [
    { id: 'r1', title: 'Understanding', max: 20, score: 19 },
    { id: 'r2', title: 'Technical Accuracy', max: 30, score: 28 },
    { id: 'r3', title: 'Problem Solving', max: 25, score: 23 },
    { id: 'r4', title: 'Presentation', max: 15, score: 14 },
    { id: 'r5', title: 'Completeness', max: 10, score: 9 },
  ];

  const drafted = applyEvaluationAction(queue, 'SUB-01', 'save-draft', {
    rubricCriteria: sampleRubric,
    studentFeedback: 'Draft feedback saved.',
    privateNotes: 'Draft private note.',
  });
  assert.equal(drafted.find((x) => x.id === 'SUB-01')?.status, 'In Progress');

  const returned = applyEvaluationAction(drafted, 'SUB-01', 'return-revision', {
    rubricCriteria: sampleRubric,
    studentFeedback: 'Please fix unit test 4.',
    privateNotes: 'Missing assertion.',
    revisionNote: 'Add stale-term unit test log.',
  });
  const subReturned = returned.find((x) => x.id === 'SUB-01');
  assert.equal(subReturned?.status, 'Returned for Revision');
  assert.equal(subReturned?.marksLabel, '—');
  assert.equal(subReturned?.history[0].badgeText, 'Revision');

  const finalized = applyEvaluationAction(returned, 'SUB-01', 'finalize', {
    rubricCriteria: sampleRubric,
    studentFeedback: 'All tests passed cleanly.',
    privateNotes: 'Verified final.',
  });
  const subFinalized = finalized.find((x) => x.id === 'SUB-01');
  assert.equal(subFinalized?.status, 'Evaluated');
  assert.equal(subFinalized?.marksLabel, '93 / 100');
  assert.equal(subFinalized?.history[0].badgeText, '93 / 100');
});
