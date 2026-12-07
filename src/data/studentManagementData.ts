import {
  EnrollmentActionKind,
  ManagedStudentRecord,
  ManagedStudentSort,
  ManagedStudentStatus,
  StudentManagementSummary,
} from '../types/edvoskill';

export const STUDENT_MANAGEMENT_COURSES = [
  'Full-Stack Web Engineering',
  'AI Agents & Prompt Systems',
  'TypeScript System Design',
] as const;

export const INITIAL_MANAGED_STUDENTS: ManagedStudentRecord[] = [
  {
    id: 'STU-2026-0418',
    initials: 'AJ',
    name: 'Alex Johnson',
    email: 'alex.johnson@edvoskill.example',
    course: 'Full-Stack Web Engineering',
    courseId: 'inst-full-stack-web',
    enrolledLabel: 'Oct 12, 2026',
    enrolledOrder: 20261012,
    progress: 84,
    lessonsCompleted: 35,
    totalLessons: 42,
    assessmentsPassed: 3,
    totalAssessments: 4,
    pendingAssignments: 1,
    lastActivity: '2 hrs ago',
    inactiveDays: 0,
    status: 'active',
    timeline: [
      { id: 'tl-aj-1', text: 'Submitted Module 3 Lab Assignment', timeLabel: '2 hrs ago' },
      { id: 'tl-aj-2', text: 'Completed Lesson 35: State Normalization', timeLabel: 'Yesterday' },
      { id: 'tl-aj-3', text: 'Enrolled in Full-Stack Web Engineering', timeLabel: 'Oct 12, 2026' },
    ],
  },
  {
    id: 'STU-2026-0512',
    initials: 'ML',
    name: 'Maya Lin',
    email: 'maya.lin@edvoskill.example',
    course: 'Full-Stack Web Engineering',
    courseId: 'inst-full-stack-web',
    enrolledLabel: 'Oct 18, 2026',
    enrolledOrder: 20261018,
    progress: 92,
    lessonsCompleted: 39,
    totalLessons: 42,
    assessmentsPassed: 4,
    totalAssessments: 4,
    pendingAssignments: 0,
    lastActivity: '12 mins ago',
    inactiveDays: 0,
    status: 'active',
    timeline: [
      { id: 'tl-ml-1', text: 'Scored 96% on API Security Diagnostic', timeLabel: '12 mins ago' },
      { id: 'tl-ml-2', text: 'Completed Lesson 39: Edge Caching Strategies', timeLabel: '1 day ago' },
      { id: 'tl-ml-3', text: 'Enrolled in Full-Stack Web Engineering', timeLabel: 'Oct 18, 2026' },
    ],
  },
  {
    id: 'STU-2026-0604',
    initials: 'LP',
    name: 'Liam Patel',
    email: 'liam.patel@edvoskill.example',
    course: 'AI Agents & Prompt Systems',
    courseId: 'inst-ai-agents',
    enrolledLabel: 'Nov 02, 2026',
    enrolledOrder: 20261102,
    progress: 48,
    lessonsCompleted: 14,
    totalLessons: 29,
    assessmentsPassed: 1,
    totalAssessments: 3,
    pendingAssignments: 1,
    lastActivity: '6 days ago',
    inactiveDays: 6,
    status: 'active',
    timeline: [
      { id: 'tl-lp-1', text: 'Started Tool-Calling Quiz Draft', timeLabel: '6 days ago' },
      { id: 'tl-lp-2', text: 'Completed Lesson 14: Structured JSON Output', timeLabel: '8 days ago' },
      { id: 'tl-lp-3', text: 'Enrolled in AI Agents & Prompt Systems', timeLabel: 'Nov 02, 2026' },
    ],
  },
  {
    id: 'STU-2026-0719',
    initials: 'SG',
    name: 'Sofia Garcia',
    email: 'sofia.garcia@edvoskill.example',
    course: 'AI Agents & Prompt Systems',
    courseId: 'inst-ai-agents',
    enrolledLabel: 'Dec 05, 2026',
    enrolledOrder: 20261205,
    progress: 0,
    lessonsCompleted: 0,
    totalLessons: 29,
    assessmentsPassed: 0,
    totalAssessments: 3,
    pendingAssignments: 0,
    lastActivity: 'Pending approval',
    inactiveDays: 0,
    status: 'pending',
    timeline: [
      { id: 'tl-sg-1', text: 'Requested cohort enrollment approval', timeLabel: 'Dec 05, 2026' },
    ],
  },
  {
    id: 'STU-2026-0389',
    initials: 'NK',
    name: 'Noah Kim',
    email: 'noah.kim@edvoskill.example',
    course: 'Full-Stack Web Engineering',
    courseId: 'inst-full-stack-web',
    enrolledLabel: 'Sep 05, 2026',
    enrolledOrder: 20260905,
    progress: 100,
    lessonsCompleted: 42,
    totalLessons: 42,
    assessmentsPassed: 4,
    totalAssessments: 4,
    pendingAssignments: 0,
    lastActivity: 'Nov 28, 2026',
    inactiveDays: 0,
    status: 'completed',
    timeline: [
      { id: 'tl-nk-1', text: 'Earned Full-Stack Web Engineering Certificate', timeLabel: 'Nov 28, 2026' },
      { id: 'tl-nk-2', text: 'Passed Capstone Architecture Review', timeLabel: 'Nov 27, 2026' },
      { id: 'tl-nk-3', text: 'Enrolled in Full-Stack Web Engineering', timeLabel: 'Sep 05, 2026' },
    ],
  },
];

export interface StudentFilterOptions {
  query: string;
  course: string;
  status: 'all' | ManagedStudentStatus;
  sort: ManagedStudentSort;
}

export function filterAndSortManagedStudents(
  students: ManagedStudentRecord[],
  options: StudentFilterOptions
): ManagedStudentRecord[] {
  const q = options.query.trim().toLowerCase();
  const filtered = students.filter((student) => {
    const matchesQuery =
      !q ||
      student.name.toLowerCase().includes(q) ||
      student.email.toLowerCase().includes(q) ||
      student.id.toLowerCase().includes(q);
    const matchesCourse = options.course === 'all' || student.course === options.course;
    const matchesStatus = options.status === 'all' || student.status === options.status;
    return matchesQuery && matchesCourse && matchesStatus;
  });

  const sorted = [...filtered];
  sorted.sort((a, b) => {
    if (options.sort === 'alpha') return a.name.localeCompare(b.name);
    if (options.sort === 'high') return b.progress - a.progress || b.enrolledOrder - a.enrolledOrder;
    if (options.sort === 'low') return a.progress - b.progress || b.enrolledOrder - a.enrolledOrder;
    return b.enrolledOrder - a.enrolledOrder;
  });

  return sorted;
}

export function computeStudentDirectoryMetrics(
  students: ManagedStudentRecord[]
): StudentManagementSummary {
  const baseCount = INITIAL_MANAGED_STUDENTS.length;
  const totalDelta = students.length - baseCount;
  const activeCount = students.filter((s) => s.status === 'active').length;
  const baseActiveCount = INITIAL_MANAGED_STUDENTS.filter((s) => s.status === 'active').length;
  const pendingCount = students.filter((s) => s.status === 'pending').length;
  const basePendingCount = INITIAL_MANAGED_STUDENTS.filter((s) => s.status === 'pending').length;
  const attentionCount = students.filter(
    (s) => s.status === 'active' && s.inactiveDays >= 5
  ).length;
  const baseAttentionCount = INITIAL_MANAGED_STUDENTS.filter(
    (s) => s.status === 'active' && s.inactiveDays >= 5
  ).length;

  return {
    totalStudents: Math.max(0, 116 + totalDelta),
    activeStudents: Math.max(0, 94 + (activeCount - baseActiveCount)),
    requiringAttention: Math.max(0, 6 + (attentionCount - baseAttentionCount)),
    pendingEnrollments: Math.max(0, 2 + (pendingCount - basePendingCount)),
  };
}

export function applyEnrollmentAction(
  students: ManagedStudentRecord[],
  studentId: string,
  action: EnrollmentActionKind
): ManagedStudentRecord[] {
  if (action === 'remove') {
    return students.filter((student) => student.id !== studentId);
  }

  return students.map((student) => {
    if (student.id !== studentId) return student;
    if (action === 'approve') {
      return {
        ...student,
        status: 'active',
        lastActivity: 'Approved just now',
        timeline: [
          {
            id: `tl-${Date.now()}`,
            text: `Enrollment approved in ${student.course}`,
            timeLabel: 'Just now',
          },
          ...student.timeline,
        ],
      };
    }
    if (action === 'suspend') {
      return {
        ...student,
        status: 'suspended',
        lastActivity: 'Suspended by instructor',
        timeline: [
          {
            id: `tl-${Date.now()}`,
            text: `Enrollment suspended in ${student.course}`,
            timeLabel: 'Just now',
          },
          ...student.timeline,
        ],
      };
    }
    return {
      ...student,
      status: 'active',
      lastActivity: 'Reinstated just now',
      timeline: [
        {
          id: `tl-${Date.now()}`,
          text: `Enrollment reinstated in ${student.course}`,
          timeLabel: 'Just now',
        },
        ...student.timeline,
      ],
    };
  });
}

export function appendStudentMessageNote(
  students: ManagedStudentRecord[],
  studentId: string,
  message: string
): ManagedStudentRecord[] {
  const trimmed = message.trim();
  if (!trimmed) return students;
  return students.map((student) => {
    if (student.id !== studentId) return student;
    return {
      ...student,
      timeline: [
        {
          id: `tl-msg-${Date.now()}`,
          text: `Instructor sent message: "${trimmed}"`,
          timeLabel: 'Just now',
        },
        ...student.timeline,
      ],
    };
  });
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildStudentsCsv(students: ManagedStudentRecord[]): string {
  const headers = [
    'Student ID',
    'Name',
    'Email',
    'Course',
    'Enrollment Date',
    'Progress (%)',
    'Last Activity',
    'Status',
  ];
  const rows = students.map((s) =>
    [
      s.id,
      s.name,
      s.email,
      s.course,
      s.enrolledLabel,
      s.progress,
      s.lastActivity,
      s.status,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [headers.join(','), ...rows].join('\n');
}
