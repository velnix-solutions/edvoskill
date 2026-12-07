import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAttendanceCsv,
  cloneManagedLiveSessions,
  computeLiveClassOverviewMetrics,
  createManagedLiveSession,
  filterManagedLiveSessions,
  validateScheduleLiveInput,
} from './liveClassManagementData.ts';

test('filterManagedLiveSessions filters by tab, course, and search query', () => {
  const sessions = cloneManagedLiveSessions();
  const all = filterManagedLiveSessions(sessions, {
    tab: 'all',
    course: 'all',
    query: '',
  });
  assert.equal(all.length, 5);

  const liveOnly = filterManagedLiveSessions(sessions, {
    tab: 'Live Now',
    course: 'all',
    query: '',
  });
  assert.equal(liveOnly.length, 1);
  assert.equal(liveOnly[0].id, 'LC-01');

  const dbUpcoming = filterManagedLiveSessions(sessions, {
    tab: 'Upcoming',
    course: 'Distributed Databases',
    query: 'sharding',
  });
  assert.equal(dbUpcoming.length, 1);
  assert.equal(dbUpcoming[0].id, 'LC-03');
});

test('validateScheduleLiveInput enforces title and chronological start/end time', () => {
  const invalidTitle = validateScheduleLiveInput({
    title: '  ',
    course: 'Distributed Databases',
    moduleLabel: 'Module 4',
    dateIso: '2026-12-14',
    startTime: '14:00',
    endTime: '15:00',
    timezone: 'PST (UTC-08:00)',
    enrolledOnly: true,
    waitingRoom: true,
    allowChatQa: true,
    recordWithConsent: true,
  });
  assert.equal(invalidTitle.valid, false);

  const invalidWindow = validateScheduleLiveInput({
    title: 'Consensus Office Hours',
    course: 'Distributed Databases',
    moduleLabel: 'Module 4',
    dateIso: '2026-12-14',
    startTime: '16:00',
    endTime: '15:00',
    timezone: 'PST (UTC-08:00)',
    enrolledOnly: true,
    waitingRoom: true,
    allowChatQa: true,
    recordWithConsent: true,
  });
  assert.equal(invalidWindow.valid, false);

  const valid = validateScheduleLiveInput({
    title: 'Consensus Office Hours',
    course: 'Distributed Databases',
    moduleLabel: 'Module 4',
    dateIso: '2026-12-14',
    startTime: '14:00',
    endTime: '15:00',
    timezone: 'PST (UTC-08:00)',
    enrolledOnly: true,
    waitingRoom: true,
    allowChatQa: true,
    recordWithConsent: true,
  });
  assert.equal(valid.valid, true);
});

test('createManagedLiveSession builds formatted session and updates overview metrics', () => {
  const sessions = cloneManagedLiveSessions();
  const initialMetrics = computeLiveClassOverviewMetrics(sessions);
  assert.equal(initialMetrics.totalSessions, 14);
  assert.equal(initialMetrics.liveNowCount, 1);
  assert.equal(initialMetrics.upcomingSessions, 5);
  assert.equal(initialMetrics.completedSessions, 8);
  assert.equal(initialMetrics.totalAttendance, 312);

  const created = createManagedLiveSession(
    {
      title: 'Distributed Consensus Office Hours',
      course: 'Distributed Databases',
      moduleLabel: 'Module 4: Raft Consensus',
      dateIso: '2026-12-14',
      startTime: '14:00',
      endTime: '15:00',
      timezone: 'PST (UTC-08:00)',
      enrolledOnly: true,
      waitingRoom: true,
      allowChatQa: true,
      recordWithConsent: true,
    },
    sessions.length
  );
  assert.equal(created.dateLabel, 'Dec 14, 2026');
  assert.equal(created.timeWindowLabel, '14:00–15:00 PST');
  assert.equal(created.status, 'Upcoming');
  assert.equal(created.durationMinutes, 60);
});

test('buildAttendanceCsv generates attendance export rows', () => {
  const sessions = cloneManagedLiveSessions();
  const csv = buildAttendanceCsv(sessions[0]);
  assert.ok(csv.includes('EdvoSkill Attendance Export,TypeScript Generics Workshop'));
  assert.ok(csv.includes('Maya Lin,STU-4821,14:01,15:02,61 min,Attended'));
});
