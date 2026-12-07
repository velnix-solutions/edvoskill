import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ACADEMIC_RECORD,
  INITIAL_ACCOUNT_PREFERENCES,
  INITIAL_ACTIVE_SESSIONS,
  INITIAL_CONNECTED_PROVIDERS,
  INITIAL_LEARNING_PREFERENCES,
  INITIAL_PRIVACY_SETTINGS,
  INITIAL_STUDENT_PROFILE,
  buildPersonalDataExportJson,
  getDefaultNotificationPreferences,
  revokeActiveSession,
  toggleConnectedProvider,
  validatePasswordUpdate,
  validatePersonalProfileForm,
} from './settingsData.ts';

test('validatePersonalProfileForm rejects invalid name or email and accepts valid input', () => {
  assert.equal(
    validatePersonalProfileForm({ ...INITIAL_STUDENT_PROFILE, fullName: '  ' }).valid,
    false
  );
  assert.equal(
    validatePersonalProfileForm({ ...INITIAL_STUDENT_PROFILE, email: 'invalid-email' }).valid,
    false
  );
  assert.equal(validatePersonalProfileForm(INITIAL_STUDENT_PROFILE).valid, true);
});

test('validatePasswordUpdate enforces current password, length, and confirmation', () => {
  assert.equal(
    validatePasswordUpdate({
      currentPassword: '',
      newPassword: 'Password123',
      confirmPassword: 'Password123',
    }).valid,
    false
  );
  assert.equal(
    validatePasswordUpdate({
      currentPassword: 'old-password',
      newPassword: 'short',
      confirmPassword: 'short',
    }).valid,
    false
  );
  assert.equal(
    validatePasswordUpdate({
      currentPassword: 'old-password',
      newPassword: 'StrongPassword99',
      confirmPassword: 'DifferentPassword99',
    }).valid,
    false
  );
  assert.equal(
    validatePasswordUpdate({
      currentPassword: 'old-password',
      newPassword: 'StrongPassword99',
      confirmPassword: 'StrongPassword99',
    }).valid,
    true
  );
});

test('revokeActiveSession preserves current session and removes target or non-current sessions', () => {
  const afterSingleRevoke = revokeActiveSession(INITIAL_ACTIVE_SESSIONS, 'sess-iphone');
  assert.equal(afterSingleRevoke.length, 1);
  assert.equal(afterSingleRevoke[0].isCurrent, true);

  const afterSignOutOthers = revokeActiveSession(INITIAL_ACTIVE_SESSIONS);
  assert.equal(afterSignOutOthers.length, 1);
  assert.equal(afterSignOutOthers[0].id, 'sess-macbook');
});

test('toggleConnectedProvider and buildPersonalDataExportJson behave reliably', () => {
  const updatedProviders = toggleConnectedProvider(INITIAL_CONNECTED_PROVIDERS, 'google');
  const google = updatedProviders.find((p) => p.id === 'google');
  assert.equal(google?.connected, true);

  // Institution SSO remains protected
  const afterAttemptSso = toggleConnectedProvider(updatedProviders, 'institution-sso');
  const sso = afterAttemptSso.find((p) => p.id === 'institution-sso');
  assert.equal(sso?.connected, true);

  const exportJson = buildPersonalDataExportJson({
    profile: INITIAL_STUDENT_PROFILE,
    academic: ACADEMIC_RECORD,
    account: INITIAL_ACCOUNT_PREFERENCES,
    learning: INITIAL_LEARNING_PREFERENCES,
    notifications: getDefaultNotificationPreferences(),
    privacy: INITIAL_PRIVACY_SETTINGS,
  });
  const parsed = JSON.parse(exportJson);
  assert.equal(parsed.academic.studentId, 'STU-2026-0418');
  assert.equal(parsed.profile.fullName, 'Alex Johnson');
});
