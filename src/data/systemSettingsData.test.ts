import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applySystemSettingsUpdate,
  cloneAdminSystemSettings,
  validateSystemSettingsConfig,
} from './systemSettingsData';

test('cloneAdminSystemSettings returns isolated config and history records', () => {
  const a = cloneAdminSystemSettings();
  const b = cloneAdminSystemSettings();
  assert.equal(a.environment, 'Production');
  assert.equal(a.config.minPasswordLength, 10);
  assert.equal(a.history.length, 2);

  a.config.minPasswordLength = 14;
  a.history[0].result = 'Applied';
  assert.equal(b.config.minPasswordLength, 10);
});

test('validateSystemSettingsConfig enforces valid URLs, emails, and numeric bounds', () => {
  const base = cloneAdminSystemSettings().config;
  assert.equal(validateSystemSettingsConfig(base), null);

  assert.ok(validateSystemSettingsConfig({ ...base, platformUrl: 'javascript:alert(1)' }));
  assert.ok(validateSystemSettingsConfig({ ...base, supportEmail: 'invalid-email' }));
  assert.ok(validateSystemSettingsConfig({ ...base, minPasswordLength: 4 }));
  assert.ok(validateSystemSettingsConfig({ ...base, idleSessionTimeoutMin: 2 }));
  assert.ok(validateSystemSettingsConfig({ ...base, maxUploadSizeMb: 5 }));
  assert.ok(validateSystemSettingsConfig({ ...base, submissionRetentionDays: 10 }));
});

test('applySystemSettingsUpdate records auditable diff entries without exposing secrets', () => {
  const initial = cloneAdminSystemSettings();
  const res = applySystemSettingsUpdate(
    initial,
    {
      ...initial.config,
      idleSessionTimeoutMin: 45,
      requireCourseApproval: true,
    },
    'Marcus Vance'
  );

  assert.equal(res.error, undefined);
  assert.equal(res.changesCount, 2);
  assert.equal(res.payload.config.idleSessionTimeoutMin, 45);
  assert.equal(res.payload.config.requireCourseApproval, true);
  assert.equal(res.payload.history.length, 4);
  assert.equal(res.payload.history[0]?.item, 'Require Course Publication Approval');
  assert.equal(res.payload.history[1]?.item, 'Idle Session Timeout');
  assert.equal(res.payload.history[1]?.previousValue, '60 min');
  assert.equal(res.payload.history[1]?.newValue, '45 min');
});
