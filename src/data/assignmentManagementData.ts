import {
  AssignmentRubricCriterion,
  AssignmentSubmissionRecord,
  ManagedAssignmentRecord,
  ManagedAssignmentSort,
  ManagedAssignmentStatus,
} from '../types/edvoskill';

export const ASSIGNMENT_MANAGEMENT_COURSES = [
  'Full-Stack TypeScript',
  'AI Agents & LLM Systems',
  'Distributed Databases',
] as const;

export const ASSIGNMENT_MODULES_BY_COURSE: Record<string, string[]> = {
  'AI Agents & LLM Systems': [
    'Module 2: Retrieval Pipelines',
    'Module 4: Orchestration & Tool Use',
    'Module 5: Agent Memory',
  ],
  'Full-Stack TypeScript': [
    'Module 1: Tooling',
    'Module 3: API Contracts',
    'Module 4: Type-Safe Persistence',
  ],
  'Distributed Databases': [
    'Module 2: Storage Engines',
    'Module 4: Raft Consensus',
    'Module 5: Consensus & Sharding',
  ],
};

export const DEFAULT_RUBRIC_CRITERIA: AssignmentRubricCriterion[] = [
  {
    id: 'rub-arch',
    title: 'Router Architecture & Types',
    description: 'Clean tool registry & strict TypeScript contracts',
    levelsSummary: 'Levels: Exemplary (40) · Proficient (30) · Developing (15)',
    marks: 40,
  },
  {
    id: 'rub-tests',
    title: 'Validation & Fallback Tests',
    description: 'Edge-case coverage and retry resilience',
    levelsSummary: 'Levels: Exemplary (60) · Proficient (45) · Developing (25)',
    marks: 60,
  },
];

export const INITIAL_MANAGED_ASSIGNMENTS: ManagedAssignmentRecord[] = [
  {
    id: 'ASG-101',
    title: 'Distributed KV Store Replication',
    desc: 'Implement Raft leader election and log replication with fault injection.',
    course: 'Distributed Databases',
    module: 'Module 4: Raft Consensus',
    dueDate: '2026-12-09',
    dueTime: '23:59',
    dueLabel: 'Dec 09, 2026 · 23:59',
    urgency: 'Due in 3 days',
    assignedDate: 'Dec 01, 2026',
    submitted: 34,
    eligible: 42,
    awaitingReview: 11,
    status: 'Published',
    instructions:
      'Implement Raft leader election, AppendEntries RPC heartbeats, and log consistency recovery under simulated packet loss. Include deterministic fault-injection tests and a concise README.',
    learningObjectives:
      'Build quorum-based leader election; enforce log matching invariants under network partitions.',
    submissionMode: 'File and Text Submission',
    allowedFormats: '.zip, .pdf, .md',
    maxUploadSize: '25 MB (Platform Max)',
    maxFiles: 3,
    minWordCount: 250,
    ownership: 'Individual',
    availableFrom: '2026-12-01',
    timezone: 'America/Los_Angeles (PST)',
    latePolicy: 'Allow with 10% daily penalty (up to 3 days)',
    maxMarks: 100,
    feedbackMode: 'Release with marks',
    resubmissionPolicy: 'Up to 2 attempts before due date',
    rubricCriteria: DEFAULT_RUBRIC_CRITERIA.map((c) => ({ ...c })),
  },
  {
    id: 'ASG-102',
    title: 'Type-Safe GraphQL Gateway',
    desc: 'Build a schema-first API gateway with Zod runtime validation.',
    course: 'Full-Stack TypeScript',
    module: 'Module 3: API Contracts',
    dueDate: '2026-12-12',
    dueTime: '23:59',
    dueLabel: 'Dec 12, 2026 · 23:59',
    urgency: 'Due in 6 days',
    assignedDate: 'Nov 28, 2026',
    submitted: 48,
    eligible: 56,
    awaitingReview: 6,
    status: 'Published',
    instructions:
      'Create a type-safe gateway layer validating incoming query variables and upstream payloads with Zod schemas, returning typed union error objects.',
    learningObjectives:
      'Design end-to-end runtime validation contracts across service boundaries.',
    submissionMode: 'File and Text Submission',
    allowedFormats: '.zip, .pdf, .md',
    maxUploadSize: '25 MB (Platform Max)',
    maxFiles: 3,
    minWordCount: 200,
    ownership: 'Individual',
    availableFrom: '2026-11-28',
    timezone: 'America/Los_Angeles (PST)',
    latePolicy: 'Allow with 10% daily penalty (up to 3 days)',
    maxMarks: 100,
    feedbackMode: 'Release with marks',
    resubmissionPolicy: 'Up to 2 attempts before due date',
    rubricCriteria: DEFAULT_RUBRIC_CRITERIA.map((c) => ({ ...c })),
  },
  {
    id: 'ASG-103',
    title: 'RAG Evaluation Harness',
    desc: 'Benchmark retrieval precision and faithfulness across 50 test queries.',
    course: 'AI Agents & LLM Systems',
    module: 'Module 2: Retrieval Pipelines',
    dueDate: '2026-12-16',
    dueTime: '23:59',
    dueLabel: 'Dec 16, 2026 · 23:59',
    urgency: 'Upcoming',
    assignedDate: 'Dec 03, 2026',
    submitted: 21,
    eligible: 31,
    awaitingReview: 2,
    status: 'Published',
    instructions:
      'Evaluate chunking strategies and hybrid reranking against a 50-question golden dataset. Report Recall@5, MRR, and groundedness scores.',
    learningObjectives:
      'Quantify retrieval pipeline tradeoffs with reproducible evaluation datasets.',
    submissionMode: 'File and Text Submission',
    allowedFormats: '.zip, .pdf, .md',
    maxUploadSize: '25 MB (Platform Max)',
    maxFiles: 3,
    minWordCount: 300,
    ownership: 'Individual',
    availableFrom: '2026-12-03',
    timezone: 'America/Los_Angeles (PST)',
    latePolicy: 'Allow with 10% daily penalty (up to 3 days)',
    maxMarks: 100,
    feedbackMode: 'Release with marks',
    resubmissionPolicy: 'Up to 2 attempts before due date',
    rubricCriteria: DEFAULT_RUBRIC_CRITERIA.map((c) => ({ ...c })),
  },
  {
    id: 'ASG-104',
    title: 'Multi-Agent Memory Compaction',
    desc: 'Draft specification for episodic memory pruning in long-running agents.',
    course: 'AI Agents & LLM Systems',
    module: 'Module 5: Agent Memory',
    dueDate: '2026-12-22',
    dueTime: '23:59',
    dueLabel: 'Dec 22, 2026 · 23:59',
    urgency: 'Not published',
    assignedDate: '—',
    submitted: 0,
    eligible: 31,
    awaitingReview: 0,
    status: 'Draft',
    instructions:
      'Specify token-budget compaction thresholds, salience scoring, and deterministic summary retention for multi-turn agent workflows.',
    learningObjectives: 'Architect bounded context windows without losing critical user constraints.',
    submissionMode: 'Text Submission',
    allowedFormats: '.pdf, .md',
    maxUploadSize: '10 MB',
    maxFiles: 2,
    minWordCount: 400,
    ownership: 'Individual',
    availableFrom: '2026-12-10',
    timezone: 'America/Los_Angeles (PST)',
    latePolicy: 'Strict deadline cutoff',
    maxMarks: 100,
    feedbackMode: 'Manual release',
    resubmissionPolicy: 'Single submission only',
    rubricCriteria: DEFAULT_RUBRIC_CRITERIA.map((c) => ({ ...c })),
  },
  {
    id: 'ASG-105',
    title: 'B-Tree Page Serialization Lab',
    desc: 'Serialize fixed-size 4KB slotted pages with checksum verification.',
    course: 'Distributed Databases',
    module: 'Module 2: Storage Engines',
    dueDate: '2026-11-24',
    dueTime: '23:59',
    dueLabel: 'Nov 24, 2026 · 23:59',
    urgency: 'Past due',
    assignedDate: 'Nov 10, 2026',
    submitted: 41,
    eligible: 42,
    awaitingReview: 0,
    status: 'Closed',
    instructions:
      'Implement slotted-page insertion, compaction, and CRC32 integrity verification within fixed 4096-byte buffers.',
    learningObjectives: 'Understand binary page layout and durable checksums.',
    submissionMode: 'File Upload',
    allowedFormats: '.zip',
    maxUploadSize: '10 MB',
    maxFiles: 1,
    minWordCount: 0,
    ownership: 'Individual',
    availableFrom: '2026-11-10',
    timezone: 'America/Los_Angeles (PST)',
    latePolicy: 'Strict deadline cutoff',
    maxMarks: 100,
    feedbackMode: 'Release with marks',
    resubmissionPolicy: 'Single submission only',
    rubricCriteria: DEFAULT_RUBRIC_CRITERIA.map((c) => ({ ...c })),
  },
  {
    id: 'ASG-106',
    title: 'Monorepo Workspace Migration',
    desc: 'Previous cohort project template archived after term completion.',
    course: 'Full-Stack TypeScript',
    module: 'Module 1: Tooling',
    dueDate: '2026-10-18',
    dueTime: '23:59',
    dueLabel: 'Oct 18, 2026 · 23:59',
    urgency: 'Archived',
    assignedDate: 'Oct 02, 2026',
    submitted: 54,
    eligible: 54,
    awaitingReview: 0,
    status: 'Archived',
    instructions:
      'Consolidate shared UI packages and backend type definitions into a workspace build pipeline with strict project references.',
    learningObjectives: 'Configure composite TypeScript builds cleanly.',
    submissionMode: 'File Upload',
    allowedFormats: '.zip, .md',
    maxUploadSize: '25 MB (Platform Max)',
    maxFiles: 2,
    minWordCount: 150,
    ownership: 'Group',
    availableFrom: '2026-10-02',
    timezone: 'America/Los_Angeles (PST)',
    latePolicy: 'Strict deadline cutoff',
    maxMarks: 100,
    feedbackMode: 'Release with marks',
    resubmissionPolicy: 'Single submission only',
    rubricCriteria: DEFAULT_RUBRIC_CRITERIA.map((c) => ({ ...c })),
  },
];

export const INITIAL_ASSIGNMENT_SUBMISSIONS: AssignmentSubmissionRecord[] = [
  {
    id: 'STU-4821',
    studentName: 'Maya Lin',
    initials: 'ML',
    submittedAt: 'Dec 05, 2026 · 18:42',
    subStatus: 'Submitted',
    evalStatus: 'Pending',
    marks: '—',
    artifactSummary: 'raft-kv-maya-lin.zip (3.4 MB) + Architecture reflection (420 words)',
  },
  {
    id: 'STU-4834',
    studentName: 'Devon Brooks',
    initials: 'DB',
    submittedAt: 'Dec 05, 2026 · 21:15',
    subStatus: 'Resubmitted',
    evalStatus: 'In Progress',
    marks: '—',
    artifactSummary: 'raft-kv-devon-v2.zip (2.9 MB) + Test failure analysis notes',
  },
  {
    id: 'STU-4809',
    studentName: 'Priya Nair',
    initials: 'PN',
    submittedAt: 'Dec 04, 2026 · 14:08',
    subStatus: 'Graded',
    evalStatus: 'Graded',
    marks: '94 / 100',
    score: 94,
    feedback: 'Strong quorum recovery tests and clean leader term invariants.',
    artifactSummary: 'raft-kv-priya-nair.zip (4.1 MB) + Quorum proof summary',
  },
  {
    id: 'STU-4852',
    studentName: 'Lucas Meyer',
    initials: 'LM',
    submittedAt: 'Dec 06, 2026 · 01:12',
    subStatus: 'Submitted Late',
    evalStatus: 'Pending',
    marks: '—',
    artifactSummary: 'raft-kv-lucas-meyer.zip (2.2 MB)',
  },
  {
    id: 'STU-4867',
    studentName: 'Amina Hassan',
    initials: 'AH',
    submittedAt: '—',
    subStatus: 'Not Submitted',
    evalStatus: 'Pending',
    marks: '—',
    artifactSummary: 'No submission uploaded yet',
  },
];

export function cloneManagedAssignments(
  source: ManagedAssignmentRecord[] = INITIAL_MANAGED_ASSIGNMENTS
): ManagedAssignmentRecord[] {
  return source.map((item) => ({
    ...item,
    rubricCriteria: item.rubricCriteria.map((r) => ({ ...r })),
  }));
}

export function cloneAssignmentSubmissions(
  source: AssignmentSubmissionRecord[] = INITIAL_ASSIGNMENT_SUBMISSIONS
): AssignmentSubmissionRecord[] {
  return source.map((item) => ({ ...item }));
}

export function formatDueLabelFromIso(dueDate: string, dueTime: string): string {
  const parsed = new Date(`${dueDate}T${dueTime || '23:59'}:00`);
  if (Number.isNaN(parsed.getTime())) {
    return `${dueDate} · ${dueTime || '23:59'}`;
  }
  const month = parsed.toLocaleString('en-US', { month: 'short' });
  const day = String(parsed.getDate()).padStart(2, '0');
  const year = parsed.getFullYear();
  return `${month} ${day}, ${year} · ${dueTime || '23:59'}`;
}

export function computeAssignmentOverviewMetrics(assignments: ManagedAssignmentRecord[]): {
  total: number;
  active: number;
  pendingSubmissions: number;
  awaitingReview: number;
  distinctCourses: number;
  tabCounts: Record<'all' | ManagedAssignmentStatus, number>;
} {
  const total = assignments.length;
  const active = assignments.filter((a) => a.status === 'Published').length;
  const pendingSubmissions = assignments
    .filter((a) => a.status === 'Published')
    .reduce((sum, a) => sum + Math.max(0, a.eligible - a.submitted), 0);
  const awaitingReview = assignments.reduce((sum, a) => sum + Math.max(0, a.awaitingReview), 0);
  const distinctCourses = new Set(assignments.map((a) => a.course)).size;

  const tabCounts: Record<'all' | ManagedAssignmentStatus, number> = {
    all: total,
    Draft: assignments.filter((a) => a.status === 'Draft').length,
    Published: active,
    Closed: assignments.filter((a) => a.status === 'Closed').length,
    Archived: assignments.filter((a) => a.status === 'Archived').length,
  };

  return { total, active, pendingSubmissions, awaitingReview, distinctCourses, tabCounts };
}

export interface AssignmentFilterParams {
  tabStatus: 'all' | ManagedAssignmentStatus;
  searchQuery: string;
  course: string;
  dueFilter: 'all' | 'soon' | 'later' | 'past';
  submissionFilter: 'all' | 'needs-review' | 'graded';
  sortBy: ManagedAssignmentSort;
}

export function filterAndSortManagedAssignments(
  assignments: ManagedAssignmentRecord[],
  filters: AssignmentFilterParams
): ManagedAssignmentRecord[] {
  const query = filters.searchQuery.trim().toLowerCase();

  const filtered = assignments.filter((a) => {
    if (filters.tabStatus !== 'all' && a.status !== filters.tabStatus) return false;
    if (filters.course !== 'all' && a.course !== filters.course) return false;
    if (
      query &&
      !a.title.toLowerCase().includes(query) &&
      !a.course.toLowerCase().includes(query) &&
      !a.module.toLowerCase().includes(query)
    ) {
      return false;
    }
    if (filters.dueFilter === 'soon' && !a.urgency.toLowerCase().includes('days')) return false;
    if (filters.dueFilter === 'past' && a.urgency !== 'Past due') return false;
    if (filters.dueFilter === 'later' && a.urgency !== 'Upcoming') return false;
    if (filters.submissionFilter === 'needs-review' && a.awaitingReview === 0) return false;
    if (filters.submissionFilter === 'graded' && a.awaitingReview > 0) return false;
    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sortBy === 'submissions') return b.submitted - a.submitted;
    if (filters.sortBy === 'newest') return b.id.localeCompare(a.id);
    if (filters.sortBy === 'oldest') return a.id.localeCompare(b.id);
    return a.dueDate.localeCompare(b.dueDate);
  });
}

export function filterAssignmentSubmissions(
  submissions: AssignmentSubmissionRecord[],
  searchQuery: string,
  subStatus: string,
  evalStatus: string
): AssignmentSubmissionRecord[] {
  const q = searchQuery.trim().toLowerCase();
  return submissions.filter((s) => {
    if (
      q &&
      !s.studentName.toLowerCase().includes(q) &&
      !s.id.toLowerCase().includes(q)
    ) {
      return false;
    }
    if (subStatus !== 'all' && s.subStatus !== subStatus) return false;
    if (evalStatus !== 'all' && s.evalStatus !== evalStatus) return false;
    return true;
  });
}

export function applyManagedAssignmentStatus(
  assignments: ManagedAssignmentRecord[],
  assignmentId: string,
  nextStatus: ManagedAssignmentStatus
): ManagedAssignmentRecord[] {
  return assignments.map((item) => {
    if (item.id !== assignmentId) return item;
    return {
      ...item,
      status: nextStatus,
      assignedDate:
        nextStatus === 'Published' && item.assignedDate === '—'
          ? 'Dec 06, 2026'
          : item.assignedDate,
      urgency:
        nextStatus === 'Archived'
          ? 'Archived'
          : nextStatus === 'Closed'
            ? 'Closed'
            : nextStatus === 'Draft'
              ? 'Not published'
              : item.urgency === 'Not published'
                ? 'Upcoming'
                : item.urgency,
    };
  });
}

export function deleteManagedAssignment(
  assignments: ManagedAssignmentRecord[],
  assignmentId: string
): ManagedAssignmentRecord[] {
  return assignments.filter((item) => item.id !== assignmentId);
}

export function updateSubmissionEvaluation(
  submissions: AssignmentSubmissionRecord[],
  studentId: string,
  score: number,
  maxMarks: number,
  feedback: string
): AssignmentSubmissionRecord[] {
  const cleanMax = Math.max(1, maxMarks || 100);
  const clampedScore = Math.max(0, Math.min(cleanMax, Math.round(score)));
  return submissions.map((s) =>
    s.id === studentId
      ? {
          ...s,
          subStatus: 'Graded',
          evalStatus: 'Graded',
          score: clampedScore,
          marks: `${clampedScore} / ${cleanMax}`,
          feedback: feedback.trim(),
        }
      : s
  );
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildAssignmentsCsv(assignments: ManagedAssignmentRecord[]): string {
  const header = [
    'ID',
    'Title',
    'Course',
    'Module',
    'Due Date',
    'Status',
    'Submitted',
    'Eligible',
    'Awaiting Review',
    'Max Marks',
  ];
  const rows = assignments.map((a) =>
    [
      a.id,
      a.title,
      a.course,
      a.module,
      a.dueLabel,
      a.status,
      a.submitted,
      a.eligible,
      a.awaitingReview,
      a.maxMarks,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [header.join(','), ...rows].join('\n');
}
