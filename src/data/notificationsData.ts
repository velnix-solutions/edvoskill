import {
  NotificationFilterCategory,
  NotificationGroupLabel,
  NotificationPreferenceState,
  NotificationSortOption,
  StudentNotification,
} from '../types/edvoskill';

export const NOTIFICATION_FILTER_TABS: { id: NotificationFilterCategory; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'unread', label: 'Unread' },
  { id: 'courses', label: 'Courses' },
  { id: 'assignments', label: 'Assignments' },
  { id: 'assessments', label: 'Assessments' },
  { id: 'live', label: 'Live Classes' },
  { id: 'announcements', label: 'Announcements' },
  { id: 'certificates', label: 'Certificates' },
  { id: 'system', label: 'System Updates' },
];

export const INITIAL_NOTIFICATIONS: StudentNotification[] = [
  {
    id: 'n1',
    category: 'assignments',
    group: 'Today',
    icon: 'assignment',
    accentTone: 'warning',
    title: 'Assignment Deadline Approaching',
    message:
      'Your assignment for Full-Stack TypeScript Architecture is approaching its due date.',
    timeLabel: 'Today, 10:15 AM',
    order: 1,
    unread: true,
    priority: 'Important',
    actionLabel: 'View Assignment',
    targetRoute: '/assignments',
    targetId: 'asg-204-srs',
  },
  {
    id: 'n2',
    category: 'live',
    group: 'Today',
    icon: 'videocam',
    accentTone: 'secondary',
    title: 'Upcoming Live Class',
    message: 'A scheduled live learning session for React Architecture is approaching.',
    timeLabel: 'Today, 9:00 AM',
    order: 2,
    unread: true,
    priority: 'Important',
    actionLabel: 'Join Classroom',
    targetRoute: '/live-classroom',
    targetId: 'db-normalization-workshop',
  },
  {
    id: 'n3',
    category: 'assessments',
    group: 'Today',
    icon: 'fact_check',
    accentTone: 'highlight',
    title: 'Assessment Result Available',
    message: 'Your instructor has released your assessment result for Module 3 Quiz.',
    timeLabel: 'Today, 8:20 AM',
    order: 3,
    unread: true,
    actionLabel: 'View Result',
    targetRoute: '/assessment',
    targetId: 'database-fundamentals-quiz-01',
  },
  {
    id: 'n4',
    category: 'announcements',
    group: 'Yesterday',
    icon: 'campaign',
    accentTone: 'highlight',
    title: 'New Course Announcement',
    message: 'Your instructor has shared an update for your enrolled course.',
    timeLabel: 'Yesterday, 4:45 PM',
    order: 4,
    unread: false,
    actionLabel: 'View Course',
    targetRoute: '/learn',
    targetId: 'full-stack-web',
  },
  {
    id: 'n5',
    category: 'certificates',
    group: 'Earlier This Week',
    icon: 'workspace_premium',
    accentTone: 'secondary',
    title: 'Certificate Available',
    message:
      'A course completion certificate for Python Programming Fundamentals is now available.',
    timeLabel: 'Dec 3, 2026',
    order: 5,
    unread: false,
    actionLabel: 'View Certificate',
    targetRoute: '/certificates',
  },
  {
    id: 'n6',
    category: 'courses',
    group: 'Older',
    icon: 'menu_book',
    accentTone: 'secondary',
    title: 'New Learning Material',
    message: 'New learning content has been added to Machine Learning Fundamentals.',
    timeLabel: 'Nov 28, 2026',
    order: 6,
    unread: false,
    actionLabel: 'Continue Learning',
    targetRoute: '/learn',
    targetId: 'intro-machine-learning',
  },
];

export const INITIAL_NOTIFICATION_PREFERENCES: NotificationPreferenceState = {
  inApp: true,
  email: true,
  push: false,
  courseAnnouncements: true,
  assignmentReminders: true,
  assessmentUpdates: true,
  liveClassReminders: true,
  certificates: true,
  platformAnnouncements: false,
};

export function computeNotificationSummary(notifications: StudentNotification[]) {
  const unreadCount = notifications.filter((n) => n.unread).length;
  const courseUpdatesCount = notifications.filter(
    (n) => n.category === 'courses' || n.category === 'announcements'
  ).length;
  const importantRemindersCount = notifications.filter((n) => n.priority === 'Important').length;

  return {
    totalCount: notifications.length,
    unreadCount,
    courseUpdatesCount,
    importantRemindersCount,
  };
}

export function filterAndSortNotifications(
  notifications: StudentNotification[],
  options: {
    category: NotificationFilterCategory;
    query: string;
    sortBy: NotificationSortOption;
  }
): StudentNotification[] {
  const q = options.query.trim().toLowerCase();

  const filtered = notifications.filter((item) => {
    const matchesCategory =
      options.category === 'all' ||
      (options.category === 'unread' ? item.unread : item.category === options.category);
    const matchesQuery =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.message.toLowerCase().includes(q) ||
      item.actionLabel.toLowerCase().includes(q);
    return matchesCategory && matchesQuery;
  });

  return [...filtered].sort((a, b) =>
    options.sortBy === 'newest' ? a.order - b.order : b.order - a.order
  );
}

export function groupNotificationsByTime(
  notifications: StudentNotification[],
  sortBy: NotificationSortOption
): { group: NotificationGroupLabel; items: StudentNotification[] }[] {
  const order: NotificationGroupLabel[] =
    sortBy === 'newest'
      ? ['Today', 'Yesterday', 'Earlier This Week', 'Older']
      : ['Older', 'Earlier This Week', 'Yesterday', 'Today'];

  return order
    .map((group) => ({
      group,
      items: notifications.filter((n) => n.group === group),
    }))
    .filter((bucket) => bucket.items.length > 0);
}
