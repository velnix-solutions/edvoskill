import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatRoleLabel,
  getPortalBreadcrumbLabel,
  resolveDefaultTrackLabel,
} from './roleUtils';

test('formatRoleLabel maps all user roles cleanly', () => {
  assert.equal(formatRoleLabel('student'), 'Student');
  assert.equal(formatRoleLabel('professional'), 'Professional');
  assert.equal(formatRoleLabel('instructor'), 'Instructor');
  assert.equal(formatRoleLabel('institution'), 'Institution Admin');
  assert.equal(formatRoleLabel(undefined), 'Student');
});

test('getPortalBreadcrumbLabel returns appropriate portal label per role', () => {
  assert.equal(getPortalBreadcrumbLabel('professional'), 'Professional Portal');
  assert.equal(getPortalBreadcrumbLabel('instructor'), 'Instructor Portal');
  assert.equal(getPortalBreadcrumbLabel('institution'), 'Institution Portal');
  assert.equal(getPortalBreadcrumbLabel('student'), 'Student Portal');
  assert.equal(getPortalBreadcrumbLabel(undefined), 'Student Portal');
});

test('resolveDefaultTrackLabel builds contextual track strings for professional and other roles', () => {
  assert.equal(
    resolveDefaultTrackLabel('professional', {
      jobTitle: 'Senior Engineer',
      companyName: 'Northstar Systems',
    }),
    'Senior Engineer · Northstar Systems'
  );
  assert.equal(
    resolveDefaultTrackLabel('professional', { jobTitle: 'Product Lead' }),
    'Product Lead · Professional Track'
  );
  assert.equal(resolveDefaultTrackLabel('professional'), 'Career & Executive Upskilling Track');
  assert.equal(
    resolveDefaultTrackLabel('institution', { institutionName: 'Pacific Tech' }),
    'Pacific Tech · Campus Workspace'
  );
  assert.equal(resolveDefaultTrackLabel('instructor'), 'Instructor Cohort Workspace');
});
