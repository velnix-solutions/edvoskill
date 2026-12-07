import {
  LiveClassroomParticipant,
  LiveClassroomSessionData,
  LiveClassroomState,
} from '../types/edvoskill';

export const DEFAULT_LIVE_CLASSROOM_SESSION: LiveClassroomSessionData = {
  id: 'db-normalization-workshop',
  courseId: 'full-stack-web',
  courseTitle: 'Introduction to Database Systems',
  category: 'Database Systems',
  tone: 'secondary',
  title: 'Database Normalization Live Workshop',
  instructorName: 'Dr. Elena Rostova',
  instructorInitials: 'ER',
  scheduledLabel: 'Scheduled: Today • 02:00 PM',
  deckFilename: 'Normalization_Workshop.slides',
  initialElapsedSeconds: 24 * 60 + 15,
  postClassDate: 'Dec 6, 2026',
  postClassDuration: '54 mins',
  slides: [
    {
      id: 'slide-1nf',
      number: 1,
      tag: 'MODULE 03 • NORMAL FORMS',
      title: 'First Normal Form (1NF): Atomic Attributes',
      subtitle: 'Eliminate repeating groups and ensure every column holds a single indivisible value.',
      ruleHeading: '1NF Transformation Rule',
      ruleSummary: 'Split multi-valued phone_numbers lists into separate normalized rows keyed by (student_id, phone_id).',
      beforeTableName: 'StudentRaw (Unnormalized)',
      beforeColumns: ['student_id (PK)', 'full_name', 'phone_numbers [list]', 'enrolled_courses [list]'],
      afterTables: [
        {
          name: 'Students',
          columns: ['student_id (PK)', 'full_name'],
          keyLabel: 'Primary Key: student_id',
        },
        {
          name: 'StudentPhones',
          columns: ['phone_id (PK)', 'student_id (FK)', 'phone_number'],
          keyLabel: 'Atomic single value per cell',
        },
      ],
    },
    {
      id: 'slide-2nf',
      number: 2,
      tag: 'MODULE 03 • PARTIAL DEPENDENCY',
      title: 'Second Normal Form (2NF): Full Key Dependency',
      subtitle: 'Remove attributes that depend on only part of a composite primary key.',
      ruleHeading: '2NF Decomposition Rule',
      ruleSummary: 'Move course_title out of Enrollment(student_id, course_id) into a dedicated Courses table.',
      beforeTableName: 'EnrollmentRaw (1NF)',
      beforeColumns: ['student_id (PK)', 'course_id (PK)', 'course_title', 'grade'],
      afterTables: [
        {
          name: 'Enrollments',
          columns: ['student_id (PK, FK)', 'course_id (PK, FK)', 'grade'],
          keyLabel: 'Depends on full composite key',
        },
        {
          name: 'Courses',
          columns: ['course_id (PK)', 'course_title'],
          keyLabel: 'Partial dependency eliminated',
        },
      ],
    },
    {
      id: 'slide-3nf',
      number: 3,
      tag: 'MODULE 03 • TRANSITIVE DEPENDENCY',
      title: 'Third Normal Form (3NF): Non-Key Independence',
      subtitle: 'Ensure non-key attributes depend strictly on the primary key — nothing else.',
      ruleHeading: '3NF Decomposition Rule',
      ruleSummary: 'Extract department_head from Courses(course_id -> dept_id -> dept_head) to eliminate update anomalies.',
      beforeTableName: 'CoursesRaw (2NF)',
      beforeColumns: ['course_id (PK)', 'course_title', 'dept_id', 'dept_head'],
      afterTables: [
        {
          name: 'Courses',
          columns: ['course_id (PK)', 'course_title', 'dept_id (FK)'],
          keyLabel: 'No transitive dependency',
        },
        {
          name: 'Departments',
          columns: ['dept_id (PK)', 'dept_head'],
          keyLabel: 'Single source of truth',
        },
      ],
    },
    {
      id: 'slide-sql',
      number: 4,
      tag: 'LIVE WORKSHOP • SQL CHECK',
      title: 'Applying Referential Integrity in PostgreSQL',
      subtitle: 'Verify foreign key constraints and cascade behavior after 3NF schema refactoring.',
      ruleHeading: 'Verification Checklist',
      ruleSummary: 'Confirm lossless join reconstruction via INNER JOIN across Students, Enrollments, and Courses.',
      beforeTableName: 'DenormalizedReport',
      beforeColumns: ['report_row_id', 'student_email', 'dept_head', 'course_credits'],
      afterTables: [
        {
          name: 'EnrolledSummary (View)',
          columns: ['student_id (FK)', 'course_id (FK)', 'credits'],
          keyLabel: 'Lossless 3NF join path',
        },
        {
          name: 'AuditConstraints',
          columns: ['constraint_name', 'on_delete_policy'],
          keyLabel: 'ON DELETE RESTRICT verified',
        },
      ],
    },
  ],
  participants: [
    {
      id: 'p-elena',
      name: 'Dr. Elena Rostova',
      initials: 'ER',
      role: 'instructor',
      micOn: true,
      camOn: true,
      avatarTone: 'secondary',
    },
    {
      id: 'p-self',
      name: 'Alex Johnson',
      initials: 'AJ',
      role: 'student',
      isSelf: true,
      micOn: false,
      camOn: false,
      handRaised: false,
      avatarTone: 'primary',
    },
    {
      id: 'p-maya',
      name: 'Maya Lin',
      initials: 'ML',
      role: 'student',
      micOn: false,
      avatarTone: 'secondary',
    },
    {
      id: 'p-daniel',
      name: 'Daniel Kim',
      initials: 'DK',
      role: 'student',
      micOn: false,
      avatarTone: 'primary',
    },
    {
      id: 'p-sofia',
      name: 'Sofia Reyes',
      initials: 'SR',
      role: 'student',
      micOn: false,
      avatarTone: 'neutral',
    },
  ],
  initialChat: [
    {
      id: 'chat-1',
      sender: 'Dr. Elena Rostova • Instructor',
      senderRole: 'instructor',
      timeLabel: '14:02',
      text: 'Welcome everyone. Today we will explore database normalization.',
    },
    {
      id: 'chat-2',
      sender: 'Maya Lin',
      senderRole: 'student',
      timeLabel: '14:05',
      text: 'Could you explain the difference between 1NF and 2NF?',
    },
  ],
  initialQa: [
    {
      id: 'qa-1',
      author: 'Daniel Kim',
      question: 'Does 3NF always eliminate all join anomalies?',
      status: 'Answered',
      answer:
        '3NF removes transitive dependencies on non-key attributes. For multi-candidate-key edge cases, BCNF tightens the determinant rule.',
    },
    {
      id: 'qa-2',
      author: 'Sofia Reyes',
      question: 'When should we intentionally denormalize read-heavy analytics views?',
      status: 'Open',
    },
  ],
  files: [
    {
      id: 'file-slides',
      name: 'Normalization_Slides.pdf',
      metaLabel: 'PDF • 2.8 MB',
      downloadContent:
        'EdvoSkill Live Workshop Notes\nDatabase Normalization (1NF, 2NF, 3NF)\nInstructor: Dr. Elena Rostova\n\n1NF: Atomic attributes\n2NF: Full composite key dependency\n3NF: Eliminate transitive non-key dependencies\n',
    },
    {
      id: 'file-sql',
      name: 'SQL_Schema_Examples.sql',
      metaLabel: 'SQL • 42 KB',
      downloadContent:
        'CREATE TABLE departments (\n  dept_id INT PRIMARY KEY,\n  dept_head VARCHAR(120) NOT NULL\n);\n\nCREATE TABLE courses (\n  course_id INT PRIMARY KEY,\n  course_title VARCHAR(160) NOT NULL,\n  dept_id INT REFERENCES departments(dept_id)\n);\n',
    },
  ],
};

const LIVE_CLASSROOM_SESSIONS: Record<string, LiveClassroomSessionData> = {
  [DEFAULT_LIVE_CLASSROOM_SESSION.id]: DEFAULT_LIVE_CLASSROOM_SESSION,
  'pandas-workshop': {
    ...DEFAULT_LIVE_CLASSROOM_SESSION,
    id: 'pandas-workshop',
    courseId: 'python-data-science',
    courseTitle: 'Python for Data Science',
    category: 'Data Science',
    title: 'Pandas Data Cleaning Workshop',
    instructorName: 'Michael Carter',
    instructorInitials: 'MC',
    scheduledLabel: 'Starting Soon • Today, 4:00 PM',
    deckFilename: 'Pandas_Cleaning_Lab.slides',
    initialChat: [
      {
        id: 'chat-p1',
        sender: 'Michael Carter • Instructor',
        senderRole: 'instructor',
        timeLabel: '16:00',
        text: 'Welcome to the Pandas Data Cleaning Workshop! Open your notebook and follow along.',
      },
    ],
  },
};

export function resolveLiveClassroomSession(sessionId?: string): LiveClassroomSessionData {
  if (sessionId && LIVE_CLASSROOM_SESSIONS[sessionId]) {
    return LIVE_CLASSROOM_SESSIONS[sessionId];
  }
  return DEFAULT_LIVE_CLASSROOM_SESSION;
}

export function formatElapsedTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function shouldShowControlBar(state: LiveClassroomState): boolean {
  return state === 'active' || state === 'poor-connection';
}

export function computePeopleTabLabel(participants: LiveClassroomParticipant[]): string {
  return `People (${participants.length})`;
}
