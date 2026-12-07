import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACTIVITY_SERIES_BY_GRANULARITY,
  buildActivitySvgGeometry,
  computeAverageAssessmentScore,
  computeOverallLessonTotals,
  DATE_RANGE_METRICS,
  PROGRESS_ASSESSMENTS,
  PROGRESS_COURSES,
} from './learningProgressData';

test('computeOverallLessonTotals computes 46 of 70+ lessons cleanly', () => {
  const summary = computeOverallLessonTotals(PROGRESS_COURSES);
  assert.equal(summary.completedLessons, 46);
  assert.equal(summary.totalLessons, 70);
  assert.equal(summary.percent, 66);

  assert.deepEqual(computeOverallLessonTotals([]), {
    completedLessons: 0,
    totalLessons: 0,
    percent: 0,
  });
});

test('computeAverageAssessmentScore averages graded assessments and excludes pending', () => {
  const avg = computeAverageAssessmentScore(PROGRESS_ASSESSMENTS);
  assert.equal(avg.gradedCount, 2);
  assert.equal(avg.averagePercent, 88.5);
});

test('buildActivitySvgGeometry produces valid bounded SVG line and closed area paths', () => {
  const daily = ACTIVITY_SERIES_BY_GRANULARITY.daily;
  const geom = buildActivitySvgGeometry(daily.points, daily.yMax);
  assert.equal(geom.coords.length, 7);
  assert.equal(geom.coords[0].label, 'Mon');
  assert.ok(geom.linePath.startsWith('M60,'));
  assert.ok(geom.areaPath.endsWith('L690,180 L60,180 Z'));
  assert.ok(geom.coords.every((c) => c.y >= 30 && c.y <= 180));
});

test('DATE_RANGE_METRICS exposes consistent range totals', () => {
  assert.equal(DATE_RANGE_METRICS['7d'].hoursText, '7.0 hrs');
  assert.equal(DATE_RANGE_METRICS['30d'].hoursText, '28.5 hrs');
  assert.equal(DATE_RANGE_METRICS['90d'].hoursText, '74.2 hrs');
  assert.equal(DATE_RANGE_METRICS.all.hoursText, '112.0 hrs');
});
