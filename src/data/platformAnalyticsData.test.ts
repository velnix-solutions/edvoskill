import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildPlatformAnalyticsAggregateCsv,
  createGeneratedReportRecord,
  resolveFilteredAnalyticsSnapshot,
} from './platformAnalyticsData';

test('resolveFilteredAnalyticsSnapshot returns default 30d platform overview KPIs and 4 institutions', () => {
  const snap = resolveFilteredAnalyticsSnapshot({
    dateRange: '30d',
    institutionFilter: 'all',
    categoryFilter: 'all',
    roleFilter: 'all',
    searchQuery: '',
    instSortBy: 'users',
  });

  assert.equal(snap.totalUsers, 48920);
  assert.equal(snap.activeUsers, 31480);
  assert.equal(snap.totalInstitutions, 36);
  assert.equal(snap.totalCourses, 642);
  assert.equal(snap.totalEnrollments, 89340);
  assert.equal(snap.completionRate, 76.8);
  assert.equal(snap.institutions.length, 4);
  assert.equal(snap.growthSeries.length, 6);
  assert.equal(snap.operations.status, 'Operational');
});

test('resolveFilteredAnalyticsSnapshot scopes institutions, courses, sorting, and partial telemetry state', () => {
  const byCourseSort = resolveFilteredAnalyticsSnapshot({
    dateRange: '90d',
    institutionFilter: 'all',
    categoryFilter: 'all',
    roleFilter: 'all',
    searchQuery: '',
    instSortBy: 'courses',
    partialMode: true,
  });

  assert.equal(byCourseSort.institutions[0].name, 'Northbridge Academy');
  assert.equal(byCourseSort.operations.status, 'Unavailable');

  const scoped = resolveFilteredAnalyticsSnapshot({
    dateRange: '30d',
    institutionFilter: 'Pacific Institute of Tech',
    categoryFilter: 'Data Engineering',
    roleFilter: 'Students',
    searchQuery: '',
    instSortBy: 'enrollments',
  });

  assert.equal(scoped.institutions.length, 1);
  assert.equal(scoped.institutions[0].name, 'Pacific Institute of Tech');
  assert.equal(scoped.courses.length, 1);
  assert.equal(scoped.courses[0].title, 'Streaming Lakehouse Pipelines');
  assert.ok(scoped.totalUsers < 48920);
});

test('createGeneratedReportRecord and buildPlatformAnalyticsAggregateCsv omit PII and format reports cleanly', () => {
  const snap = resolveFilteredAnalyticsSnapshot({
    dateRange: '30d',
    institutionFilter: 'all',
    categoryFilter: 'all',
    roleFilter: 'all',
    searchQuery: '',
    instSortBy: 'users',
  });

  const record = createGeneratedReportRecord('Institutional Performance Report', 'CSV', 'Marcus Vance');
  assert.equal(record.filename, 'Institutional_Performance_Report_Dec_2026.csv');
  assert.equal(record.generatedBy, 'Marcus Vance');

  const csv = buildPlatformAnalyticsAggregateCsv('Institutional Performance Report', snap);
  assert.ok(csv.includes('Aggregate metrics only (no PII)'));
  assert.ok(csv.includes('Northbridge Academy'));
  assert.ok(!csv.includes('@'));
});
