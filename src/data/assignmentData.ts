import {
  AssignmentAttachment,
  AssignmentDetail,
  AssignmentProgressSummary,
  AssignmentViewState,
} from '../types/edvoskill';

export const MAX_ASSIGNMENT_FILE_BYTES = 25 * 1024 * 1024;

export const ALLOWED_ASSIGNMENT_EXTENSIONS = ['pdf', 'doc', 'docx', 'pptx', 'xlsx', 'zip'] as const;

export const ASSIGNMENT_ITEMS: AssignmentDetail[] = [
  {
    id: 'asg-204-srs',
    code: 'ASG-204',
    courseId: 'full-stack-web',
    courseTitle: 'Introduction to Software Engineering',
    title: 'Software Requirements Specification (SRS)',
    instructor: 'Prof. Marcus Vance',
    assignedDateLabel: 'Assigned Nov 25, 2026',
    dueDateLabel: 'Due Dec 12, 2026 • 23:59',
    remainingTimeLabel: '6 days, 22 hrs',
    totalMarks: 100,
    maxAttempts: 2,
    initialAttemptsRemaining: 2,
    maxFileSizeMb: 25,
    overview:
      'Prepare a Software Requirements Specification (SRS) document for a proposed online learning platform. Identify the functional requirements, non-functional requirements, system users, and major use cases.',
    deliverables: [
      'System overview & user roles',
      'Functional & non-functional requirements',
      'Use-case descriptions & acceptance criteria',
    ],
    formattingLimits: [
      'Accepted: PDF, DOC, DOCX, ZIP',
      'Maximum upload size: 25 MB',
      'Combined file + written summary supported',
    ],
    acceptedExtensions: ['pdf', 'doc', 'docx', 'pptx', 'xlsx', 'zip'],
    revisionNote:
      'Please expand Section 3 with non-functional performance targets and resubmit before the updated deadline.',
    initialChecklist: [
      { id: 'chk-1', label: 'Understand the assignment objectives', checked: true },
      { id: 'chk-2', label: 'Complete all required SRS sections', checked: true },
      { id: 'chk-3', label: 'Follow the specified document structure', checked: false },
      { id: 'chk-4', label: 'Review submission requirements before final upload', checked: false },
    ],
    initialAttachments: [
      {
        id: 'att-srs-v1',
        name: 'SRS_Draft_v1.pdf',
        extension: 'PDF',
        sizeLabel: '2.4 MB',
        sizeBytes: Math.round(2.4 * 1024 * 1024),
        note: 'Attached to draft',
      },
    ],
    initialResponseText:
      'Attached is the complete Software Requirements Specification covering functional requirements and core use cases.',
    initialHistory: [
      {
        id: 'hist-draft',
        attemptLabel: 'Draft',
        submittedOn: 'Not submitted',
        filesLabel: 'SRS_Draft_v1.pdf',
        statusLabel: 'Saved locally',
        statusTone: 'secondary',
        gradeLabel: '—',
      },
    ],
  },
  {
    id: 'react-assignment-03',
    code: 'ASG-303',
    courseId: 'full-stack-web',
    courseTitle: 'Full Stack Web Development',
    title: 'React Fundamentals — Assignment 03',
    instructor: 'Sarah Ahmed',
    assignedDateLabel: 'Assigned Nov 28, 2026',
    dueDateLabel: 'Due Dec 07, 2026 • 23:59',
    remainingTimeLabel: '1 day, 18 hrs',
    totalMarks: 50,
    maxAttempts: 2,
    initialAttemptsRemaining: 2,
    maxFileSizeMb: 25,
    overview:
      'Build a composable React component library with accessible form controls, state lifting patterns, and client-side validation tests.',
    deliverables: [
      'Modular UI component bundle',
      'Accessible keyboard navigation & ARIA attributes',
      'Short architecture reflection summary',
    ],
    formattingLimits: [
      'Accepted: PDF, DOCX, ZIP',
      'Maximum upload size: 25 MB',
      'Include README instructions in archive',
    ],
    acceptedExtensions: ['pdf', 'doc', 'docx', 'pptx', 'xlsx', 'zip'],
    revisionNote:
      'Add focus-trap handling to the confirmation dialog and include updated unit tests.',
    initialChecklist: [
      { id: 'chk-r1', label: 'Refactor form inputs into controlled components', checked: true },
      { id: 'chk-r2', label: 'Verify keyboard focus states across interactive elements', checked: true },
      { id: 'chk-r3', label: 'Bundle source archive cleanly without node_modules', checked: false },
    ],
    initialAttachments: [
      {
        id: 'att-react-03',
        name: 'react_components_submission.zip',
        extension: 'ZIP',
        sizeLabel: '1.8 MB',
        sizeBytes: Math.round(1.8 * 1024 * 1024),
        note: 'Attached to draft',
      },
    ],
    initialResponseText:
      'Implemented reusable Card, Modal, and FormField components with full keyboard accessibility and TypeScript interfaces.',
    initialHistory: [
      {
        id: 'hist-r-draft',
        attemptLabel: 'Draft',
        submittedOn: 'Not submitted',
        filesLabel: 'react_components_submission.zip',
        statusLabel: 'Saved locally',
        statusTone: 'secondary',
        gradeLabel: '—',
      },
    ],
  },
  {
    id: 'ml-project-submission',
    code: 'ASG-410',
    courseId: 'intro-machine-learning',
    courseTitle: 'Introduction to Machine Learning',
    title: 'Machine Learning — Project Submission',
    instructor: 'David Wilson',
    assignedDateLabel: 'Assigned Nov 20, 2026',
    dueDateLabel: 'Due Dec 10, 2026 • 23:59',
    remainingTimeLabel: '4 days, 18 hrs',
    totalMarks: 100,
    maxAttempts: 3,
    initialAttemptsRemaining: 2,
    maxFileSizeMb: 25,
    overview:
      'Evaluate linear and regularized regression models on the housing benchmark dataset, comparing validation RMSE and feature importance.',
    deliverables: [
      'Cleaned notebook or exported evaluation report (PDF)',
      'Cross-validation error table across alpha values',
      'Model bias-variance trade-off commentary',
    ],
    formattingLimits: [
      'Accepted: PDF, ZIP, XLSX',
      'Maximum upload size: 25 MB',
      'Reproducible random seed required',
    ],
    acceptedExtensions: ['pdf', 'doc', 'docx', 'pptx', 'xlsx', 'zip'],
    revisionNote:
      'Please include residual plots for the Ridge regression baseline in Section 2.',
    initialChecklist: [
      { id: 'chk-m1', label: 'Run 5-fold cross-validation across hyperparameters', checked: true },
      { id: 'chk-m2', label: 'Export visual diagnostics to PDF report', checked: false },
      { id: 'chk-m3', label: 'Summarize feature scaling impact below', checked: false },
    ],
    initialAttachments: [
      {
        id: 'att-ml-report',
        name: 'Regression_Analysis_Report.pdf',
        extension: 'PDF',
        sizeLabel: '3.1 MB',
        sizeBytes: Math.round(3.1 * 1024 * 1024),
        note: 'Attached to draft',
      },
    ],
    initialResponseText:
      'Compared OLS, Ridge, and Lasso pipelines with StandardScaler inside scikit-learn folds to prevent data leakage.',
    initialHistory: [
      {
        id: 'hist-ml-1',
        attemptLabel: 'Attempt 1',
        submittedOn: 'Dec 4, 2026 • 16:40',
        filesLabel: 'Regression_Draft_v0.pdf',
        statusLabel: 'Returned for Revision',
        statusTone: 'warning',
        gradeLabel: 'Pending',
      },
    ],
  },
];

export const ASSIGNMENT_LIST = ASSIGNMENT_ITEMS.map((item) => ({
  id: item.id,
  title: `${item.code} — ${item.title}`,
  shortTitle: item.title,
}));

export function resolveAssignment(assignmentId?: string): AssignmentDetail {
  if (!assignmentId) return ASSIGNMENT_ITEMS[0];
  return ASSIGNMENT_ITEMS.find((item) => item.id === assignmentId) || ASSIGNMENT_ITEMS[0];
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function formatFileSizeLabel(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateAttachmentFiles(
  incomingFiles: { name: string; sizeBytes: number }[],
  maxBytes: number = MAX_ASSIGNMENT_FILE_BYTES,
  allowedExtensions: readonly string[] = ALLOWED_ASSIGNMENT_EXTENSIONS
): {
  validAttachments: AssignmentAttachment[];
  errorMessage: string | null;
} {
  const validAttachments: AssignmentAttachment[] = [];
  const rejectedReasons: string[] = [];

  incomingFiles.forEach((file, idx) => {
    const ext = file.name.includes('.') ? file.name.split('.').pop()?.toLowerCase() || '' : '';
    if (!allowedExtensions.includes(ext)) {
      rejectedReasons.push(`"${file.name}" has an unsupported format.`);
      return;
    }
    if (file.sizeBytes > maxBytes) {
      rejectedReasons.push(`"${file.name}" exceeds the ${Math.round(maxBytes / (1024 * 1024))} MB upload limit.`);
      return;
    }
    validAttachments.push({
      id: `att-${Date.now()}-${idx}-${file.name}`,
      name: file.name,
      extension: ext.toUpperCase(),
      sizeLabel: formatFileSizeLabel(file.sizeBytes),
      sizeBytes: file.sizeBytes,
      note: 'Attached to draft',
    });
  });

  return {
    validAttachments,
    errorMessage: rejectedReasons.length > 0 ? rejectedReasons.join(' ') : null,
  };
}

export function computeSubmissionProgress(params: {
  draftSaved: boolean;
  attachedFilesCount: number;
  responseText: string;
  isSubmitted: boolean;
}): AssignmentProgressSummary {
  return {
    draftSaved: params.draftSaved,
    hasFiles: params.attachedFilesCount > 0,
    filesCount: params.attachedFilesCount,
    hasWrittenResponse: params.responseText.trim().length > 0,
    isSubmitted: params.isSubmitted,
  };
}

export function canSubmitAssignment(params: {
  viewState: AssignmentViewState;
  attachedFilesCount: number;
  responseText: string;
  attemptsRemaining: number;
}): { allowed: boolean; reason: string | null } {
  if (params.viewState === 'deadline-passed') {
    return { allowed: false, reason: 'The submission deadline has passed.' };
  }
  if (params.attemptsRemaining <= 0) {
    return { allowed: false, reason: 'No submission attempts remain for this assignment.' };
  }
  if (params.attachedFilesCount === 0 && params.responseText.trim().length === 0) {
    return {
      allowed: false,
      reason: 'Attach at least one file or enter a written response before submitting.',
    };
  }
  return { allowed: true, reason: null };
}
