import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_ANALYTICS_ATTENTION,
  INITIAL_ANALYTICS_COURSES,
  INITIAL_ANALYTICS_INSIGHTS,
  buildAnalyticsReportCsv,
  computeAnalyticsSummary,
  filterAnalyticsAttentionStudents,
  filterAnalyticsCourses,
  filterAnalyticsInsights,
  resolveAnalyticsEngagementSeries,
} from './instructorAnalyticsData.ts';

test('filterAnalyticsCourses filters by course dropdown and search query', () => {
  const all = filterAnalyticsCourses(INITIAL_ANALYTICS_COURSES, 'all', '');
  assert.equal(all.length, 3);

  const single = filterAnalyticsCourses(INITIAL_ANALYTICS_COURSES, 'Distributed Databases', '');
  assert.equal(single.length, 1);
  assert.equal(single[0].id, 'an-distributed-db');

  const searched = filterAnalyticsCourses(INITIAL_ANALYTICS_COURSES, 'all', 'typescript');
  assert.equal(searched.length, 1);
  assert.equal(searched[0].title, 'Full-Stack TypeScript');
});

test('computeAnalyticsSummary aggregates KPIs and distribution across courses and ranges', () => {
  const summary30d = computeAnalyticsSummary(INITIAL_ANALYTICS_COURSES, '30d');
  assert.equal(summary30d.totalStudents, 129);
  assert.equal(summary30d.activeStudents, 104);
  assert.equal(summary30d.activeRatePercent, 80.6);
  assert.equal(summary30d.completedAttempts, 248);
  assert.equal(summary30d.evaluatedSubmissions, 38);

  const singleCourse = computeAnalyticsSummary([INITIAL_ANALYTICS_COURSES[0]], '30d');
  assert.equal(singleCourse.totalStudents, 56);
  assert.equal(singleCourse.activeStudents, 47);

  const empty = computeAnalyticsSummary([], '30d');
  assert.equal(empty.totalStudents, 0);
  assert.equal(empty.avgCompletionPercent, 0);
});

test('resolveAnalyticsEngagementSeries returns 7 points for Daily, Weekly, and Monthly intervals', () => {
  const daily = resolveAnalyticsEngagementSeries('Daily', INITIAL_ANALYTICS_COURSES);
  const weekly = resolveAnalyticsEngagementSeries('Weekly', INITIAL_ANALYTICS_COURSES);
  const monthly = resolveAnalyticsEngagementSeries('Monthly', INITIAL_ANALYTICS_COURSES);

  assert.equal(daily.length, 7);
  assert.equal(daily[0].label, 'Mon');
  assert.equal(weekly.length, 7);
  assert.equal(weekly[6].activeLearners, 104);
  assert.equal(monthly.length, 7);
  assert.equal(monthly[6].label, 'Dec');
});

test('filterAnalyticsAttentionStudents and filterAnalyticsInsights respect course and search query', () => {
  const att = filterAnalyticsAttentionStudents(
    INITIAL_ANALYTICS_ATTENTION,
    'Distributed Databases',
    'amina'
  );
  assert.equal(att.length, 1);
  assert.equal(att[0].studentName, 'Amina Hassan');

  const ins = filterAnalyticsInsights(INITIAL_ANALYTICS_INSIGHTS, 'AI Agents & LLM Systems', '');
  assert.equal(ins.length, 1);
  assert.equal(ins[0].lessonTitle, 'Tool-Use Schema Validation Lab');
});

test('buildAnalyticsReportCsv generates valid CSV summary and course rows', () => {
  const summary = computeAnalyticsSummary(INITIAL_ANALYTICS_COURSES, '30d');
  const csv = buildAnalyticsReportCsv(INITIAL_ANALYTICS_COURSES, summary, '30d');
  assert.ok(csv.includes('EdvoSkill Instructor Analytics Report'));
  assert.ok(csv.includes('Total Students,129'));
  assert.ok(csv.includes('Full-Stack TypeScript,Web Engineering,56,47,79,86.4,High,Published'));
});
