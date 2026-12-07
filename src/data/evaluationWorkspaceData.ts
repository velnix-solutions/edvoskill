import {
  EvaluationQueueItem,
  EvaluationRubricCriterion,
  EvaluationSortOption,
  EvaluationSubmissionStatus,
} from '../types/edvoskill';

export const EVALUATION_COURSES = [
  'Distributed Databases',
  'Full-Stack TypeScript',
  'AI Agents & LLM Systems',
] as const;

export const EVALUATION_ASSIGNMENTS = [
  'Distributed KV Store Replication',
  'Type-Safe GraphQL Gateway',
  'RAG Evaluation Harness',
] as const;

const BASE_RUBRIC: EvaluationRubricCriterion[] = [
  { id: 'r1', title: 'Understanding', max: 20, score: 18 },
  { id: 'r2', title: 'Technical Accuracy', max: 30, score: 26 },
  { id: 'r3', title: 'Problem Solving', max: 25, score: 21 },
  { id: 'r4', title: 'Presentation', max: 15, score: 13 },
  { id: 'r5', title: 'Completeness', max: 10, score: 8 },
];

export const INITIAL_EVALUATION_QUEUE: EvaluationQueueItem[] = [
  {
    id: 'SUB-01',
    studentName: 'Maya Lin',
    initials: 'ML',
    studentId: 'STU-4821',
    assignment: 'Distributed KV Store Replication',
    course: 'Distributed Databases',
    submittedLabel: 'Dec 05 · 18:42',
    submittedOrder: 202612051842,
    dueLabel: 'Dec 09 · 23:59',
    dueOrder: 202612092359,
    status: 'Pending Review',
    marksLabel: '—',
    pdfTitle: 'Raft Leader Election & Log Replication',
    pdfFileName: 'raft_replication_report.pdf',
    pdfSummary:
      'Our distributed key-value store implements randomized election timeouts (150ms–300ms) and monotonic term checks to prevent split-brain writes during network partitions.',
    codeReflectionTitle: 'AppendEntries Reflection',
    codeReflectionText:
      'To guarantee log matching, followers reject AppendEntries RPCs whenever prevLogIndex or prevLogTerm diverges from local storage.',
    codeSnippet: `if (req.term < state.currentTerm) {
  return { term: state.currentTerm, success: false };
}`,
    archiveFileName: 'snapshot_dump.bin',
    rubricCriteria: BASE_RUBRIC.map((c) => ({ ...c })),
    studentFeedback:
      'Strong leader election implementation and clean fault-injection benchmarks. Add an explicit assertion for stale-term AppendEntries rejections in unit test 4.',
    privateNotes: 'Verified Attempt 2 resolves earlier split-brain bug.',
    aiSummary:
      'Summary: Report covers election timeouts and partition recovery (0 writes lost). Missing: explicit stale-term unit test log.',
    aiDraftSuggestion:
      '[AI Draft — Review before finalizing]: Consider adding unit test logs for stale-term AppendEntries rejection.',
    history: [
      {
        id: 'h-01-2',
        label: 'Attempt 2 (Current)',
        dateLabel: 'Dec 05',
        badgeText: 'Dec 05',
        note: 'Submitted PDF report + Raft test logs.',
      },
      {
        id: 'h-01-1',
        label: 'v1 · Dr. Elena Ross',
        dateLabel: 'Dec 02',
        badgeText: '78 / 100',
        note: 'Returned for leader-crash edge case fix.',
      },
    ],
  },
  {
    id: 'SUB-02',
    studentName: 'Devon Brooks',
    initials: 'DB',
    studentId: 'STU-4834',
    assignment: 'Distributed KV Store Replication',
    course: 'Distributed Databases',
    submittedLabel: 'Dec 05 · 21:15',
    submittedOrder: 202612052115,
    dueLabel: 'Dec 09 · 23:59',
    dueOrder: 202612092359,
    status: 'In Progress',
    marksLabel: '—',
    pdfTitle: 'Consensus State Machine & Snapshotting',
    pdfFileName: 'consensus_snapshot_analysis.pdf',
    pdfSummary:
      'Log compaction triggers whenever WAL size exceeds 4MB, persisting a monotonic snapshot index alongside the latest cluster membership configuration.',
    codeReflectionTitle: 'Snapshot Install Handler',
    codeReflectionText:
      'InstallSnapshot RPC validates term monotonicity before replacing follower state snapshots atomically.',
    codeSnippet: `if (req.lastIncludedIndex <= state.commitIndex) {
  return { term: state.currentTerm, accepted: true };
}`,
    archiveFileName: 'wal_compaction_trace.bin',
    rubricCriteria: [
      { id: 'r1', title: 'Understanding', max: 20, score: 17 },
      { id: 'r2', title: 'Technical Accuracy', max: 30, score: 25 },
      { id: 'r3', title: 'Problem Solving', max: 25, score: 22 },
      { id: 'r4', title: 'Presentation', max: 15, score: 12 },
      { id: 'r5', title: 'Completeness', max: 10, score: 8 },
    ],
    studentFeedback:
      'Clean log compaction architecture. Clarify recovery ordering if a crash occurs midway through snapshot write.',
    privateNotes: 'In-progress draft saved while verifying compaction test trace.',
    aiSummary:
      'Summary: Snapshot compaction strategy is clear and atomic. Needs one clarifying paragraph on partial-write recovery.',
    aiDraftSuggestion:
      '[AI Draft — Review before finalizing]: Document atomic temp-file rename guarantees on snapshot installation.',
    history: [
      {
        id: 'h-02-1',
        label: 'Attempt 1 (Current)',
        dateLabel: 'Dec 05',
        badgeText: 'Dec 05',
        note: 'Uploaded snapshot analysis PDF and compaction WAL trace.',
      },
    ],
  },
  {
    id: 'SUB-03',
    studentName: 'Lucas Meyer',
    initials: 'LM',
    studentId: 'STU-4852',
    assignment: 'Type-Safe GraphQL Gateway',
    course: 'Full-Stack TypeScript',
    submittedLabel: 'Dec 06 · 01:12',
    submittedOrder: 202612060112,
    dueLabel: 'Dec 12 · 23:59',
    dueOrder: 202612122359,
    status: 'Pending Review',
    marksLabel: '—',
    pdfTitle: 'Federated Schema Stitching & Codegen',
    pdfFileName: 'graphql_gateway_report.pdf',
    pdfSummary:
      'End-to-end TypeScript codegen enforces compile-time schema safety across user, course, and billing subgraphs with bounded query depth.',
    codeReflectionTitle: 'Depth-Limit Validation Rule',
    codeReflectionText:
      'Gateway middleware rejects nested selection sets deeper than 6 levels prior to resolver execution.',
    codeSnippet: `if (depth > MAX_QUERY_DEPTH) {
  throw new GraphQLError('Query depth limit exceeded');
}`,
    archiveFileName: 'schema_artifacts.bin',
    rubricCriteria: [
      { id: 'r1', title: 'Understanding', max: 20, score: 18 },
      { id: 'r2', title: 'Technical Accuracy', max: 30, score: 27 },
      { id: 'r3', title: 'Problem Solving', max: 25, score: 22 },
      { id: 'r4', title: 'Presentation', max: 15, score: 13 },
      { id: 'r5', title: 'Completeness', max: 10, score: 9 },
    ],
    studentFeedback:
      'Well-structured subgraph federation and strict TypeScript resolver bindings. Verify error masking on downstream timeouts.',
    privateNotes: 'Pending final check of gateway depth-limit integration test.',
    aiSummary:
      'Summary: Strong schema stitching and TypeScript codegen setup. Recommend testing subgraph timeout error masking.',
    aiDraftSuggestion:
      '[AI Draft — Review before finalizing]: Add an integration test verifying masked error codes on subgraph timeout.',
    history: [
      {
        id: 'h-03-1',
        label: 'Attempt 1 (Current)',
        dateLabel: 'Dec 06',
        badgeText: 'Dec 06',
        note: 'Submitted federated gateway report and schema package.',
      },
    ],
  },
  {
    id: 'SUB-04',
    studentName: 'Priya Nair',
    initials: 'PN',
    studentId: 'STU-4809',
    assignment: 'RAG Evaluation Harness',
    course: 'AI Agents & LLM Systems',
    submittedLabel: 'Dec 04 · 14:08',
    submittedOrder: 202612041408,
    dueLabel: 'Dec 16 · 23:59',
    dueOrder: 202612162359,
    status: 'Evaluated',
    marksLabel: '94 / 100',
    pdfTitle: 'Hybrid Retrieval Recall & Faithfulness Benchmark',
    pdfFileName: 'rag_eval_benchmark.pdf',
    pdfSummary:
      'Benchmarking dense + BM25 reciprocal rank fusion across 120 golden queries raised top-5 recall from 0.79 to 0.93 while keeping median latency under 180ms.',
    codeReflectionTitle: 'Faithfulness Scoring Loop',
    codeReflectionText:
      'Deterministic evaluator verifies every answer citation against retrieved chunk spans before scoring.',
    codeSnippet: `const precisionAtK = relevantRetrieved / Math.max(1, topK.length);
return Number(precisionAtK.toFixed(3));`,
    archiveFileName: 'eval_traces_v2.bin',
    rubricCriteria: [
      { id: 'r1', title: 'Understanding', max: 20, score: 19 },
      { id: 'r2', title: 'Technical Accuracy', max: 30, score: 29 },
      { id: 'r3', title: 'Problem Solving', max: 25, score: 23 },
      { id: 'r4', title: 'Presentation', max: 15, score: 14 },
      { id: 'r5', title: 'Completeness', max: 10, score: 9 },
    ],
    studentFeedback:
      'Exemplary retrieval ablation table and clear faithfulness metric separation. Great latency vs recall breakdown.',
    privateNotes: 'Finalized score released; strong candidate for cohort showcase.',
    aiSummary:
      'Summary: Comprehensive hybrid retrieval evaluation across 120 golden queries with reproducible metric tables.',
    aiDraftSuggestion:
      '[AI Draft — Review before finalizing]: Outstanding ablation rigor; optionally compare chunk overlap sizes.',
    history: [
      {
        id: 'h-04-2',
        label: 'Finalized · Dr. Elena Ross',
        dateLabel: 'Dec 05',
        badgeText: '94 / 100',
        note: 'Results finalized and released to student.',
      },
      {
        id: 'h-04-1',
        label: 'Attempt 1',
        dateLabel: 'Dec 04',
        badgeText: 'Dec 04',
        note: 'Submitted RAG benchmark report and trace package.',
      },
    ],
  },
  {
    id: 'SUB-05',
    studentName: 'Amina Hassan',
    initials: 'AH',
    studentId: 'STU-4867',
    assignment: 'Type-Safe GraphQL Gateway',
    course: 'Full-Stack TypeScript',
    submittedLabel: 'Dec 03 · 19:20',
    submittedOrder: 202612031920,
    dueLabel: 'Dec 12 · 23:59',
    dueOrder: 202612122359,
    status: 'Returned for Revision',
    marksLabel: '—',
    pdfTitle: 'GraphQL Gateway Auth Context Design',
    pdfFileName: 'gateway_auth_design.pdf',
    pdfSummary:
      'Resolver context propagates bearer claims downstream, though DataLoader batching currently lacks per-request tenant scoping.',
    codeReflectionTitle: 'Context Propagation Draft',
    codeReflectionText:
      'Bearer token claims are decoded at the gateway edge prior to resolver invocation.',
    codeSnippet: `const loader = new DataLoader((ids) => batchLoadCourses(ids, ctx.tenantId));`,
    archiveFileName: 'gateway_logs.bin',
    rubricCriteria: [
      { id: 'r1', title: 'Understanding', max: 20, score: 15 },
      { id: 'r2', title: 'Technical Accuracy', max: 30, score: 21 },
      { id: 'r3', title: 'Problem Solving', max: 25, score: 17 },
      { id: 'r4', title: 'Presentation', max: 15, score: 11 },
      { id: 'r5', title: 'Completeness', max: 10, score: 6 },
    ],
    studentFeedback:
      'Please include per-request DataLoader isolation and re-upload your integration test output.',
    privateNotes: 'Returned on Dec 04 due to shared DataLoader cache across tenants.',
    aiSummary:
      'Summary: Auth context forwarding works cleanly, but shared DataLoader instance risks cross-tenant cache leaks.',
    aiDraftSuggestion:
      '[AI Draft — Review before finalizing]: Instantiate DataLoader per request context rather than module scope.',
    history: [
      {
        id: 'h-05-2',
        label: 'Returned · Dr. Elena Ross',
        dateLabel: 'Dec 04',
        badgeText: 'Revision',
        note: 'Requested per-request DataLoader isolation and updated test logs.',
      },
      {
        id: 'h-05-1',
        label: 'Attempt 1',
        dateLabel: 'Dec 03',
        badgeText: 'Dec 03',
        note: 'Initial submission uploaded.',
      },
    ],
  },
];

export function cloneEvaluationQueue(): EvaluationQueueItem[] {
  return INITIAL_EVALUATION_QUEUE.map((item) => ({
    ...item,
    rubricCriteria: item.rubricCriteria.map((c) => ({ ...c })),
    history: item.history.map((h) => ({ ...h })),
  }));
}

export function computeRubricTotals(criteria: EvaluationRubricCriterion[]): {
  totalScore: number;
  maxTotal: number;
  percent: number;
  hasError: boolean;
} {
  let totalScore = 0;
  let maxTotal = 0;
  let hasError = false;

  for (const c of criteria) {
    maxTotal += c.max;
    if (!Number.isFinite(c.score) || c.score < 0 || c.score > c.max) {
      hasError = true;
    } else {
      totalScore += c.score;
    }
  }

  const percent = maxTotal > 0 ? Math.round((totalScore / maxTotal) * 100) : 0;
  return { totalScore, maxTotal, percent, hasError };
}

export function computeEvaluationOverviewMetrics(items: EvaluationQueueItem[]): {
  pendingCount: number;
  inProgressCount: number;
  evaluatedCount: number;
  returnedCount: number;
  totalCount: number;
  pendingOverviewTotal: number;
  inProgressOverviewTotal: number;
  evaluatedOverviewTotal: number;
  avgTimeLabel: string;
} {
  const pendingCount = items.filter((i) => i.status === 'Pending Review').length;
  const inProgressCount = items.filter((i) => i.status === 'In Progress').length;
  const evaluatedCount = items.filter((i) => i.status === 'Evaluated').length;
  const returnedCount = items.filter((i) => i.status === 'Returned for Revision').length;

  // Baseline cohort backlog + live delta relative to initial queue counts (2 pending, 1 in progress, 1 evaluated)
  return {
    pendingCount,
    inProgressCount,
    evaluatedCount,
    returnedCount,
    totalCount: items.length,
    pendingOverviewTotal: Math.max(0, 14 + (pendingCount - 2)),
    inProgressOverviewTotal: Math.max(0, 5 + (inProgressCount - 1)),
    evaluatedOverviewTotal: Math.max(0, 38 + (evaluatedCount - 1)),
    avgTimeLabel: '7m 40s',
  };
}

export function filterAndSortEvaluationQueue(
  items: EvaluationQueueItem[],
  params: {
    tab: 'all' | EvaluationSubmissionStatus;
    course: string;
    assignment: string;
    query: string;
    sortBy: EvaluationSortOption;
  }
): EvaluationQueueItem[] {
  const q = params.query.trim().toLowerCase();
  const filtered = items.filter((item) => {
    if (params.tab !== 'all' && item.status !== params.tab) return false;
    if (params.course !== 'all' && item.course !== params.course) return false;
    if (params.assignment !== 'all' && item.assignment !== params.assignment) return false;
    if (
      q &&
      !item.studentName.toLowerCase().includes(q) &&
      !item.studentId.toLowerCase().includes(q) &&
      !item.assignment.toLowerCase().includes(q) &&
      !item.course.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const statusRank: Record<EvaluationSubmissionStatus, number> = {
    'Pending Review': 0,
    'In Progress': 1,
    'Returned for Revision': 2,
    Evaluated: 3,
  };

  return [...filtered].sort((a, b) => {
    if (params.sortBy === 'due-asc') {
      return a.dueOrder - b.dueOrder;
    }
    if (params.sortBy === 'status') {
      return statusRank[a.status] - statusRank[b.status];
    }
    return b.submittedOrder - a.submittedOrder;
  });
}

export function applyEvaluationAction(
  items: EvaluationQueueItem[],
  submissionId: string,
  action: 'save-draft' | 'finalize' | 'return-revision',
  payload: {
    rubricCriteria: EvaluationRubricCriterion[];
    studentFeedback: string;
    privateNotes: string;
    revisionNote?: string;
    instructorName?: string;
  }
): EvaluationQueueItem[] {
  const totals = computeRubricTotals(payload.rubricCriteria);
  const byLine = payload.instructorName || 'Dr. Elena Ross';

  return items.map((item) => {
    if (item.id !== submissionId) return item;

    if (action === 'save-draft') {
      const nextStatus: EvaluationSubmissionStatus =
        item.status === 'Evaluated' ? 'Evaluated' : 'In Progress';
      return {
        ...item,
        status: nextStatus,
        rubricCriteria: payload.rubricCriteria.map((c) => ({ ...c })),
        studentFeedback: payload.studentFeedback,
        privateNotes: payload.privateNotes,
      };
    }

    if (action === 'return-revision') {
      const reason =
        payload.revisionNote?.trim() ||
        'Please address evaluation feedback and resubmit updated artifacts.';
      return {
        ...item,
        status: 'Returned for Revision',
        marksLabel: '—',
        rubricCriteria: payload.rubricCriteria.map((c) => ({ ...c })),
        studentFeedback: payload.studentFeedback,
        privateNotes: payload.privateNotes,
        history: [
          {
            id: `h-rev-${Date.now()}`,
            label: `Returned · ${byLine}`,
            dateLabel: 'Just now',
            badgeText: 'Revision',
            note: reason,
          },
          ...item.history,
        ],
      };
    }

    const finalMarks = `${totals.totalScore} / ${totals.maxTotal}`;
    return {
      ...item,
      status: 'Evaluated',
      marksLabel: finalMarks,
      rubricCriteria: payload.rubricCriteria.map((c) => ({ ...c })),
      studentFeedback: payload.studentFeedback,
      privateNotes: payload.privateNotes,
      history: [
        {
          id: `h-fin-${Date.now()}`,
          label: `Finalized · ${byLine}`,
          dateLabel: 'Just now',
          badgeText: finalMarks,
          note: 'Results finalized and released to student.',
        },
        ...item.history,
      ],
    };
  });
}
