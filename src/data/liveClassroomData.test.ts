import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_LIVE_CLASSROOM_SESSION,
  computePeopleTabLabel,
  formatElapsedTimer,
  resolveLiveClassroomSession,
  shouldShowControlBar,
} from './liveClassroomData';

test('resolveLiveClassroomSession returns default database normalization workshop and resolves known alias', () => {
  const defaultSession = resolveLiveClassroomSession();
  assert.equal(defaultSession.id, 'db-normalization-workshop');
  assert.equal(defaultSession.slides.length, 4);
  assert.equal(defaultSession.participants.length, 5);

  const pandasSession = resolveLiveClassroomSession('pandas-workshop');
  assert.equal(pandasSession.id, 'pandas-workshop');
  assert.equal(pandasSession.instructorName, 'Michael Carter');

  const unknownFallback = resolveLiveClassroomSession('unknown-session');
  assert.equal(unknownFallback.id, defaultSession.id);
});

test('formatElapsedTimer formats MM:SS cleanly', () => {
  assert.equal(formatElapsedTimer(24 * 60 + 15), '24:15');
  assert.equal(formatElapsedTimer(65), '01:05');
  assert.equal(formatElapsedTimer(-10), '00:00');
});

test('shouldShowControlBar shows control bar only in active and poor-connection states', () => {
  assert.equal(shouldShowControlBar('active'), true);
  assert.equal(shouldShowControlBar('poor-connection'), true);
  assert.equal(shouldShowControlBar('lobby'), false);
  assert.equal(shouldShowControlBar('waiting'), false);
  assert.equal(shouldShowControlBar('post-class'), false);
  assert.equal(shouldShowControlBar('access-denied'), false);
});

test('computePeopleTabLabel counts participants accurately', () => {
  assert.equal(computePeopleTabLabel(DEFAULT_LIVE_CLASSROOM_SESSION.participants), 'People (5)');
});
