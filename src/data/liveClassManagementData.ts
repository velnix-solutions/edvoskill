import {
  ManagedLiveAttendanceRow,
  ManagedLiveSessionRecord,
  ManagedLiveSessionStatus,
  ScheduleLiveSessionInput,
} from '../types/edvoskill';

export const LIVE_MANAGEMENT_COURSES = [
  'Full-Stack TypeScript',
  'Distributed Databases',
  'AI Agents & LLM Systems',
] as const;

const DEFAULT_ATTENDANCE_RAFT: ManagedLiveAttendanceRow[] = [
  {
    id: 'att-1',
    studentName: 'Maya Lin',
    studentId: 'STU-4821',
    joinedAt: '14:01',
    leftAt: '15:02',
    durationLabel: '61 min',
    status: 'Attended',
  },
  {
    id: 'att-2',
    studentName: 'Liam Patel',
    studentId: 'STU-4839',
    joinedAt: '14:03',
    leftAt: '15:00',
    durationLabel: '57 min',
    status: 'Attended',
  },
  {
    id: 'att-3',
    studentName: 'Devon Brooks',
    studentId: 'STU-4845',
    joinedAt: '14:00',
    leftAt: '14:58',
    durationLabel: '58 min',
    status: 'Attended',
  },
  {
    id: 'att-4',
    studentName: 'Amina Hassan',
    studentId: 'STU-4867',
    joinedAt: '—',
    leftAt: '—',
    durationLabel: '0 min',
    status: 'Not Joined',
  },
];

export const INITIAL_MANAGED_LIVE_SESSIONS: ManagedLiveSessionRecord[] = [
  {
    id: 'LC-01',
    classroomSessionId: 'db-normalization-workshop',
    title: 'TypeScript Generics Workshop',
    course: 'Full-Stack TypeScript',
    moduleLabel: 'Module 3: Type-Safe Abstractions',
    tone: 'primary',
    dateIso: '2026-12-06',
    dateLabel: 'Dec 06, 2026',
    timeWindowLabel: '10:00–11:15 PST',
    timezone: 'PST (UTC-08:00)',
    durationMinutes: 75,
    participants: 46,
    eligibleCount: 56,
    status: 'Live Now',
    recordingAvailable: false,
    enrolledOnly: true,
    waitingRoom: true,
    allowChatQa: true,
    recordWithConsent: true,
    attendance: DEFAULT_ATTENDANCE_RAFT.map((a) => ({ ...a })),
  },
  {
    id: 'LC-02',
    classroomSessionId: 'agentic-tool-calling-lab',
    title: 'Multi-Agent Memory Patterns',
    course: 'AI Agents & LLM Systems',
    moduleLabel: 'Module 4: Episodic & Vector Memory',
    tone: 'primary',
    dateIso: '2026-12-08',
    dateLabel: 'Dec 08, 2026',
    timeWindowLabel: '14:00–15:00 PST',
    timezone: 'PST (UTC-08:00)',
    durationMinutes: 60,
    participants: 31,
    eligibleCount: 31,
    status: 'Upcoming',
    recordingAvailable: false,
    enrolledOnly: true,
    waitingRoom: true,
    allowChatQa: true,
    recordWithConsent: true,
    attendance: DEFAULT_ATTENDANCE_RAFT.map((a) => ({ ...a })),
  },
  {
    id: 'LC-03',
    classroomSessionId: 'db-normalization-workshop',
    title: 'Database Sharding Lab',
    course: 'Distributed Databases',
    moduleLabel: 'Module 5: Partitioning & Rebalancing',
    tone: 'secondary',
    dateIso: '2026-12-10',
    dateLabel: 'Dec 10, 2026',
    timeWindowLabel: '11:00–12:15 PST',
    timezone: 'PST (UTC-08:00)',
    durationMinutes: 75,
    participants: 40,
    eligibleCount: 42,
    status: 'Upcoming',
    recordingAvailable: false,
    enrolledOnly: true,
    waitingRoom: false,
    allowChatQa: true,
    recordWithConsent: true,
    attendance: DEFAULT_ATTENDANCE_RAFT.map((a) => ({ ...a })),
  },
  {
    id: 'LC-04',
    classroomSessionId: 'db-normalization-workshop',
    title: 'GraphQL Federation Review (Cancelled)',
    course: 'Full-Stack TypeScript',
    moduleLabel: 'Module 4: Federated Schemas',
    tone: 'primary',
    dateIso: '2026-12-04',
    dateLabel: 'Dec 04, 2026',
    timeWindowLabel: '16:00–17:00 PST',
    timezone: 'PST (UTC-08:00)',
    durationMinutes: 60,
    participants: 0,
    eligibleCount: 56,
    status: 'Cancelled',
    recordingAvailable: false,
    enrolledOnly: true,
    waitingRoom: true,
    allowChatQa: true,
    recordWithConsent: false,
    attendance: [],
  },
  {
    id: 'LC-00',
    classroomSessionId: 'db-normalization-workshop',
    title: 'Raft Consensus Q&A Clinic',
    course: 'Distributed Databases',
    moduleLabel: 'Module 4: Raft Consensus',
    tone: 'secondary',
    dateIso: '2026-12-02',
    dateLabel: 'Dec 02, 2026',
    timeWindowLabel: '14:00–15:02 PST',
    timezone: 'PST (UTC-08:00)',
    durationMinutes: 62,
    participants: 36,
    eligibleCount: 42,
    status: 'Completed',
    recordingAvailable: true,
    enrolledOnly: true,
    waitingRoom: true,
    allowChatQa: true,
    recordWithConsent: true,
    attendance: DEFAULT_ATTENDANCE_RAFT.map((a) => ({ ...a })),
  },
];

export function cloneManagedLiveSessions(
  source: ManagedLiveSessionRecord[] = INITIAL_MANAGED_LIVE_SESSIONS
): ManagedLiveSessionRecord[] {
  return source.map((s) => ({
    ...s,
    attendance: s.attendance.map((a) => ({ ...a })),
  }));
}

export function formatIsoDateLabel(dateIso: string): string {
  const parts = dateIso.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateIso;
  }
  const [year, month, day] = parts;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return dt.toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function computeLiveSessionDurationMinutes(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if (
    !Number.isFinite(sh) ||
    !Number.isFinite(sm) ||
    !Number.isFinite(eh) ||
    !Number.isFinite(em)
  ) {
    return 60;
  }
  return Math.max(0, eh * 60 + em - (sh * 60 + sm));
}

export function validateScheduleLiveInput(input: ScheduleLiveSessionInput): {
  valid: boolean;
  error: string | null;
} {
  if (input.title.trim().length < 3) {
    return {
      valid: false,
      error: 'Start time must precede end time and Session Title is required.',
    };
  }
  if (!input.dateIso || !input.startTime || !input.endTime || input.startTime >= input.endTime) {
    return {
      valid: false,
      error: 'Start time must precede end time and Session Title is required.',
    };
  }
  return { valid: true, error: null };
}

export function createManagedLiveSession(
  input: ScheduleLiveSessionInput,
  existingCount: number
): ManagedLiveSessionRecord {
  const tzShort = input.timezone.split(' ')[0] || 'PST';
  const durationMinutes = computeLiveSessionDurationMinutes(input.startTime, input.endTime) || 60;
  return {
    id: `LC-${String(existingCount + 1).padStart(2, '0')}`,
    classroomSessionId: 'db-normalization-workshop',
    title: input.title.trim(),
    course: input.course,
    moduleLabel: input.moduleLabel.trim() || 'Module 1',
    tone: input.course === 'Distributed Databases' ? 'secondary' : 'primary',
    dateIso: input.dateIso,
    dateLabel: formatIsoDateLabel(input.dateIso),
    timeWindowLabel: `${input.startTime}–${input.endTime} ${tzShort}`,
    timezone: input.timezone,
    durationMinutes,
    participants: 0,
    eligibleCount: input.course === 'Distributed Databases' ? 42 : input.course === 'AI Agents & LLM Systems' ? 31 : 56,
    status: 'Upcoming',
    recordingAvailable: false,
    enrolledOnly: input.enrolledOnly,
    waitingRoom: input.waitingRoom,
    allowChatQa: input.allowChatQa,
    recordWithConsent: input.recordWithConsent,
    attendance: DEFAULT_ATTENDANCE_RAFT.map((a) => ({ ...a })),
  };
}

export function filterManagedLiveSessions(
  sessions: ManagedLiveSessionRecord[],
  options: {
    tab: 'all' | ManagedLiveSessionStatus;
    course: string;
    query: string;
  }
): ManagedLiveSessionRecord[] {
  const q = options.query.trim().toLowerCase();
  return sessions.filter((s) => {
    if (options.tab !== 'all' && s.status !== options.tab) return false;
    if (options.course !== 'all' && s.course !== options.course) return false;
    if (q && !s.title.toLowerCase().includes(q) && !s.course.toLowerCase().includes(q)) {
      return false;
    }
    return true;
  });
}

export interface LiveClassOverviewMetrics {
  totalSessions: number;
  upcomingSessions: number;
  liveNowCount: number;
  completedSessions: number;
  totalAttendance: number;
}

export function computeLiveClassOverviewMetrics(
  sessions: ManagedLiveSessionRecord[]
): LiveClassOverviewMetrics {
  const baselineTotalOffset = 9;
  const baselineCompletedOffset = 7;
  const baselineAttendanceOffset = 159;

  const liveNowCount = sessions.filter((s) => s.status === 'Live Now').length;
  const upcomingCount = sessions.filter((s) => s.status === 'Upcoming' || s.status === 'Live Now').length;
  const completedCount = sessions.filter((s) => s.status === 'Completed').length;
  const joinedSum = sessions.reduce((sum, s) => sum + s.participants, 0);

  return {
    totalSessions: sessions.length + baselineTotalOffset,
    upcomingSessions: upcomingCount + 2,
    liveNowCount,
    completedSessions: completedCount + baselineCompletedOffset,
    totalAttendance: joinedSum + baselineAttendanceOffset,
  };
}

export function buildAttendanceCsv(session: ManagedLiveSessionRecord): string {
  const escape = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = session.attendance.map((row) =>
    [
      escape(row.studentName),
      escape(row.studentId),
      escape(row.joinedAt),
      escape(row.leftAt),
      escape(row.durationLabel),
      escape(row.status),
    ].join(',')
  );

  return [
    `EdvoSkill Attendance Export,${escape(session.title)}`,
    `Course,${escape(session.course)}`,
    `Date,${escape(session.dateLabel)} (${escape(session.timeWindowLabel)})`,
    '',
    'Student,Student ID,Joined At,Left At,Duration,Status',
    ...rows,
  ].join('\n');
}
