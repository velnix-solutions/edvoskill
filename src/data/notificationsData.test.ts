import assert from 'node:assert/strict';
import test from 'node:test';
import {
  INITIAL_NOTIFICATIONS,
  computeNotificationSummary,
  filterAndSortNotifications,
  groupNotificationsByTime,
} from './notificationsData.ts';

test('computeNotificationSummary computes total, unread, course updates, and important reminders', () => {
  const summary = computeNotificationSummary(INITIAL_NOTIFICATIONS);
  assert.equal(summary.totalCount, 6);
  assert.equal(summary.unreadCount, 3);
  assert.equal(summary.courseUpdatesCount, 2);
  assert.equal(summary.importantRemindersCount, 2);
});

test('filterAndSortNotifications filters by unread tab, specific category, and search query', () => {
  const unreadOnly = filterAndSortNotifications(INITIAL_NOTIFICATIONS, {
    category: 'unread',
    query: '',
    sortBy: 'newest',
  });
  assert.equal(unreadOnly.length, 3);
  assert.ok(unreadOnly.every((n) => n.unread));

  const certSearch = filterAndSortNotifications(INITIAL_NOTIFICATIONS, {
    category: 'certificates',
    query: 'python',
    sortBy: 'newest',
  });
  assert.equal(certSearch.length, 1);
  assert.equal(certSearch[0].id, 'n5');
});

test('filterAndSortNotifications reverses chronological order when sorted oldest first', () => {
  const oldest = filterAndSortNotifications(INITIAL_NOTIFICATIONS, {
    category: 'all',
    query: '',
    sortBy: 'oldest',
  });
  assert.equal(oldest[0].id, 'n6');
  assert.equal(oldest[oldest.length - 1].id, 'n1');
});

test('groupNotificationsByTime groups notifications in display order and omits empty buckets', () => {
  const filtered = filterAndSortNotifications(INITIAL_NOTIFICATIONS, {
    category: 'unread',
    query: '',
    sortBy: 'newest',
  });
  const grouped = groupNotificationsByTime(filtered, 'newest');
  assert.equal(grouped.length, 1);
  assert.equal(grouped[0].group, 'Today');
  assert.equal(grouped[0].items.length, 3);
});
