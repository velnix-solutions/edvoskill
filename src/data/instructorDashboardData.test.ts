import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INITIAL_INSTRUCTOR_DASHBOARD,
  canAccessInstructorDashboard,
  countPendingReviews,
  filterInstructorItems,
  getPostLoginRoute,
  markSubmissionReviewed,
  resolveEngagementSeries,
} from './instructorDashboardData.ts';
import { UserSession } from '../types/edvoskill.ts';

const INSTRUCTOR_SESSION: UserSession = {
  id: 'inst-1',
  name: 'Dr. Elena Ross',
  email: 'elena.ross@edvoskill.edu',
  role: 'instructor',
  track: 'Instructor Cohort Workspace',
  streakDays: 12,
  verified: true,
};

const STUDENT_SESSION: UserSession = {
  id: 'stu-1',
  name: 'Alex Johnson',
  email: 'alex.johnson@edvoskill.edu',
  role: 'student',
  track: 'Computer Science Track',
  streakDays: 12,
  verified: true,
};

const INSTITUTION_SESSION: UserSession = {
  id: 'org-1',
  name: 'Admin User',
  email: 'admin@pacific.edu',
  role: 'institution',
  track: 'Institution Governance Track',
  streakDays: 5,
  verified: true,
};

test('canAccessInstructorDashboard allows only authenticated instructor role', () => {
  assert.equal(canAccessInstructorDashboard(null), false);
  assert.equal(canAccessInstructorDashboard(STUDENT_SESSION), false);
  assert.equal(canAccessInstructorDashboard(INSTITUTION_SESSION), false);
  assert.equal(canAccessInstructorDashboard(INSTRUCTOR_SESSION), true);
});

test('getPostLoginRoute routes instructors to /instructor-dashboard, institution admins to /admin-dashboard, and students to /dashboard', () => {
  assert.equal(getPostLoginRoute(INSTRUCTOR_SESSION), '/instructor-dashboard');
  assert.equal(getPostLoginRoute(INSTITUTION_SESSION), '/admin-dashboard');
  assert.equal(getPostLoginRoute(STUDENT_SESSION), '/dashboard');
  assert.equal(getPostLoginRoute(null), '/dashboard');
});

test('filterInstructorItems filters courses, reviews, and live sessions case-insensitively', () => {
  const aiFiltered = filterInstructorItems(INITIAL_INSTRUCTOR_DASHBOARD, 'agent');
  assert.equal(aiFiltered.courses.length, 1);
  assert.equal(aiFiltered.courses[0].id, 'inst-ai-agents');
  assert.equal(aiFiltered.reviews.length, 1);
  assert.equal(aiFiltered.reviews[0].studentName, 'Liam Patel');
  assert.equal(aiFiltered.liveClasses.length, 1);
});

test('resolveEngagementSeries and markSubmissionReviewed update analytics and pending queue cleanly', () => {
  assert.equal(resolveEngagementSeries('7d').bars.length, 7);
  assert.equal(resolveEngagementSeries('30d').bars[3].completions, 392);
  assert.equal(resolveEngagementSeries('90d').bars[2].completions, 1120);

  assert.equal(countPendingReviews(INITIAL_INSTRUCTOR_DASHBOARD.reviews), 3);
  const updated = markSubmissionReviewed(INITIAL_INSTRUCTOR_DASHBOARD.reviews, 'rev-maya-lin');
  assert.equal(countPendingReviews(updated), 2);
});
