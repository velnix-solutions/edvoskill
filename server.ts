import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import { GoogleGenAI } from '@google/genai';
import { computeBuilderReadiness, createDefaultCourseDraft } from './src/data/courseBuilderData';
import {
  INITIAL_MANAGED_STUDENTS,
  appendStudentMessageNote,
  applyEnrollmentAction,
} from './src/data/studentManagementData';
import {
  cloneAssessmentDraft,
  validateAssessmentDraft,
} from './src/data/assessmentBuilderData';
import {
  applyManagedAssignmentStatus,
  cloneAssignmentSubmissions,
  cloneManagedAssignments,
  deleteManagedAssignment,
  formatDueLabelFromIso,
  updateSubmissionEvaluation,
} from './src/data/assignmentManagementData';
import {
  applyEvaluationAction,
  cloneEvaluationQueue,
  computeRubricTotals,
} from './src/data/evaluationWorkspaceData';
import { INITIAL_INSTRUCTOR_ANALYTICS_PAYLOAD } from './src/data/instructorAnalyticsData';
import {
  cloneManagedLiveSessions,
  createManagedLiveSession,
  validateScheduleLiveInput,
} from './src/data/liveClassManagementData';
import {
  approveInstitutionRow,
  cloneAdminDashboardPayload,
} from './src/data/adminDashboardData';
import {
  ADMIN_MANAGED_USER_ROLES,
  applyAdminUserMutation,
  applyBulkAdminUserAction,
  cloneAdminManagedUsers,
  createAdminManagedUserRecord,
  validateCreateAdminUserInput,
} from './src/data/userManagementData';
import {
  ADMIN_INSTITUTION_CATEGORIES,
  applyAdminInstitutionMutation,
  applyBulkAdminInstitutionAction,
  cloneAdminManagedInstitutions,
  createAdminManagedInstitutionRecord,
  validateCreateInstitutionInput,
} from './src/data/institutionManagementData';
import {
  ADMIN_PROGRAM_CATEGORIES,
  ADMIN_PROGRAM_LEVELS,
  ADMIN_PROGRAM_MODES,
  addCourseToProgramRecord,
  applyBulkProgramAction,
  applyProgramStatusMutation,
  cloneAdminManagedPrograms,
  createOrUpdateProgramRecord,
  validateCreateProgramInput,
} from './src/data/programManagementData';
import {
  ANALYTICS_EXPORT_FORMATS,
  ANALYTICS_REPORT_TYPES,
  INITIAL_RECENT_EXPORTS,
  buildPlatformAnalyticsAggregateCsv,
  createGeneratedReportRecord,
  resolveFilteredAnalyticsSnapshot,
} from './src/data/platformAnalyticsData';
import {
  cloneAdminPaymentWorkspace,
  submitRefundWorkflow,
} from './src/data/paymentManagementData';
import {
  ADMIN_SUPPORT_CATEGORIES,
  ADMIN_SUPPORT_PRIORITIES,
  SupportActionType,
  appendSupportTicketMessage,
  applySupportTicketAction,
  cloneAdminSupportWorkspace,
  createSupportTicketRecord,
  validateCreateSupportTicketInput,
} from './src/data/supportManagementData';
import {
  PLATFORM_STATUS_OPTIONS,
  SYSTEM_LANGUAGES,
  SYSTEM_TIMEZONES,
  applySystemSettingsUpdate,
  cloneAdminSystemSettings,
} from './src/data/systemSettingsData';
import {
  AUDIT_EXPORT_FORMATS,
  cloneAdminAuditLogsPayload,
  recordAuditExportEvent,
} from './src/data/auditLogsData';
import type {
  AdminAuditExportFormat,
  AdminAuditLogsPayload,
  AdminDashboardPayload,
  AdminInstitutionCategory,
  AdminManagedInstitutionRecord,
  AdminManagedInstitutionStatus,
  AdminManagedProgramRecord,
  AdminManagedUserRecord,
  AdminManagedUserRole,
  AdminManagedUserStatus,
  AdminManagedUserVerification,
  AdminPaymentWorkspacePayload,
  AdminPlatformAvailabilityStatus,
  AdminProgramCategory,
  AdminProgramDeliveryMode,
  AdminProgramLevel,
  AdminProgramStatus,
  AdminSupportTicketCategory,
  AdminSupportTicketPriority,
  AdminSupportWorkspacePayload,
  AdminSystemSettingsConfig,
  AdminSystemSettingsPayload,
  AssessmentBuilderDraft,
  AssignmentSubmissionRecord,
  CourseBuilderDraft,
  CreateAdminInstitutionInput,
  CreateAdminProgramInput,
  CreateAdminUserInput,
  EnrollmentActionKind,
  EvaluationQueueItem,
  EvaluationRubricCriterion,
  ManagedAssignmentRecord,
  ManagedAssignmentStatus,
  ManagedLiveSessionRecord,
  ManagedStudentRecord,
  PlatformAnalyticsDateRange,
  PlatformAnalyticsExportFormat,
  PlatformAnalyticsInstSortBy,
  PlatformAnalyticsReportRecord,
  PlatformAnalyticsReportType,
  PlatformAnalyticsRoleFilter,
  ScheduleLiveSessionInput,
} from './src/types/edvoskill';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral fallback ensures no hardcoded secret exists if SESSION_SECRET is unset
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

type AccountType = 'student' | 'professional' | 'instructor' | 'institution';

interface StoredUser {
  id: string;
  accountType: AccountType;
  fullName: string;
  email: string;
  institutionName?: string;
  orgEmail?: string;
  companyName?: string;
  jobTitle?: string;
  marketingOptIn: boolean;
  passwordHash: string;
  verified: boolean;
  verificationCodeHash: string;
  verificationExpiresAt: number;
  createdAt: string;
  track: string;
  failedAttempts: number;
  lockedUntil: number;
}

const usersByEmail = new Map<string, StoredUser>();
const resetTokensByHash = new Map<string, { email: string; expiresAt: number }>();
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

interface ServerDashboardCourse {
  id: string;
  category: string;
  categoryTone: 'primary' | 'secondary';
  icon: string;
  title: string;
  instructor: string;
  completedLessons: number;
  totalLessons: number;
  nextLesson: string;
  accent: 'primary' | 'secondary';
}

interface ServerDashboardTask {
  id: string;
  title: string;
  course: string;
  dueLabel: string;
  status: 'due-soon' | 'upcoming' | 'overdue' | 'completed';
  actionLabel: string;
  kind: 'assignment' | 'quiz';
}

interface ServerDashboardState {
  courses: ServerDashboardCourse[];
  tasks: ServerDashboardTask[];
  activity: { id: string; icon: string; iconTone: 'secondary' | 'highlight'; title: string; meta: string }[];
  savedCourseIds: string[];
  weeklyGoalHours: number;
  weeklyCompletedHours: number;
  completedCoursesCount: number;
  totalLearningHours: number;
  streakDays: number;
}

const dashboardByUserId = new Map<string, ServerDashboardState>();

interface ServerInstructorDashboardState {
  courses: {
    id: string;
    category: string;
    tone: 'primary' | 'secondary';
    status: 'Published' | 'Draft';
    title: string;
    enrolledCount: number;
    updatedLabel: string;
    primaryActionLabel: string;
    secondaryActionLabel: string;
  }[];
  reviews: {
    id: string;
    studentName: string;
    status: 'Overdue' | 'Pending' | 'Resubmitted' | 'Reviewed';
    detail: string;
    courseTitle: string;
    submittedLabel: string;
  }[];
  pendingAssignmentsCount: number;
  pendingAssessmentsCount: number;
  totalCoursesLabel: string;
  coursesBreakdownLabel: string;
}

const instructorDashboardByUserId = new Map<string, ServerInstructorDashboardState>();

function getOrCreateInstructorDashboard(userId: string): ServerInstructorDashboardState {
  const existing = instructorDashboardByUserId.get(userId);
  if (existing) return existing;
  const seeded: ServerInstructorDashboardState = {
    totalCoursesLabel: '4',
    coursesBreakdownLabel: '3 Published • 1 Draft',
    pendingAssignmentsCount: 4,
    pendingAssessmentsCount: 3,
    courses: [
      {
        id: 'inst-full-stack-web',
        category: 'Web Engineering',
        tone: 'secondary',
        status: 'Published',
        title: 'Full-Stack Web Engineering',
        enrolledCount: 64,
        updatedLabel: 'Updated Dec 4, 2026',
        primaryActionLabel: 'Edit Course',
        secondaryActionLabel: 'Manage Students',
      },
      {
        id: 'inst-ai-agents',
        category: 'Artificial Intelligence',
        tone: 'primary',
        status: 'Published',
        title: 'AI Agents & Prompt Systems',
        enrolledCount: 52,
        updatedLabel: 'Updated Dec 2, 2026',
        primaryActionLabel: 'Edit Course',
        secondaryActionLabel: 'Manage Students',
      },
      {
        id: 'inst-ts-system-design',
        category: 'Software Architecture',
        tone: 'primary',
        status: 'Draft',
        title: 'TypeScript System Design',
        enrolledCount: 0,
        updatedLabel: 'Updated Nov 29, 2026',
        primaryActionLabel: 'Continue Editing',
        secondaryActionLabel: 'View Course',
      },
    ],
    reviews: [
      {
        id: 'rev-maya-lin',
        studentName: 'Maya Lin',
        status: 'Overdue',
        detail: 'REST API Architecture • Full-Stack Web',
        courseTitle: 'Full-Stack Web Engineering',
        submittedLabel: 'Submitted 2 days ago',
      },
      {
        id: 'rev-liam-patel',
        studentName: 'Liam Patel',
        status: 'Pending',
        detail: 'Tool-Calling Quiz • AI Agents',
        courseTitle: 'AI Agents & Prompt Systems',
        submittedLabel: 'Submitted 4 hours ago',
      },
      {
        id: 'rev-alex-johnson',
        studentName: 'Alex Johnson',
        status: 'Resubmitted',
        detail: 'Module 3 Lab • Full-Stack Web',
        courseTitle: 'Full-Stack Web Engineering',
        submittedLabel: 'Resubmitted 1 hour ago',
      },
    ],
  };
  instructorDashboardByUserId.set(userId, seeded);
  return seeded;
}

const courseBuilderDraftsByUser = new Map<string, CourseBuilderDraft>();
const managedLiveSessionsByUser = new Map<string, ManagedLiveSessionRecord[]>();

function getOrCreateManagedLiveSessions(userId: string): ManagedLiveSessionRecord[] {
  const existing = managedLiveSessionsByUser.get(userId);
  if (existing) return existing;
  const seeded = cloneManagedLiveSessions();
  managedLiveSessionsByUser.set(userId, seeded);
  return seeded;
}

const adminDashboardByUser = new Map<string, AdminDashboardPayload>();

function getOrCreateAdminDashboard(userId: string): AdminDashboardPayload {
  const existing = adminDashboardByUser.get(userId);
  if (existing) return existing;
  const seeded = cloneAdminDashboardPayload();
  adminDashboardByUser.set(userId, seeded);
  return seeded;
}

const adminUsersByAdminId = new Map<string, AdminManagedUserRecord[]>();

function getOrCreateAdminUsers(userId: string): AdminManagedUserRecord[] {
  const existing = adminUsersByAdminId.get(userId);
  if (existing) return existing;
  const seeded = cloneAdminManagedUsers();
  adminUsersByAdminId.set(userId, seeded);
  return seeded;
}

const adminInstitutionsByAdminId = new Map<string, AdminManagedInstitutionRecord[]>();

function getOrCreateAdminInstitutions(userId: string): AdminManagedInstitutionRecord[] {
  const existing = adminInstitutionsByAdminId.get(userId);
  if (existing) return existing;
  const seeded = cloneAdminManagedInstitutions();
  adminInstitutionsByAdminId.set(userId, seeded);
  return seeded;
}

const adminAnalyticsExportsByAdminId = new Map<string, PlatformAnalyticsReportRecord[]>();

function getOrCreateAdminAnalyticsExports(userId: string): PlatformAnalyticsReportRecord[] {
  const existing = adminAnalyticsExportsByAdminId.get(userId);
  if (existing) return existing;
  const seeded = INITIAL_RECENT_EXPORTS.map((item) => ({ ...item }));
  adminAnalyticsExportsByAdminId.set(userId, seeded);
  return seeded;
}

const adminProgramsByAdminId = new Map<string, AdminManagedProgramRecord[]>();

function getOrCreateAdminPrograms(userId: string): AdminManagedProgramRecord[] {
  const existing = adminProgramsByAdminId.get(userId);
  if (existing) return existing;
  const seeded = cloneAdminManagedPrograms();
  adminProgramsByAdminId.set(userId, seeded);
  return seeded;
}

const adminPaymentsByAdminId = new Map<string, AdminPaymentWorkspacePayload>();

function getOrCreateAdminPayments(userId: string): AdminPaymentWorkspacePayload {
  const existing = adminPaymentsByAdminId.get(userId);
  if (existing) return existing;
  const seeded = cloneAdminPaymentWorkspace();
  adminPaymentsByAdminId.set(userId, seeded);
  return seeded;
}

const adminSupportByAdminId = new Map<string, AdminSupportWorkspacePayload>();

function getOrCreateAdminSupport(userId: string): AdminSupportWorkspacePayload {
  const existing = adminSupportByAdminId.get(userId);
  if (existing) return existing;
  const seeded = cloneAdminSupportWorkspace();
  adminSupportByAdminId.set(userId, seeded);
  return seeded;
}

const adminSystemSettingsByAdminId = new Map<string, AdminSystemSettingsPayload>();

function getOrCreateAdminSystemSettings(userId: string): AdminSystemSettingsPayload {
  const existing = adminSystemSettingsByAdminId.get(userId);
  if (existing) return existing;
  const seeded = cloneAdminSystemSettings();
  adminSystemSettingsByAdminId.set(userId, seeded);
  return seeded;
}

const adminAuditLogsByAdminId = new Map<string, AdminAuditLogsPayload>();

function getOrCreateAdminAuditLogs(userId: string): AdminAuditLogsPayload {
  const existing = adminAuditLogsByAdminId.get(userId);
  if (existing) return existing;
  const seeded = cloneAdminAuditLogsPayload();
  adminAuditLogsByAdminId.set(userId, seeded);
  return seeded;
}

function getOrCreateCourseBuilderDraft(userId: string, courseId: string): CourseBuilderDraft {
  const cleanCourseId = courseId.trim().slice(0, 80) || 'inst-ts-system-design';
  const key = `${userId}:${cleanCourseId}`;
  const existing = courseBuilderDraftsByUser.get(key);
  if (existing) return existing;

  const dashboard = getOrCreateInstructorDashboard(userId);
  const matchingCourse = dashboard.courses.find((c) => c.id === cleanCourseId);
  const seeded = createDefaultCourseDraft(
    cleanCourseId,
    matchingCourse
      ? {
          title: matchingCourse.title,
          category: matchingCourse.category,
          status: matchingCourse.status,
          tone: matchingCourse.tone,
        }
      : undefined
  );
  courseBuilderDraftsByUser.set(key, seeded);
  return seeded;
}

function syncCourseDraftToInstructorDashboard(userId: string, draft: CourseBuilderDraft) {
  const state = getOrCreateInstructorDashboard(userId);
  const existingIdx = state.courses.findIndex((c) => c.id === draft.id);
  const nextEntry = {
    id: draft.id,
    category: draft.category,
    tone: draft.tone,
    status: draft.status,
    title: draft.title,
    enrolledCount: existingIdx >= 0 ? state.courses[existingIdx].enrolledCount : 0,
    updatedLabel: 'Updated Just now',
    primaryActionLabel: draft.status === 'Published' ? 'Edit Course' : 'Continue Editing',
    secondaryActionLabel: draft.status === 'Published' ? 'Manage Students' : 'View Course',
  };
  if (existingIdx >= 0) {
    state.courses[existingIdx] = nextEntry;
  } else {
    state.courses.unshift(nextEntry);
  }
  const published = state.courses.filter((c) => c.status === 'Published').length + 1;
  const draftCount = state.courses.filter((c) => c.status === 'Draft').length;
  state.totalCoursesLabel = String(published + draftCount);
  state.coursesBreakdownLabel = `${published} Published • ${draftCount} Draft`;
  return state;
}

const managedStudentsByInstructor = new Map<string, ManagedStudentRecord[]>();

function getOrCreateManagedStudents(userId: string): ManagedStudentRecord[] {
  const existing = managedStudentsByInstructor.get(userId);
  if (existing) return existing;
  const seeded = INITIAL_MANAGED_STUDENTS.map((s) => ({
    ...s,
    timeline: s.timeline.map((t) => ({ ...t })),
  }));
  managedStudentsByInstructor.set(userId, seeded);
  return seeded;
}

const assessmentBuilderDraftsByUser = new Map<string, AssessmentBuilderDraft>();

function getOrCreateAssessmentBuilderDraft(userId: string): AssessmentBuilderDraft {
  const existing = assessmentBuilderDraftsByUser.get(userId);
  if (existing) return existing;
  const seeded = cloneAssessmentDraft();
  assessmentBuilderDraftsByUser.set(userId, seeded);
  return seeded;
}

const managedAssignmentsByUser = new Map<string, ManagedAssignmentRecord[]>();
const assignmentSubmissionsByUser = new Map<string, AssignmentSubmissionRecord[]>();

function getOrCreateManagedAssignments(userId: string): ManagedAssignmentRecord[] {
  const existing = managedAssignmentsByUser.get(userId);
  if (existing) return existing;
  const seeded = cloneManagedAssignments();
  managedAssignmentsByUser.set(userId, seeded);
  return seeded;
}

function getOrCreateAssignmentSubmissions(userId: string): AssignmentSubmissionRecord[] {
  const existing = assignmentSubmissionsByUser.get(userId);
  if (existing) return existing;
  const seeded = cloneAssignmentSubmissions();
  assignmentSubmissionsByUser.set(userId, seeded);
  return seeded;
}

const evaluationQueueByUser = new Map<string, EvaluationQueueItem[]>();

function getOrCreateEvaluationQueue(userId: string): EvaluationQueueItem[] {
  const existing = evaluationQueueByUser.get(userId);
  if (existing) return existing;
  const seeded = cloneEvaluationQueue();
  evaluationQueueByUser.set(userId, seeded);
  return seeded;
}

interface ServerLessonNote {
  id: string;
  timestampLabel: string;
  createdAtLabel: string;
  text: string;
}

const notesByUserCourse = new Map<string, ServerLessonNote[]>();

function getNotesForCourse(userId: string, courseId: string): ServerLessonNote[] {
  const key = `${userId}:${courseId}`;
  const existing = notesByUserCourse.get(key);
  if (existing) return existing;
  const seed: ServerLessonNote[] = [
    {
      id: 'note-seed-1',
      timestampLabel: '06:18',
      createdAtLabel: 'Dec 6, 2026',
      text: 'Prefer composition with children props over deeply nested configuration props for layout cards.',
    },
  ];
  notesByUserCourse.set(key, seed);
  return seed;
}

const CATALOG_BY_ID: Record<string, ServerDashboardCourse> = {
  'full-stack-web': {
    id: 'full-stack-web',
    category: 'Web Development',
    categoryTone: 'secondary',
    icon: 'code',
    title: 'Full Stack Web Development',
    instructor: 'Sarah Ahmed',
    completedLessons: 1,
    totalLessons: 25,
    nextLesson: 'Server Actions & Caching',
    accent: 'primary',
  },
  'python-data-science': {
    id: 'python-data-science',
    category: 'Data Science',
    categoryTone: 'primary',
    icon: 'analytics',
    title: 'Python for Data Science',
    instructor: 'Michael Carter',
    completedLessons: 1,
    totalLessons: 19,
    nextLesson: 'DataFrame Joins & Grouping',
    accent: 'secondary',
  },
  'intro-machine-learning': {
    id: 'intro-machine-learning',
    category: 'Artificial Intelligence',
    categoryTone: 'primary',
    icon: 'psychology',
    title: 'Machine Learning Fundamentals',
    instructor: 'David Wilson',
    completedLessons: 1,
    totalLessons: 20,
    nextLesson: 'Linear Regression Intuition',
    accent: 'primary',
  },
  'generative-ai-llms': {
    id: 'generative-ai-llms',
    category: 'Artificial Intelligence',
    categoryTone: 'secondary',
    icon: 'auto_awesome',
    title: 'Generative AI & Large Language Models',
    instructor: 'Dr. Arjun Patel',
    completedLessons: 1,
    totalLessons: 14,
    nextLesson: 'Self-Attention & Tokenization',
    accent: 'primary',
  },
  'ui-ux-fundamentals': {
    id: 'ui-ux-fundamentals',
    category: 'UI/UX Design',
    categoryTone: 'secondary',
    icon: 'palette',
    title: 'UI/UX Design Fundamentals',
    instructor: 'Maya Lin',
    completedLessons: 1,
    totalLessons: 12,
    nextLesson: 'Grid Systems & Optical Balance',
    accent: 'secondary',
  },
  'cloud-computing-aws': {
    id: 'cloud-computing-aws',
    category: 'Cloud Computing',
    categoryTone: 'primary',
    icon: 'cloud',
    title: 'Cloud Computing with AWS',
    instructor: 'Elena Rostova',
    completedLessons: 1,
    totalLessons: 18,
    nextLesson: 'IAM Roles & Network Isolation',
    accent: 'secondary',
  },
  'database-design-postgres': {
    id: 'database-design-postgres',
    category: 'Data Science',
    categoryTone: 'secondary',
    icon: 'database',
    title: 'Database Design & PostgreSQL',
    instructor: 'Omar Hassan',
    completedLessons: 1,
    totalLessons: 10,
    nextLesson: 'B-Tree Indexes & Query Plans',
    accent: 'secondary',
  },
  'cybersecurity-essentials': {
    id: 'cybersecurity-essentials',
    category: 'Cybersecurity',
    categoryTone: 'primary',
    icon: 'verified_user',
    title: 'Cybersecurity Essentials',
    instructor: 'Liam Vance',
    completedLessons: 1,
    totalLessons: 15,
    nextLesson: 'STRIDE Threat Modeling',
    accent: 'primary',
  },
  'python-beginners': {
    id: 'python-beginners',
    category: 'Programming',
    categoryTone: 'primary',
    icon: 'terminal',
    title: 'Python Programming for Beginners',
    instructor: 'Michael Carter',
    completedLessons: 1,
    totalLessons: 16,
    nextLesson: 'Variables, Loops & Clean Functions',
    accent: 'primary',
  },
  'vector-databases-search': {
    id: 'vector-databases-search',
    category: 'Artificial Intelligence',
    categoryTone: 'primary',
    icon: 'hub',
    title: 'Vector Databases & Semantic Search',
    instructor: 'Dr. Arjun Patel',
    completedLessons: 1,
    totalLessons: 11,
    nextLesson: 'Cosine Similarity & HNSW Indexes',
    accent: 'primary',
  },
  'typescript-architecture': {
    id: 'typescript-architecture',
    category: 'Web Development',
    categoryTone: 'secondary',
    icon: 'integration_instructions',
    title: 'TypeScript Architecture Patterns',
    instructor: 'Sarah Ahmed',
    completedLessons: 1,
    totalLessons: 13,
    nextLesson: 'Discriminated Unions & State Machines',
    accent: 'secondary',
  },
  'ai-agent-workflows': {
    id: 'ai-agent-workflows',
    category: 'Artificial Intelligence',
    categoryTone: 'primary',
    icon: 'smart_toy',
    title: 'AI Agent Workflows in Production',
    instructor: 'Dr. Arjun Patel',
    completedLessons: 1,
    totalLessons: 14,
    nextLesson: 'Structured Tool Schemas & Retries',
    accent: 'primary',
  },
  'accessibility-wcag': {
    id: 'accessibility-wcag',
    category: 'UI/UX Design',
    categoryTone: 'secondary',
    icon: 'accessibility_new',
    title: 'Accessibility Engineering (WCAG 2.2)',
    instructor: 'Maya Lin',
    completedLessons: 1,
    totalLessons: 9,
    nextLesson: 'ARIA Landmarks & Focus Management',
    accent: 'secondary',
  },
  'product-strategy-saas': {
    id: 'product-strategy-saas',
    category: 'Business & Management',
    categoryTone: 'primary',
    icon: 'business_center',
    title: 'Product Strategy & SaaS Metrics',
    instructor: 'Claire Bennett',
    completedLessons: 1,
    totalLessons: 10,
    nextLesson: 'North-Star Outcomes & Retention Loops',
    accent: 'primary',
  },
  'go-backend-systems': {
    id: 'go-backend-systems',
    category: 'Programming',
    categoryTone: 'secondary',
    icon: 'terminal',
    title: 'Concurrent Systems in Go',
    instructor: 'Mateo Silva',
    completedLessons: 1,
    totalLessons: 16,
    nextLesson: 'Worker Pools & Graceful Shutdown',
    accent: 'secondary',
  },
  'docker-kubernetes': {
    id: 'docker-kubernetes',
    category: 'Cloud & DevOps',
    categoryTone: 'secondary',
    icon: 'cloud',
    title: 'Docker & Kubernetes Essentials',
    instructor: 'Elena Rostova',
    completedLessons: 1,
    totalLessons: 16,
    nextLesson: 'Container Images & Layer Caching',
    accent: 'secondary',
  },
  'prompt-rag-systems': {
    id: 'prompt-rag-systems',
    category: 'AI Engineering',
    categoryTone: 'primary',
    icon: 'auto_awesome',
    title: 'Prompt Engineering & RAG Systems',
    instructor: 'Dr. Arjun Patel',
    completedLessons: 1,
    totalLessons: 14,
    nextLesson: 'Structured Grounding & Citations',
    accent: 'primary',
  },
  'design-systems-saas': {
    id: 'design-systems-saas',
    category: 'UI/UX Design',
    categoryTone: 'secondary',
    icon: 'palette',
    title: 'Design Systems for SaaS Products',
    instructor: 'Maya Lin',
    completedLessons: 1,
    totalLessons: 12,
    nextLesson: 'Color Tokens & Contrast Scales',
    accent: 'secondary',
  },
  'executive-ai-leadership': {
    id: 'executive-ai-leadership',
    category: 'Business & Management',
    categoryTone: 'primary',
    icon: 'business_center',
    title: 'Executive AI Strategy & Governance',
    instructor: 'Claire Bennett',
    completedLessons: 1,
    totalLessons: 12,
    nextLesson: 'AI Portfolio Prioritization & Governance',
    accent: 'primary',
  },
  'enterprise-mlops-systems': {
    id: 'enterprise-mlops-systems',
    category: 'Artificial Intelligence',
    categoryTone: 'secondary',
    icon: 'hub',
    title: 'Enterprise MLOps & Production Systems',
    instructor: 'Dr. Arjun Patel',
    completedLessons: 1,
    totalLessons: 18,
    nextLesson: 'Model Versioning & Canary Rollouts',
    accent: 'secondary',
  },
};

function getOrCreateDashboard(user: StoredUser): ServerDashboardState {
  const existing = dashboardByUserId.get(user.id);
  if (existing) return existing;

  const initial: ServerDashboardState = {
    courses: [
      {
        id: 'full-stack-web',
        category: 'Web Engineering',
        categoryTone: 'primary',
        icon: 'code',
        title: 'Full Stack Web Development',
        instructor: 'Sarah Ahmed',
        completedLessons: 17,
        totalLessons: 25,
        nextLesson: 'Server Actions & Caching',
        accent: 'primary',
      },
      {
        id: 'python-data-science',
        category: 'Data Science',
        categoryTone: 'secondary',
        icon: 'analytics',
        title: 'Python for Data Science',
        instructor: 'Michael Carter',
        completedLessons: 8,
        totalLessons: 19,
        nextLesson: 'DataFrame Joins & Grouping',
        accent: 'secondary',
      },
      {
        id: 'intro-machine-learning',
        category: 'Artificial Intelligence',
        categoryTone: 'primary',
        icon: 'psychology',
        title: 'Introduction to Machine Learning',
        instructor: 'David Wilson',
        completedLessons: 5,
        totalLessons: 20,
        nextLesson: 'Linear Regression Intuition',
        accent: 'primary',
      },
    ],
    tasks: [
      {
        id: 'react-assignment-03',
        title: 'React Fundamentals — Assignment 03',
        course: 'Full Stack Web Development',
        dueLabel: 'Due Tomorrow, 11:59 PM',
        status: 'due-soon',
        actionLabel: 'View Assignment',
        kind: 'assignment',
      },
      {
        id: 'python-weekly-quiz',
        title: 'Python for Data Science — Weekly Quiz',
        course: 'Python for Data Science',
        dueLabel: 'Fri, 5:00 PM',
        status: 'upcoming',
        actionLabel: 'Start Quiz',
        kind: 'quiz',
      },
      {
        id: 'ml-project-submission',
        title: 'Machine Learning — Project Submission',
        course: 'Introduction to Machine Learning',
        dueLabel: 'Was due Yesterday',
        status: 'overdue',
        actionLabel: 'View Assignment',
        kind: 'assignment',
      },
    ],
    activity: [
      {
        id: 'act-1',
        icon: 'check_circle',
        iconTone: 'secondary',
        title: 'Completed lesson: State Management',
        meta: 'Full Stack Web · 2 hours ago',
      },
      {
        id: 'act-2',
        icon: 'assignment_turned_in',
        iconTone: 'highlight',
        title: 'Submitted NumPy Arrays Lab',
        meta: 'Python for Data Science · Yesterday',
      },
      {
        id: 'act-3',
        icon: 'workspace_premium',
        iconTone: 'secondary',
        title: 'Earned JavaScript Foundations Certificate',
        meta: '3 days ago',
      },
    ],
    savedCourseIds: [],
    weeklyGoalHours: 5.0,
    weeklyCompletedHours: 3.8,
    completedCoursesCount: 4,
    totalLearningHours: 38.5,
    streakDays: user.verified ? 12 : 1,
  };

  dashboardByUserId.set(user.id, initial);
  return initial;
}

function rateLimitAuth(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const maxAttempts = 30;
  const entry = rateLimitMap.get(ip);

  if (!entry || entry.resetAt <= now) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    next();
    return;
  }

  if (entry.count >= maxAttempts) {
    res.status(429).json({
      error: 'Too many authentication attempts. Please wait a minute and try again.',
    });
    return;
  }

  entry.count += 1;
  next();
}

const aiRateLimitMap = new Map<string, { count: number; resetAt: number }>();

function rateLimitAiChat(req: Request, res: Response, next: NextFunction): void {
  const ip = req.ip || 'unknown';
  const now = Date.now();
  const windowMs = 60_000;
  const maxRequests = 20;
  const entry = aiRateLimitMap.get(ip);

  if (!entry || entry.resetAt <= now) {
    aiRateLimitMap.set(ip, { count: 1, resetAt: now + windowMs });
    next();
    return;
  }

  if (entry.count >= maxRequests) {
    res.status(429).json({
      error: 'Too many AI assistant requests. Please wait a moment and try again.',
      code: 'RATE_LIMITED',
    });
    return;
  }

  entry.count += 1;
  next();
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function hashCode(code: string): string {
  return crypto.createHmac('sha256', SESSION_SECRET).update(code).digest('hex');
}

function generateVerificationCode(): string {
  const num = crypto.randomInt(100000, 999999);
  return String(num);
}

function signToken(payload: { sub: string; email: string; role: AccountType }): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24; // 24h
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string): { sub: string; email: string; role: AccountType; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(body).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as {
      sub: string;
      email: string;
      role: AccountType;
      exp: number;
    };
    if (!decoded.exp || decoded.exp < Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

function toPublicUser(user: StoredUser) {
  return {
    id: user.id,
    name: user.fullName,
    email: user.email,
    role: user.accountType,
    institutionName: user.institutionName,
    companyName: user.companyName,
    jobTitle: user.jobTitle,
    track: user.track,
    verified: user.verified,
    streakDays: user.verified ? 12 : 0,
  };
}

function resolveDefaultTrack(
  accountType: AccountType,
  options?: { institutionName?: string; companyName?: string; jobTitle?: string }
): string {
  if (accountType === 'institution') {
    return options?.institutionName
      ? `${options.institutionName} · Campus Workspace`
      : 'Institution Governance Track';
  }
  if (accountType === 'instructor') {
    return 'Instructor Cohort Workspace';
  }
  if (accountType === 'professional') {
    if (options?.jobTitle && options?.companyName) {
      return `${options.jobTitle} · ${options.companyName}`;
    }
    if (options?.jobTitle) {
      return `${options.jobTitle} · Professional Track`;
    }
    if (options?.companyName) {
      return `${options.companyName} · Professional Upskilling`;
    }
    return 'Career & Executive Upskilling Track';
  }
  return 'Fall Semester · Computer Science Track';
}

function validatePasswordComplexity(pw: string): boolean {
  return (
    pw.length >= 8 &&
    pw.length <= 128 &&
    /[A-Z]/.test(pw) &&
    /[0-9]/.test(pw) &&
    /[^A-Za-z0-9]/.test(pw)
  );
}

function validateResetPasswordComplexity(pw: string): boolean {
  return (
    pw.length >= 12 &&
    pw.length <= 128 &&
    /[A-Z]/.test(pw) &&
    /[a-z]/.test(pw) &&
    /[0-9]/.test(pw) &&
    /[^A-Za-z0-9]/.test(pw)
  );
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '64kb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  // Register account
  app.post('/api/auth/register', rateLimitAuth, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const accountType = typeof body.accountType === 'string' ? body.accountType : '';
    const fullName = typeof body.fullName === 'string' ? body.fullName.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const institutionName =
      typeof body.institutionName === 'string' ? body.institutionName.trim() : undefined;
    const orgEmail = typeof body.orgEmail === 'string' ? body.orgEmail.trim().toLowerCase() : undefined;
    const companyName = typeof body.companyName === 'string' ? body.companyName.trim().slice(0, 100) : undefined;
    const jobTitle = typeof body.jobTitle === 'string' ? body.jobTitle.trim().slice(0, 100) : undefined;
    const password = typeof body.password === 'string' ? body.password : '';
    const termsAccepted = body.termsAccepted === true;
    const marketingOptIn = body.marketingOptIn === true;

    if (!['student', 'professional', 'instructor', 'institution'].includes(accountType)) {
      res.status(400).json({ error: 'Invalid account type selected.' });
      return;
    }

    if (fullName.length < 2 || fullName.length > 100) {
      res.status(400).json({ error: 'Full name must be between 2 and 100 characters.' });
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }

    if (accountType === 'institution' && (!institutionName || institutionName.length < 2)) {
      res.status(400).json({ error: 'Institution name is required for institution accounts.' });
      return;
    }

    if (orgEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(orgEmail)) {
      res.status(400).json({ error: 'Organization email format is invalid.' });
      return;
    }

    if (!validatePasswordComplexity(password)) {
      res.status(400).json({
        error: 'Password must be at least 8 characters and include uppercase, number, and special character.',
      });
      return;
    }

    if (!termsAccepted) {
      res.status(400).json({ error: 'You must accept the Terms of Service and Privacy Policy.' });
      return;
    }

    if (usersByEmail.has(email)) {
      res.status(409).json({
        error: 'An account with this email already exists. Please log in instead.',
      });
      return;
    }

    const verificationCode = generateVerificationCode();
    const typedRole = accountType as AccountType;

    const user: StoredUser = {
      id: crypto.randomUUID(),
      accountType: typedRole,
      fullName,
      email,
      institutionName: typedRole === 'institution' ? institutionName : undefined,
      orgEmail: typedRole === 'institution' && orgEmail ? orgEmail : undefined,
      companyName: typedRole === 'professional' && companyName ? companyName : undefined,
      jobTitle: typedRole === 'professional' && jobTitle ? jobTitle : undefined,
      marketingOptIn,
      passwordHash: hashPassword(password),
      verified: false,
      verificationCodeHash: hashCode(verificationCode),
      verificationExpiresAt: Date.now() + 15 * 60 * 1000,
      createdAt: new Date().toISOString(),
      track: resolveDefaultTrack(typedRole, { institutionName, companyName, jobTitle }),
      failedAttempts: 0,
      lockedUntil: 0,
    };

    usersByEmail.set(email, user);

    res.status(201).json({
      message: 'Account created. Verification code sent.',
      email: user.email,
      accountType: user.accountType,
      // Returned in preview environment when no external SMTP mailer is configured
      previewVerificationCode: !IS_PROD ? verificationCode : undefined,
    });
  });

  // Verify email OTP
  app.post('/api/auth/verify-email', rateLimitAuth, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const code = typeof body.code === 'string' ? body.code.trim() : '';

    if (!email || !/^\d{6}$/.test(code)) {
      res.status(400).json({ error: 'Enter a valid 6-digit verification code.' });
      return;
    }

    const user = usersByEmail.get(email);
    if (!user) {
      res.status(404).json({ error: 'Account not found for this email.' });
      return;
    }

    if (Date.now() > user.verificationExpiresAt) {
      res.status(410).json({ error: 'Verification code expired. Request a new code.' });
      return;
    }

    const candidateHash = Buffer.from(hashCode(code), 'hex');
    const storedHash = Buffer.from(user.verificationCodeHash, 'hex');
    if (candidateHash.length !== storedHash.length || !crypto.timingSafeEqual(candidateHash, storedHash)) {
      res.status(401).json({ error: 'Invalid verification code. Please check and try again.' });
      return;
    }

    user.verified = true;
    const token = signToken({ sub: user.id, email: user.email, role: user.accountType });

    res.json({
      token,
      user: toPublicUser(user),
    });
  });

  // Resend verification code
  app.post('/api/auth/resend-verification', rateLimitAuth, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const user = usersByEmail.get(email);

    if (!user) {
      res.status(404).json({ error: 'Account not found for this email.' });
      return;
    }

    const newCode = generateVerificationCode();
    user.verificationCodeHash = hashCode(newCode);
    user.verificationExpiresAt = Date.now() + 15 * 60 * 1000;

    res.json({
      message: 'A new verification code has been issued.',
      previewVerificationCode: !IS_PROD ? newCode : undefined,
    });
  });

  // Login
  app.post('/api/auth/login', rateLimitAuth, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const rememberMe = body.rememberMe === true;

    if (!email || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const user = usersByEmail.get(email);
    if (user && user.lockedUntil > Date.now()) {
      res.status(423).json({
        error: 'Too many sign-in attempts. Please try again later or reset your password.',
      });
      return;
    }

    if (!user || !verifyPassword(password, user.passwordHash)) {
      if (user) {
        user.failedAttempts += 1;
        if (user.failedAttempts >= 5) {
          user.lockedUntil = Date.now() + 5 * 60 * 1000;
        }
      }
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    user.failedAttempts = 0;
    user.lockedUntil = 0;

    if (!user.verified) {
      const code = generateVerificationCode();
      user.verificationCodeHash = hashCode(code);
      user.verificationExpiresAt = Date.now() + 15 * 60 * 1000;
      res.status(403).json({
        error: 'Please verify your email address before logging in.',
        verificationRequired: true,
        email: user.email,
        previewVerificationCode: !IS_PROD ? code : undefined,
      });
      return;
    }

    const ttlMs = rememberMe ? 1000 * 60 * 60 * 24 * 7 : 1000 * 60 * 60 * 24;
    const exp = Date.now() + ttlMs;
    const bodyB64 = Buffer.from(
      JSON.stringify({ sub: user.id, email: user.email, role: user.accountType, exp })
    ).toString('base64url');
    const sig = crypto.createHmac('sha256', SESSION_SECRET).update(bodyB64).digest('base64url');
    const token = `${bodyB64}.${sig}`;

    res.json({
      token,
      user: toPublicUser(user),
    });
  });

  // Password reset request
  app.post('/api/auth/forgot-password', rateLimitAuth, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const user = usersByEmail.get(email);
    let previewResetToken: string | undefined;

    if (user) {
      // Remove any existing active reset tokens for this user before issuing a fresh one
      for (const [tokenHash, entry] of resetTokensByHash.entries()) {
        if (entry.email === email || entry.expiresAt <= Date.now()) {
          resetTokensByHash.delete(tokenHash);
        }
      }

      const rawToken = crypto.randomBytes(32).toString('base64url');
      resetTokensByHash.set(hashCode(rawToken), {
        email,
        expiresAt: Date.now() + 15 * 60 * 1000,
      });

      if (!IS_PROD) {
        previewResetToken = rawToken;
      }
    }

    res.json({
      message: `If an account exists for ${email}, password reset instructions have been sent.`,
      previewResetToken,
    });
  });

  // Validate password reset token
  app.get('/api/auth/reset-password/validate', rateLimitAuth, (req, res) => {
    const rawToken = typeof req.query.token === 'string' ? req.query.token.trim() : '';
    if (!rawToken) {
      res.status(400).json({ error: 'Reset token is missing.', code: 'TOKEN_INVALID' });
      return;
    }

    const tokenHash = hashCode(rawToken);
    const entry = resetTokensByHash.get(tokenHash);
    if (!entry) {
      res.status(410).json({ error: 'This password reset link is invalid or has already been used.', code: 'TOKEN_INVALID' });
      return;
    }
    if (Date.now() > entry.expiresAt) {
      resetTokensByHash.delete(tokenHash);
      res.status(410).json({ error: 'This password reset link has expired.', code: 'TOKEN_EXPIRED' });
      return;
    }

    res.json({ valid: true });
  });

  // Complete password reset
  app.post('/api/auth/reset-password', rateLimitAuth, (req, res) => {
    const body = req.body as Record<string, unknown>;
    const rawToken = typeof body.token === 'string' ? body.token.trim() : '';
    const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';

    if (!rawToken) {
      res.status(400).json({ error: 'This password reset link is invalid or has expired.', code: 'TOKEN_INVALID' });
      return;
    }

    const tokenHash = hashCode(rawToken);
    const entry = resetTokensByHash.get(tokenHash);
    if (!entry || Date.now() > entry.expiresAt) {
      if (entry) resetTokensByHash.delete(tokenHash);
      res.status(410).json({ error: 'This password reset link is invalid or has expired.', code: 'TOKEN_EXPIRED' });
      return;
    }

    if (!validateResetPasswordComplexity(newPassword)) {
      res.status(400).json({
        error:
          'Password must be at least 12 characters and include uppercase, lowercase, number, and special character.',
        code: 'PASSWORD_POLICY',
      });
      return;
    }

    const user = usersByEmail.get(entry.email);
    if (!user) {
      resetTokensByHash.delete(tokenHash);
      res.status(410).json({ error: 'This password reset link is invalid or has expired.', code: 'TOKEN_INVALID' });
      return;
    }

    if (verifyPassword(newPassword, user.passwordHash)) {
      res.status(400).json({
        error: 'Please choose a new password that is different from your previous password.',
        code: 'PASSWORD_REUSE',
      });
      return;
    }

    user.passwordHash = hashPassword(newPassword);
    user.failedAttempts = 0;
    user.lockedUntil = 0;
    resetTokensByHash.delete(tokenHash);

    res.json({
      message: 'Your password has been updated successfully.',
    });
  });

  // Authenticated session check
  app.get('/api/auth/me', (req, res) => {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }

    const decoded = verifyToken(token);
    if (!decoded) {
      res.status(401).json({ error: 'Session expired or invalid.' });
      return;
    }

    const user = usersByEmail.get(decoded.email);
    if (!user) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }

    res.json({ user: toPublicUser(user) });
  });

  function authenticateUser(req: Request, res: Response): StoredUser | null {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      res.status(401).json({ error: 'Authentication required.' });
      return null;
    }
    const decoded = verifyToken(token);
    if (!decoded) {
      res.status(401).json({ error: 'Session expired or invalid.' });
      return null;
    }
    const user = usersByEmail.get(decoded.email);
    if (!user) {
      res.status(401).json({ error: 'Account not found.' });
      return null;
    }
    return user;
  }

  // Authenticated Student Dashboard state
  app.get('/api/dashboard', (req, res) => {
    const user = authenticateUser(req, res);
    if (!user) return;
    res.json({ dashboard: getOrCreateDashboard(user) });
  });

  app.patch('/api/dashboard/goal', (req, res) => {
    const user = authenticateUser(req, res);
    if (!user) return;
    const body = req.body as Record<string, unknown>;
    const goal = typeof body.weeklyGoalHours === 'number' ? body.weeklyGoalHours : Number.NaN;
    if (!Number.isFinite(goal) || goal < 1 || goal > 40) {
      res.status(400).json({ error: 'Weekly learning goal must be between 1 and 40 hours.' });
      return;
    }
    const state = getOrCreateDashboard(user);
    state.weeklyGoalHours = Math.round(goal * 10) / 10;
    res.json({ dashboard: state });
  });

  app.post('/api/dashboard/tasks/:taskId/complete', (req, res) => {
    const user = authenticateUser(req, res);
    if (!user) return;
    const taskId = typeof req.params.taskId === 'string' ? req.params.taskId.trim() : '';
    const state = getOrCreateDashboard(user);
    const task = state.tasks.find((item) => item.id === taskId);
    if (!task) {
      res.status(404).json({ error: 'Task not found.' });
      return;
    }
    if (task.status !== 'completed') {
      task.status = 'completed';
      task.actionLabel = 'Completed';
      state.weeklyCompletedHours = Math.round((state.weeklyCompletedHours + 0.5) * 10) / 10;
      state.totalLearningHours = Math.round((state.totalLearningHours + 0.5) * 10) / 10;
      state.activity.unshift({
        id: crypto.randomUUID(),
        icon: 'assignment_turned_in',
        iconTone: 'secondary',
        title: `Completed: ${task.title}`,
        meta: `${task.course} · Just now`,
      });
    }
    res.json({ dashboard: state });
  });

  app.post('/api/dashboard/courses/:courseId/advance', (req, res) => {
    const user = authenticateUser(req, res);
    if (!user) return;
    const courseId = typeof req.params.courseId === 'string' ? req.params.courseId.trim() : '';
    const state = getOrCreateDashboard(user);
    const course = state.courses.find((item) => item.id === courseId);
    if (!course) {
      res.status(404).json({ error: 'Course not found.' });
      return;
    }
    if (course.completedLessons < course.totalLessons) {
      course.completedLessons += 1;
      state.weeklyCompletedHours = Math.round((state.weeklyCompletedHours + 0.5) * 10) / 10;
      state.totalLearningHours = Math.round((state.totalLearningHours + 0.5) * 10) / 10;
      if (course.completedLessons === course.totalLessons) {
        state.completedCoursesCount += 1;
      }
      state.activity.unshift({
        id: crypto.randomUUID(),
        icon: 'check_circle',
        iconTone: 'secondary',
        title: `Completed lesson in ${course.title}`,
        meta: `${course.completedLessons}/${course.totalLessons} lessons · Just now`,
      });
    }
    res.json({ dashboard: state });
  });

  app.post('/api/dashboard/enroll', (req, res) => {
    const user = authenticateUser(req, res);
    if (!user) return;
    const body = req.body as Record<string, unknown>;
    const courseId = typeof body.courseId === 'string' ? body.courseId.trim() : '';
    const template = Object.prototype.hasOwnProperty.call(CATALOG_BY_ID, courseId)
      ? CATALOG_BY_ID[courseId]
      : undefined;
    if (!template) {
      res.status(400).json({ error: 'Invalid course selection.' });
      return;
    }
    const state = getOrCreateDashboard(user);
    if (!state.courses.some((c) => c.id === courseId)) {
      state.courses.unshift({ ...template });
      state.activity.unshift({
        id: crypto.randomUUID(),
        icon: 'menu_book',
        iconTone: 'highlight',
        title: `Enrolled in ${template.title}`,
        meta: `${template.category} · Just now`,
      });
    }
    res.json({ dashboard: state });
  });

  app.get('/api/courses/summary', (_req, res) => {
    const items = Object.values(CATALOG_BY_ID).map((c) => ({
      id: c.id,
      title: c.title,
      category: c.category,
      instructor: c.instructor,
      totalLessons: c.totalLessons,
    }));
    res.json({ courses: items, totalPublished: items.length });
  });

  app.post('/api/courses/:courseId/bookmark', (req, res) => {
    const user = authenticateUser(req, res);
    if (!user) return;
    const courseId = typeof req.params.courseId === 'string' ? req.params.courseId.trim() : '';
    if (!Object.prototype.hasOwnProperty.call(CATALOG_BY_ID, courseId)) {
      res.status(400).json({ error: 'Invalid course selection.' });
      return;
    }
    const state = getOrCreateDashboard(user);
    const exists = state.savedCourseIds.includes(courseId);
    state.savedCourseIds = exists
      ? state.savedCourseIds.filter((id) => id !== courseId)
      : [...state.savedCourseIds, courseId];
    res.json({ savedCourseIds: state.savedCourseIds, saved: !exists });
  });

  app.get('/api/learn/:courseId/notes', (req, res) => {
    const user = authenticateUser(req, res);
    if (!user) return;
    const courseId = typeof req.params.courseId === 'string' ? req.params.courseId.trim() : '';
    if (!Object.prototype.hasOwnProperty.call(CATALOG_BY_ID, courseId)) {
      res.status(400).json({ error: 'Invalid course selection.' });
      return;
    }
    res.json({ notes: getNotesForCourse(user.id, courseId) });
  });

  app.post('/api/learn/:courseId/notes', (req, res) => {
    const user = authenticateUser(req, res);
    if (!user) return;
    const courseId = typeof req.params.courseId === 'string' ? req.params.courseId.trim() : '';
    if (!Object.prototype.hasOwnProperty.call(CATALOG_BY_ID, courseId)) {
      res.status(400).json({ error: 'Invalid course selection.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    const timestampLabel =
      typeof body.timestampLabel === 'string' ? body.timestampLabel.trim().slice(0, 24) : '00:00';
    if (text.length < 1 || text.length > 2000) {
      res.status(400).json({ error: 'Note text must be between 1 and 2000 characters.' });
      return;
    }
    const notes = getNotesForCourse(user.id, courseId);
    const created: ServerLessonNote = {
      id: crypto.randomUUID(),
      timestampLabel: timestampLabel || '00:00',
      createdAtLabel: 'Just now',
      text,
    };
    notes.unshift(created);
    res.status(201).json({ notes });
  });

  app.patch('/api/learn/:courseId/notes/:noteId', (req, res) => {
    const user = authenticateUser(req, res);
    if (!user) return;
    const courseId = typeof req.params.courseId === 'string' ? req.params.courseId.trim() : '';
    const noteId = typeof req.params.noteId === 'string' ? req.params.noteId.trim() : '';
    if (!Object.prototype.hasOwnProperty.call(CATALOG_BY_ID, courseId)) {
      res.status(400).json({ error: 'Invalid course selection.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const text = typeof body.text === 'string' ? body.text.trim() : '';
    if (text.length < 1 || text.length > 2000) {
      res.status(400).json({ error: 'Note text must be between 1 and 2000 characters.' });
      return;
    }
    const notes = getNotesForCourse(user.id, courseId);
    const target = notes.find((n) => n.id === noteId);
    if (!target) {
      res.status(404).json({ error: 'Note not found.' });
      return;
    }
    target.text = text;
    res.json({ notes });
  });

  app.delete('/api/learn/:courseId/notes/:noteId', (req, res) => {
    const user = authenticateUser(req, res);
    if (!user) return;
    const courseId = typeof req.params.courseId === 'string' ? req.params.courseId.trim() : '';
    const noteId = typeof req.params.noteId === 'string' ? req.params.noteId.trim() : '';
    if (!Object.prototype.hasOwnProperty.call(CATALOG_BY_ID, courseId)) {
      res.status(400).json({ error: 'Invalid course selection.' });
      return;
    }
    const key = `${user.id}:${courseId}`;
    const notes = getNotesForCourse(user.id, courseId);
    const next = notes.filter((n) => n.id !== noteId);
    notesByUserCourse.set(key, next);
    res.json({ notes: next });
  });

  // Record assessment submission in authenticated student dashboard
  app.post('/api/assessments/:quizId/submit', (req, res) => {
    const user = authenticateUser(req, res);
    if (!user) return;
    const quizId = typeof req.params.quizId === 'string' ? req.params.quizId.trim().slice(0, 80) : '';
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const earnedMarks = typeof body.earnedMarks === 'number' && Number.isFinite(body.earnedMarks) ? body.earnedMarks : 0;
    const totalMarks = typeof body.totalMarks === 'number' && Number.isFinite(body.totalMarks) && body.totalMarks > 0 ? body.totalMarks : 30;

    const state = getOrCreateDashboard(user);
    const matchingTask = state.tasks.find((t) => t.id === quizId);
    if (matchingTask && matchingTask.status !== 'completed') {
      matchingTask.status = 'completed';
      matchingTask.actionLabel = 'Completed';
    }
    state.weeklyCompletedHours = Math.round((state.weeklyCompletedHours + 0.5) * 10) / 10;
    state.totalLearningHours = Math.round((state.totalLearningHours + 0.5) * 10) / 10;
    state.activity.unshift({
      id: crypto.randomUUID(),
      icon: 'fact_check',
      iconTone: 'secondary',
      title: `Submitted assessment: ${quizId.replace(/-/g, ' ')}`,
      meta: `${earnedMarks}/${totalMarks} marks · Just now`,
    });

    res.json({
      submitted: true,
      earnedMarks,
      totalMarks,
      dashboard: state,
    });
  });

  // Record assignment submission in authenticated student dashboard
  app.post('/api/assignments/:assignmentId/submit', (req, res) => {
    const user = authenticateUser(req, res);
    if (!user) return;
    const assignmentId =
      typeof req.params.assignmentId === 'string' ? req.params.assignmentId.trim().slice(0, 80) : '';
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const assignmentTitle =
      typeof body.assignmentTitle === 'string' && body.assignmentTitle.trim()
        ? body.assignmentTitle.trim().slice(0, 120)
        : assignmentId.replace(/-/g, ' ');
    const referenceId =
      typeof body.referenceId === 'string' && body.referenceId.trim()
        ? body.referenceId.trim().slice(0, 40)
        : 'SUB-2026-8841';

    const state = getOrCreateDashboard(user);
    const matchingTask = state.tasks.find((t) => t.id === assignmentId);
    if (matchingTask && matchingTask.status !== 'completed') {
      matchingTask.status = 'completed';
      matchingTask.actionLabel = 'Completed';
    }
    state.weeklyCompletedHours = Math.round((state.weeklyCompletedHours + 1) * 10) / 10;
    state.totalLearningHours = Math.round((state.totalLearningHours + 1) * 10) / 10;
    state.activity.unshift({
      id: crypto.randomUUID(),
      icon: 'assignment_turned_in',
      iconTone: 'highlight',
      title: `Submitted assignment: ${assignmentTitle}`,
      meta: `Ref ${referenceId} · Just now`,
    });

    res.json({
      submitted: true,
      referenceId,
      dashboard: state,
    });
  });

  function authenticateInstructor(req: Request, res: Response): StoredUser | null {
    const user = authenticateUser(req, res);
    if (!user) return null;
    if (user.accountType !== 'instructor') {
      res.status(403).json({
        error: 'Instructor account required to access instructor workspace.',
        code: 'INSTRUCTOR_ROLE_REQUIRED',
      });
      return null;
    }
    return user;
  }

  function authenticateAdmin(req: Request, res: Response): StoredUser | null {
    const user = authenticateUser(req, res);
    if (!user) return null;
    if (user.accountType !== 'institution') {
      res.status(403).json({
        error: 'Institution administrator account required to access admin dashboard.',
        code: 'ADMIN_ROLE_REQUIRED',
      });
      return null;
    }
    return user;
  }

  // Role-gated Instructor Dashboard routes
  app.get('/api/instructor/dashboard', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    res.json({ dashboard: getOrCreateInstructorDashboard(user.id) });
  });

  app.post('/api/instructor/reviews/:reviewId/complete', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    const reviewId =
      typeof req.params.reviewId === 'string' ? req.params.reviewId.trim().slice(0, 80) : '';
    const state = getOrCreateInstructorDashboard(user.id);
    const target = state.reviews.find((r) => r.id === reviewId);
    if (!target) {
      res.status(404).json({ error: 'Submission review item not found.' });
      return;
    }
    if (target.status !== 'Reviewed') {
      target.status = 'Reviewed';
      if (state.pendingAssignmentsCount > 0) {
        state.pendingAssignmentsCount -= 1;
      }
    }
    res.json({ dashboard: state });
  });

  app.post('/api/instructor/courses', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 120) : '';
    const category = typeof body.category === 'string' ? body.category.trim().slice(0, 60) : '';
    if (title.length < 3 || category.length < 2) {
      res.status(400).json({ error: 'Course title and category are required.' });
      return;
    }
    const state = getOrCreateInstructorDashboard(user.id);
    state.courses.unshift({
      id: `inst-${crypto.randomUUID().slice(0, 8)}`,
      category,
      tone: 'primary',
      status: 'Draft',
      title,
      enrolledCount: 0,
      updatedLabel: 'Updated Just now',
      primaryActionLabel: 'Continue Editing',
      secondaryActionLabel: 'View Course',
    });
    const published = state.courses.filter((c) => c.status === 'Published').length + 1;
    const draft = state.courses.filter((c) => c.status === 'Draft').length;
    state.totalCoursesLabel = String(published + draft);
    state.coursesBreakdownLabel = `${published} Published • ${draft} Draft`;
    res.status(201).json({ dashboard: state });
  });

  app.get('/api/instructor/course-builder/:courseId', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    const courseId =
      typeof req.params.courseId === 'string' ? req.params.courseId : 'inst-ts-system-design';
    const draft = getOrCreateCourseBuilderDraft(user.id, courseId);
    res.json({ draft });
  });

  app.put('/api/instructor/course-builder/:courseId', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    const courseId =
      typeof req.params.courseId === 'string'
        ? req.params.courseId.trim().slice(0, 80)
        : 'inst-ts-system-design';
    const current = getOrCreateCourseBuilderDraft(user.id, courseId);
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawDraft =
      body.draft && typeof body.draft === 'object'
        ? (body.draft as Record<string, unknown>)
        : body;

    const title =
      typeof rawDraft.title === 'string' ? rawDraft.title.trim().slice(0, 120) : current.title;
    if (title.length < 3) {
      res.status(400).json({ error: 'Course title must be at least 3 characters.' });
      return;
    }

    const levelCandidate = rawDraft.level;
    const level =
      levelCandidate === 'Beginner' ||
      levelCandidate === 'Intermediate' ||
      levelCandidate === 'Advanced' ||
      levelCandidate === 'Professional'
        ? levelCandidate
        : current.level;

    const updated: CourseBuilderDraft = {
      ...current,
      title,
      shortDescription:
        typeof rawDraft.shortDescription === 'string'
          ? rawDraft.shortDescription.trim().slice(0, 400)
          : current.shortDescription,
      category:
        typeof rawDraft.category === 'string' && rawDraft.category.trim().length > 0
          ? rawDraft.category.trim().slice(0, 60)
          : current.category,
      level,
      objectives:
        typeof rawDraft.objectives === 'string'
          ? rawDraft.objectives.trim().slice(0, 1000)
          : current.objectives,
      tone: rawDraft.tone === 'secondary' ? 'secondary' : current.tone,
      modules: Array.isArray(rawDraft.modules)
        ? (rawDraft.modules as CourseBuilderDraft['modules'])
        : current.modules,
      resources: Array.isArray(rawDraft.resources)
        ? (rawDraft.resources as CourseBuilderDraft['resources'])
        : current.resources,
      assessments: Array.isArray(rawDraft.assessments)
        ? (rawDraft.assessments as CourseBuilderDraft['assessments'])
        : current.assessments,
      enrollmentType: rawDraft.enrollmentType === 'paid' ? 'paid' : 'free',
      enrollmentAvailability:
        rawDraft.enrollmentAvailability === 'Restricted Enrollment'
          ? 'Restricted Enrollment'
          : 'Open Enrollment',
      priceUsd:
        typeof rawDraft.priceUsd === 'number' && Number.isFinite(rawDraft.priceUsd)
          ? Math.max(0, Math.min(5000, Math.round(rawDraft.priceUsd)))
          : current.priceUsd,
      maxCapacity:
        typeof rawDraft.maxCapacity === 'string'
          ? rawDraft.maxCapacity.trim().slice(0, 12)
          : current.maxCapacity,
      certificateEligible:
        typeof rawDraft.certificateEligible === 'boolean'
          ? rawDraft.certificateEligible
          : current.certificateEligible,
      discussionsEnabled:
        typeof rawDraft.discussionsEnabled === 'boolean'
          ? rawDraft.discussionsEnabled
          : current.discussionsEnabled,
      cohortPacingReminders:
        typeof rawDraft.cohortPacingReminders === 'boolean'
          ? rawDraft.cohortPacingReminders
          : current.cohortPacingReminders,
      updatedLabel: 'All changes saved • Just now',
    };

    courseBuilderDraftsByUser.set(`${user.id}:${updated.id}`, updated);
    const dashboard = syncCourseDraftToInstructorDashboard(user.id, updated);
    res.json({ draft: updated, dashboard });
  });

  app.post('/api/instructor/course-builder/:courseId/publish', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    const courseId =
      typeof req.params.courseId === 'string'
        ? req.params.courseId.trim().slice(0, 80)
        : 'inst-ts-system-design';
    const current = getOrCreateCourseBuilderDraft(user.id, courseId);
    const readiness = computeBuilderReadiness(current);
    if (!readiness.canPublish) {
      res.status(400).json({
        error: 'Complete course info, at least one module with a lesson, and valid pricing before publishing.',
      });
      return;
    }
    const publishedDraft: CourseBuilderDraft = {
      ...current,
      status: 'Published',
      updatedLabel: 'Published • Just now',
    };
    courseBuilderDraftsByUser.set(`${user.id}:${publishedDraft.id}`, publishedDraft);
    const dashboard = syncCourseDraftToInstructorDashboard(user.id, publishedDraft);
    res.json({ draft: publishedDraft, dashboard });
  });

  app.get('/api/instructor/students', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    res.json({ students: getOrCreateManagedStudents(user.id) });
  });

  app.post('/api/instructor/students/:studentId/action', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    const studentId =
      typeof req.params.studentId === 'string' ? req.params.studentId.trim().slice(0, 60) : '';
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const action = body.action;
    if (
      action !== 'approve' &&
      action !== 'suspend' &&
      action !== 'reinstate' &&
      action !== 'remove'
    ) {
      res.status(400).json({ error: 'Invalid enrollment action.' });
      return;
    }
    const current = getOrCreateManagedStudents(user.id);
    if (!current.some((s) => s.id === studentId)) {
      res.status(404).json({ error: 'Student record not found.' });
      return;
    }
    const updatedList = applyEnrollmentAction(current, studentId, action as EnrollmentActionKind);
    managedStudentsByInstructor.set(user.id, updatedList);
    res.json({ students: updatedList });
  });

  app.post('/api/instructor/students/:studentId/message', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    const studentId =
      typeof req.params.studentId === 'string' ? req.params.studentId.trim().slice(0, 60) : '';
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 1000) : '';
    if (message.length < 2) {
      res.status(400).json({ error: 'Message must be at least 2 characters.' });
      return;
    }
    const current = getOrCreateManagedStudents(user.id);
    if (!current.some((s) => s.id === studentId)) {
      res.status(404).json({ error: 'Student record not found.' });
      return;
    }
    const updatedList = appendStudentMessageNote(current, studentId, message);
    managedStudentsByInstructor.set(user.id, updatedList);
    res.json({ students: updatedList });
  });

  app.get('/api/instructor/assessment-builder', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    res.json({ draft: getOrCreateAssessmentBuilderDraft(user.id) });
  });

  app.put('/api/instructor/assessment-builder', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    const current = getOrCreateAssessmentBuilderDraft(user.id);
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawDraft =
      body.draft && typeof body.draft === 'object'
        ? (body.draft as Record<string, unknown>)
        : body;

    const title =
      typeof rawDraft.title === 'string' ? rawDraft.title.trim().slice(0, 140) : current.title;
    if (title.length < 3) {
      res.status(400).json({ error: 'Assessment title must be at least 3 characters.' });
      return;
    }

    const durationRaw =
      typeof rawDraft.durationMinutes === 'number'
        ? rawDraft.durationMinutes
        : current.durationMinutes;
    const durationMinutes = Number.isFinite(durationRaw)
      ? Math.max(1, Math.min(360, Math.round(durationRaw)))
      : current.durationMinutes;

    const passingRaw =
      typeof rawDraft.passingScorePercent === 'number'
        ? rawDraft.passingScorePercent
        : current.passingScorePercent;
    const passingScorePercent = Number.isFinite(passingRaw)
      ? Math.max(1, Math.min(100, Math.round(passingRaw)))
      : current.passingScorePercent;

    const assessmentTypeCandidate = rawDraft.assessmentType;
    const assessmentType =
      assessmentTypeCandidate === 'Quiz' ||
      assessmentTypeCandidate === 'Practice Test' ||
      assessmentTypeCandidate === 'Graded Assessment' ||
      assessmentTypeCandidate === 'Final Examination'
        ? assessmentTypeCandidate
        : current.assessmentType;

    const maxAttemptsCandidate = rawDraft.maxAttemptsLabel;
    const maxAttemptsLabel =
      maxAttemptsCandidate === '1 Attempt' ||
      maxAttemptsCandidate === '2 Attempts' ||
      maxAttemptsCandidate === 'Unlimited'
        ? maxAttemptsCandidate
        : current.maxAttemptsLabel;

    const updated: AssessmentBuilderDraft = {
      ...current,
      title,
      courseTitle:
        typeof rawDraft.courseTitle === 'string' && rawDraft.courseTitle.trim().length > 0
          ? rawDraft.courseTitle.trim().slice(0, 120)
          : current.courseTitle,
      assessmentType,
      durationMinutes,
      passingScorePercent,
      maxAttemptsLabel,
      randomizeQuestions:
        typeof rawDraft.randomizeQuestions === 'boolean'
          ? rawDraft.randomizeQuestions
          : current.randomizeQuestions,
      showResultsImmediately:
        typeof rawDraft.showResultsImmediately === 'boolean'
          ? rawDraft.showResultsImmediately
          : current.showResultsImmediately,
      questions: Array.isArray(rawDraft.questions)
        ? (rawDraft.questions as AssessmentBuilderDraft['questions'])
        : current.questions,
      updatedLabel: 'All changes saved • Just now',
    };

    assessmentBuilderDraftsByUser.set(user.id, updated);
    res.json({ draft: updated });
  });

  app.post('/api/instructor/assessment-builder/publish', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    const current = getOrCreateAssessmentBuilderDraft(user.id);
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const candidateDraft =
      body.draft && typeof body.draft === 'object'
        ? ({ ...current, ...(body.draft as Partial<AssessmentBuilderDraft>) } as AssessmentBuilderDraft)
        : current;

    const validation = validateAssessmentDraft(candidateDraft);
    if (!validation.valid) {
      res.status(400).json({ error: validation.errors[0] || 'Assessment is incomplete.' });
      return;
    }

    const publishedDraft: AssessmentBuilderDraft = {
      ...candidateDraft,
      status: 'Published',
      updatedLabel: 'Published • Just now',
    };
    assessmentBuilderDraftsByUser.set(user.id, publishedDraft);
    res.json({ draft: publishedDraft });
  });

  app.get('/api/instructor/assignments', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    res.json({
      assignments: getOrCreateManagedAssignments(user.id),
      submissions: getOrCreateAssignmentSubmissions(user.id),
    });
  });

  app.post('/api/instructor/assignments', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const raw =
      body.assignment && typeof body.assignment === 'object'
        ? (body.assignment as Record<string, unknown>)
        : body;

    const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 140) : '';
    const course = typeof raw.course === 'string' ? raw.course.trim().slice(0, 80) : '';
    const dueDate = typeof raw.dueDate === 'string' ? raw.dueDate.trim().slice(0, 20) : '';
    const dueTime = typeof raw.dueTime === 'string' ? raw.dueTime.trim().slice(0, 10) : '23:59';
    const maxMarksRaw = typeof raw.maxMarks === 'number' ? raw.maxMarks : Number(raw.maxMarks);

    if (title.length < 3 || !course || !dueDate || !Number.isFinite(maxMarksRaw) || maxMarksRaw < 1) {
      res.status(400).json({
        error: 'Assignment title, course, due date, and valid maximum marks are required.',
      });
      return;
    }

    const list = getOrCreateManagedAssignments(user.id);
    const existingId = typeof raw.id === 'string' ? raw.id.trim() : '';
    const existingIdx = existingId ? list.findIndex((a) => a.id === existingId) : -1;
    const statusCandidate = raw.status;
    const nextStatus: ManagedAssignmentStatus =
      statusCandidate === 'Published' ||
      statusCandidate === 'Draft' ||
      statusCandidate === 'Closed' ||
      statusCandidate === 'Archived'
        ? statusCandidate
        : 'Draft';

    const maxMarks = Math.max(1, Math.min(1000, Math.round(maxMarksRaw)));
    const record: ManagedAssignmentRecord = {
      id: existingIdx >= 0 ? list[existingIdx].id : `ASG-${107 + list.length}`,
      title,
      desc:
        typeof raw.desc === 'string' && raw.desc.trim()
          ? raw.desc.trim().slice(0, 300)
          : 'Structured engineering assignment.',
      course,
      module:
        typeof raw.module === 'string' && raw.module.trim()
          ? raw.module.trim().slice(0, 100)
          : 'Module 1',
      dueDate,
      dueTime,
      dueLabel: formatDueLabelFromIso(dueDate, dueTime),
      urgency: nextStatus === 'Draft' ? 'Not published' : 'Upcoming',
      assignedDate:
        existingIdx >= 0 && list[existingIdx].assignedDate !== '—'
          ? list[existingIdx].assignedDate
          : nextStatus === 'Published'
            ? 'Dec 06, 2026'
            : '—',
      submitted: existingIdx >= 0 ? list[existingIdx].submitted : 0,
      eligible: existingIdx >= 0 ? list[existingIdx].eligible : 42,
      awaitingReview: existingIdx >= 0 ? list[existingIdx].awaitingReview : 0,
      status: nextStatus,
      instructions:
        typeof raw.instructions === 'string' ? raw.instructions.trim().slice(0, 2000) : '',
      learningObjectives:
        typeof raw.learningObjectives === 'string'
          ? raw.learningObjectives.trim().slice(0, 500)
          : '',
      submissionMode:
        raw.submissionMode === 'File Upload' ||
        raw.submissionMode === 'Text Submission' ||
        raw.submissionMode === 'File and Text Submission'
          ? raw.submissionMode
          : 'File and Text Submission',
      allowedFormats:
        typeof raw.allowedFormats === 'string' ? raw.allowedFormats.trim().slice(0, 80) : '.zip, .pdf',
      maxUploadSize:
        typeof raw.maxUploadSize === 'string' ? raw.maxUploadSize.trim().slice(0, 40) : '25 MB (Platform Max)',
      maxFiles:
        typeof raw.maxFiles === 'number' && Number.isFinite(raw.maxFiles)
          ? Math.max(1, Math.min(10, Math.round(raw.maxFiles)))
          : 3,
      minWordCount:
        typeof raw.minWordCount === 'number' && Number.isFinite(raw.minWordCount)
          ? Math.max(0, Math.round(raw.minWordCount))
          : 0,
      ownership: raw.ownership === 'Group' ? 'Group' : 'Individual',
      availableFrom:
        typeof raw.availableFrom === 'string' ? raw.availableFrom.trim().slice(0, 20) : '2026-12-06',
      timezone:
        typeof raw.timezone === 'string' ? raw.timezone.trim().slice(0, 60) : 'America/Los_Angeles (PST)',
      latePolicy:
        typeof raw.latePolicy === 'string'
          ? raw.latePolicy.trim().slice(0, 120)
          : 'Allow with 10% daily penalty (up to 3 days)',
      maxMarks,
      feedbackMode:
        typeof raw.feedbackMode === 'string' ? raw.feedbackMode.trim().slice(0, 80) : 'Release with marks',
      resubmissionPolicy:
        typeof raw.resubmissionPolicy === 'string'
          ? raw.resubmissionPolicy.trim().slice(0, 120)
          : 'Up to 2 attempts before due date',
      rubricCriteria: Array.isArray(raw.rubricCriteria)
        ? (raw.rubricCriteria as ManagedAssignmentRecord['rubricCriteria'])
        : existingIdx >= 0
          ? list[existingIdx].rubricCriteria
          : [],
    };

    const nextList =
      existingIdx >= 0
        ? list.map((item, idx) => (idx === existingIdx ? record : item))
        : [record, ...list];
    managedAssignmentsByUser.set(user.id, nextList);
    res.status(existingIdx >= 0 ? 200 : 201).json({ assignment: record, assignments: nextList });
  });

  app.post('/api/instructor/assignments/:assignmentId/status', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    const assignmentId =
      typeof req.params.assignmentId === 'string' ? req.params.assignmentId.trim().slice(0, 40) : '';
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const action = body.action;

    const current = getOrCreateManagedAssignments(user.id);
    if (!current.some((a) => a.id === assignmentId)) {
      res.status(404).json({ error: 'Assignment not found.' });
      return;
    }

    let updated: ManagedAssignmentRecord[];
    if (action === 'delete') {
      updated = deleteManagedAssignment(current, assignmentId);
    } else if (action === 'close') {
      updated = applyManagedAssignmentStatus(current, assignmentId, 'Closed');
    } else if (action === 'archive') {
      updated = applyManagedAssignmentStatus(current, assignmentId, 'Archived');
    } else if (action === 'publish') {
      updated = applyManagedAssignmentStatus(current, assignmentId, 'Published');
    } else {
      res.status(400).json({ error: 'Invalid assignment status action.' });
      return;
    }

    managedAssignmentsByUser.set(user.id, updated);
    res.json({ assignments: updated });
  });

  app.post('/api/instructor/assignments/:assignmentId/submissions/:studentId/evaluate', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    const assignmentId =
      typeof req.params.assignmentId === 'string' ? req.params.assignmentId.trim().slice(0, 40) : '';
    const studentId =
      typeof req.params.studentId === 'string' ? req.params.studentId.trim().slice(0, 40) : '';
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const score = typeof body.score === 'number' ? body.score : Number(body.score);
    const feedback = typeof body.feedback === 'string' ? body.feedback.trim().slice(0, 1000) : '';

    if (!Number.isFinite(score) || score < 0) {
      res.status(400).json({ error: 'Please provide a valid numeric score.' });
      return;
    }

    const assignments = getOrCreateManagedAssignments(user.id);
    const targetAsg = assignments.find((a) => a.id === assignmentId);
    const maxMarks = targetAsg?.maxMarks || 100;
    const currentSubs = getOrCreateAssignmentSubmissions(user.id);
    const prevTarget = currentSubs.find((s) => s.id === studentId);
    if (!prevTarget) {
      res.status(404).json({ error: 'Student submission record not found.' });
      return;
    }

    const updatedSubs = updateSubmissionEvaluation(currentSubs, studentId, score, maxMarks, feedback);
    assignmentSubmissionsByUser.set(user.id, updatedSubs);

    let updatedAssignments = assignments;
    if (prevTarget.evalStatus !== 'Graded' && targetAsg && targetAsg.awaitingReview > 0) {
      updatedAssignments = assignments.map((a) =>
        a.id === assignmentId
          ? { ...a, awaitingReview: Math.max(0, a.awaitingReview - 1) }
          : a
      );
      managedAssignmentsByUser.set(user.id, updatedAssignments);
    }

    res.json({ submissions: updatedSubs, assignments: updatedAssignments });
  });

  app.get('/api/instructor/evaluations', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    res.json({
      submissions: getOrCreateEvaluationQueue(user.id),
    });
  });

  app.post('/api/instructor/evaluations/:submissionId', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;

    const submissionId =
      typeof req.params.submissionId === 'string' ? req.params.submissionId.trim().slice(0, 40) : '';
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const action = body.action;

    if (action !== 'save-draft' && action !== 'finalize' && action !== 'return-revision') {
      res.status(400).json({ error: 'Invalid evaluation action requested.' });
      return;
    }

    const queue = getOrCreateEvaluationQueue(user.id);
    const target = queue.find((item) => item.id === submissionId);
    if (!target) {
      res.status(404).json({ error: 'Submission record not found in evaluation queue.' });
      return;
    }

    const rawRubric = Array.isArray(body.rubricCriteria) ? body.rubricCriteria : [];
    const rubricCriteria: EvaluationRubricCriterion[] = target.rubricCriteria.map((criterion) => {
      const candidate = rawRubric.find(
        (r): r is Record<string, unknown> => Boolean(r && typeof r === 'object' && (r as Record<string, unknown>).id === criterion.id)
      );
      const parsedScore =
        candidate && (typeof candidate.score === 'number' || typeof candidate.score === 'string')
          ? Number(candidate.score)
          : criterion.score;
      return {
        ...criterion,
        score: parsedScore,
      };
    });

    const totals = computeRubricTotals(rubricCriteria);
    if (totals.hasError) {
      res.status(400).json({ error: 'Awarded marks must be between 0 and each criterion maximum.' });
      return;
    }

    const studentFeedback =
      typeof body.studentFeedback === 'string' ? body.studentFeedback.slice(0, 4000) : target.studentFeedback;
    const privateNotes =
      typeof body.privateNotes === 'string' ? body.privateNotes.slice(0, 4000) : target.privateNotes;
    const revisionNote =
      typeof body.revisionNote === 'string' ? body.revisionNote.trim().slice(0, 1500) : undefined;

    const updatedQueue = applyEvaluationAction(queue, submissionId, action, {
      rubricCriteria,
      studentFeedback,
      privateNotes,
      revisionNote,
      instructorName: user.fullName,
    });
    evaluationQueueByUser.set(user.id, updatedQueue);
    const updatedItem = updatedQueue.find((item) => item.id === submissionId);

    res.json({
      submission: updatedItem,
      submissions: updatedQueue,
    });
  });

  app.get('/api/instructor/analytics', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    res.json({
      analytics: INITIAL_INSTRUCTOR_ANALYTICS_PAYLOAD,
    });
  });

  app.get('/api/instructor/live-classes', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;
    res.json({
      sessions: getOrCreateManagedLiveSessions(user.id),
    });
  });

  app.post('/api/instructor/live-classes', (req, res) => {
    const user = authenticateInstructor(req, res);
    if (!user) return;

    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const input: ScheduleLiveSessionInput = {
      title: typeof raw.title === 'string' ? raw.title.trim().slice(0, 140) : '',
      course: typeof raw.course === 'string' ? raw.course.trim().slice(0, 100) : 'Full-Stack TypeScript',
      moduleLabel: typeof raw.moduleLabel === 'string' ? raw.moduleLabel.trim().slice(0, 120) : 'Module 1',
      dateIso: typeof raw.dateIso === 'string' ? raw.dateIso.trim().slice(0, 20) : '',
      startTime: typeof raw.startTime === 'string' ? raw.startTime.trim().slice(0, 10) : '',
      endTime: typeof raw.endTime === 'string' ? raw.endTime.trim().slice(0, 10) : '',
      timezone: typeof raw.timezone === 'string' ? raw.timezone.trim().slice(0, 40) : 'PST (UTC-08:00)',
      enrolledOnly: typeof raw.enrolledOnly === 'boolean' ? raw.enrolledOnly : true,
      waitingRoom: typeof raw.waitingRoom === 'boolean' ? raw.waitingRoom : true,
      allowChatQa: typeof raw.allowChatQa === 'boolean' ? raw.allowChatQa : true,
      recordWithConsent: typeof raw.recordWithConsent === 'boolean' ? raw.recordWithConsent : true,
    };

    const check = validateScheduleLiveInput(input);
    if (!check.valid) {
      res.status(400).json({ error: check.error || 'Invalid live class schedule input.' });
      return;
    }

    const list = getOrCreateManagedLiveSessions(user.id);
    const created = createManagedLiveSession(input, list.length);
    const nextList = [created, ...list];
    managedLiveSessionsByUser.set(user.id, nextList);

    res.status(201).json({
      session: created,
      sessions: nextList,
    });
  });

  // Role-gated Admin Dashboard routes (Institution Admin only)
  app.get('/api/admin/dashboard', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    res.json({ dashboard: getOrCreateAdminDashboard(user.id) });
  });

  app.post('/api/admin/institutions/:institutionId/approve', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const institutionId =
      typeof req.params.institutionId === 'string'
        ? req.params.institutionId.trim().slice(0, 80)
        : '';
    if (!institutionId) {
      res.status(400).json({ error: 'Valid institutionId is required.' });
      return;
    }

    const current = getOrCreateAdminDashboard(user.id);
    const exists = current.institutions.some((inst) => inst.id === institutionId);
    if (!exists) {
      res.status(404).json({ error: 'Institution record not found.' });
      return;
    }

    const nextDashboard = approveInstitutionRow(current, institutionId, user.fullName);
    adminDashboardByUser.set(user.id, nextDashboard);
    const updatedInstitution =
      nextDashboard.institutions.find((inst) => inst.id === institutionId) || null;

    res.json({
      dashboard: nextDashboard,
      institution: updatedInstitution,
    });
  });

  // Role-gated Admin User Management routes
  app.get('/api/admin/users', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    res.json({ users: getOrCreateAdminUsers(user.id) });
  });

  app.post('/api/admin/users', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawRole = typeof raw.role === 'string' ? raw.role.trim() : 'Instructor';
    const role: AdminManagedUserRole = ADMIN_MANAGED_USER_ROLES.includes(
      rawRole as AdminManagedUserRole
    )
      ? (rawRole as AdminManagedUserRole)
      : 'Instructor';

    const input: CreateAdminUserInput = {
      name: typeof raw.name === 'string' ? raw.name.trim().slice(0, 120) : '',
      email: typeof raw.email === 'string' ? raw.email.trim().toLowerCase().slice(0, 160) : '',
      role,
      institution:
        typeof raw.institution === 'string'
          ? raw.institution.trim().slice(0, 120)
          : 'Pacific Tech Institute',
      sendInvite: typeof raw.sendInvite === 'boolean' ? raw.sendInvite : true,
    };

    const current = getOrCreateAdminUsers(user.id);
    const check = validateCreateAdminUserInput(input, current);
    if (!check.valid) {
      res.status(400).json({ error: check.error || 'Invalid user details provided.' });
      return;
    }

    const created = createAdminManagedUserRecord(input, current, user.fullName);
    const nextUsers = [created, ...current];
    adminUsersByAdminId.set(user.id, nextUsers);

    res.status(201).json({
      user: created,
      users: nextUsers,
    });
  });

  app.post('/api/admin/users/bulk', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const userIds = Array.isArray(raw.userIds)
      ? raw.userIds
          .filter((id): id is string => typeof id === 'string')
          .map((id) => id.trim().slice(0, 40))
          .filter(Boolean)
      : [];
    const action = raw.action === 'activate' || raw.action === 'suspend' ? raw.action : null;
    const reason = typeof raw.reason === 'string' ? raw.reason.trim().slice(0, 200) : '';

    if (userIds.length === 0 || !action) {
      res.status(400).json({ error: 'Selected userIds and valid bulk action are required.' });
      return;
    }
    if (action === 'suspend' && !reason) {
      res.status(400).json({ error: 'Policy reason is required when suspending accounts.' });
      return;
    }

    const current = getOrCreateAdminUsers(user.id);
    const nextUsers = applyBulkAdminUserAction(current, userIds, action, reason, user.fullName);
    adminUsersByAdminId.set(user.id, nextUsers);

    res.json({ users: nextUsers });
  });

  app.patch('/api/admin/users/:userId', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const targetUserId =
      typeof req.params.userId === 'string' ? req.params.userId.trim().slice(0, 40) : '';
    const current = getOrCreateAdminUsers(user.id);
    const target = current.find((u) => u.id === targetUserId);
    if (!target) {
      res.status(404).json({ error: 'User record not found.' });
      return;
    }

    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const role =
      typeof raw.role === 'string' &&
      ADMIN_MANAGED_USER_ROLES.includes(raw.role as AdminManagedUserRole)
        ? (raw.role as AdminManagedUserRole)
        : undefined;
    const status =
      raw.status === 'Active' || raw.status === 'Suspended' || raw.status === 'Inactive'
        ? (raw.status as AdminManagedUserStatus)
        : undefined;
    const verification =
      raw.verification === 'Verified' || raw.verification === 'Pending'
        ? (raw.verification as AdminManagedUserVerification)
        : undefined;
    const reason = typeof raw.reason === 'string' ? raw.reason.trim().slice(0, 200) : undefined;

    if (status === 'Suspended' && !reason) {
      res.status(400).json({ error: 'Policy reason is required when suspending an account.' });
      return;
    }

    const nextUsers = applyAdminUserMutation(
      current,
      targetUserId,
      { role, status, verification, reason },
      user.fullName
    );
    adminUsersByAdminId.set(user.id, nextUsers);
    const updatedUser = nextUsers.find((u) => u.id === targetUserId) || null;

    res.json({
      user: updatedUser,
      users: nextUsers,
    });
  });

  // Role-gated Admin Institution Management routes
  app.get('/api/admin/institutions', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    res.json({ institutions: getOrCreateAdminInstitutions(user.id) });
  });

  app.post('/api/admin/institutions', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawType = typeof raw.type === 'string' ? raw.type.trim() : 'College';
    const type: AdminInstitutionCategory = ADMIN_INSTITUTION_CATEGORIES.includes(
      rawType as AdminInstitutionCategory
    )
      ? (rawType as AdminInstitutionCategory)
      : 'College';

    const input: CreateAdminInstitutionInput = {
      name: typeof raw.name === 'string' ? raw.name.trim().slice(0, 140) : '',
      type,
      officialEmail:
        typeof raw.officialEmail === 'string'
          ? raw.officialEmail.trim().toLowerCase().slice(0, 160)
          : '',
      location: typeof raw.location === 'string' ? raw.location.trim().slice(0, 120) : '',
      adminName: typeof raw.adminName === 'string' ? raw.adminName.trim().slice(0, 120) : '',
      adminEmail:
        typeof raw.adminEmail === 'string' ? raw.adminEmail.trim().toLowerCase().slice(0, 160) : '',
    };

    const current = getOrCreateAdminInstitutions(user.id);
    const check = validateCreateInstitutionInput(input, current);
    if (!check.valid) {
      res.status(400).json({ error: check.error || 'Invalid institution details provided.' });
      return;
    }

    const created = createAdminManagedInstitutionRecord(input, current, user.fullName);
    const nextInstitutions = [created, ...current];
    adminInstitutionsByAdminId.set(user.id, nextInstitutions);

    res.status(201).json({
      institution: created,
      institutions: nextInstitutions,
    });
  });

  app.post('/api/admin/institutions/bulk', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const institutionIds = Array.isArray(raw.institutionIds)
      ? raw.institutionIds
          .filter((id): id is string => typeof id === 'string')
          .map((id) => id.trim().slice(0, 40))
          .filter(Boolean)
      : [];
    const action = raw.action === 'activate' || raw.action === 'suspend' ? raw.action : null;
    const reason = typeof raw.reason === 'string' ? raw.reason.trim().slice(0, 200) : '';

    if (institutionIds.length === 0 || !action) {
      res.status(400).json({ error: 'Selected institutionIds and valid action are required.' });
      return;
    }
    if (action === 'suspend' && !reason) {
      res.status(400).json({ error: 'Policy reason is required when suspending institutions.' });
      return;
    }

    const current = getOrCreateAdminInstitutions(user.id);
    const nextInstitutions = applyBulkAdminInstitutionAction(
      current,
      institutionIds,
      action,
      reason,
      user.fullName
    );
    adminInstitutionsByAdminId.set(user.id, nextInstitutions);

    res.json({ institutions: nextInstitutions });
  });

  app.patch('/api/admin/institutions/:institutionId', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const targetId =
      typeof req.params.institutionId === 'string'
        ? req.params.institutionId.trim().slice(0, 40)
        : '';
    const current = getOrCreateAdminInstitutions(user.id);
    const target = current.find((i) => i.id === targetId);
    if (!target) {
      res.status(404).json({ error: 'Institution record not found.' });
      return;
    }

    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const status =
      raw.status === 'Active' ||
      raw.status === 'Pending' ||
      raw.status === 'Suspended' ||
      raw.status === 'Inactive'
        ? (raw.status as AdminManagedInstitutionStatus)
        : null;
    const reason = typeof raw.reason === 'string' ? raw.reason.trim().slice(0, 200) : undefined;

    if (!status) {
      res.status(400).json({ error: 'Valid institution status is required.' });
      return;
    }
    if (status === 'Suspended' && !reason) {
      res.status(400).json({ error: 'Policy reason is required when suspending an institution.' });
      return;
    }

    const nextInstitutions = applyAdminInstitutionMutation(
      current,
      targetId,
      { status, reason },
      user.fullName
    );
    adminInstitutionsByAdminId.set(user.id, nextInstitutions);
    const updatedInstitution = nextInstitutions.find((i) => i.id === targetId) || null;

    res.json({
      institution: updatedInstitution,
      institutions: nextInstitutions,
    });
  });

  app.get('/api/admin/programs', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    res.json({ programs: getOrCreateAdminPrograms(user.id) });
  });

  const parseProgramPayload = (raw: Record<string, unknown>): CreateAdminProgramInput => {
    const category: AdminProgramCategory = ADMIN_PROGRAM_CATEGORIES.includes(
      raw.category as AdminProgramCategory
    )
      ? (raw.category as AdminProgramCategory)
      : 'Computer Science & AI';
    const level: AdminProgramLevel = ADMIN_PROGRAM_LEVELS.includes(
      raw.level as AdminProgramLevel
    )
      ? (raw.level as AdminProgramLevel)
      : 'Graduate';
    const deliveryMode: AdminProgramDeliveryMode = ADMIN_PROGRAM_MODES.includes(
      raw.deliveryMode as AdminProgramDeliveryMode
    )
      ? (raw.deliveryMode as AdminProgramDeliveryMode)
      : 'Hybrid Cohort';
    const selectedCourseIds = Array.isArray(raw.selectedCourseIds)
      ? raw.selectedCourseIds
          .filter((item): item is string => typeof item === 'string')
          .map((item) => item.trim().slice(0, 40))
          .slice(0, 20)
      : [];

    return {
      name: typeof raw.name === 'string' ? raw.name.trim().slice(0, 140) : '',
      code: typeof raw.code === 'string' ? raw.code.trim().slice(0, 32) : '',
      category,
      level,
      targetAudience:
        typeof raw.targetAudience === 'string' ? raw.targetAudience.trim().slice(0, 200) : '',
      description:
        typeof raw.description === 'string' ? raw.description.trim().slice(0, 1000) : '',
      institution:
        typeof raw.institution === 'string' ? raw.institution.trim().slice(0, 120) : '',
      duration: typeof raw.duration === 'string' ? raw.duration.trim().slice(0, 60) : '24 Weeks',
      deliveryMode,
      language: typeof raw.language === 'string' ? raw.language.trim().slice(0, 40) : 'English',
      maxCapacity: typeof raw.maxCapacity === 'number' ? Math.round(raw.maxCapacity) : 250,
      requireInstitutionApproval: Boolean(raw.requireInstitutionApproval),
      visibleInCatalog: Boolean(raw.visibleInCatalog),
      selectedCourseIds,
      saveAsDraft: Boolean(raw.saveAsDraft),
    };
  };

  app.post('/api/admin/programs', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const input = parseProgramPayload(raw);

    const validationError = validateCreateProgramInput(input);
    if (validationError) {
      res.status(400).json({ error: validationError });
      return;
    }

    const current = getOrCreateAdminPrograms(user.id);
    const { nextPrograms, record } = createOrUpdateProgramRecord(current, input, user.fullName);
    adminProgramsByAdminId.set(user.id, nextPrograms);

    res.status(201).json({
      program: record,
      programs: nextPrograms,
    });
  });

  app.post('/api/admin/programs/bulk', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const programIds = Array.isArray(raw.programIds)
      ? raw.programIds
          .filter((id): id is string => typeof id === 'string')
          .map((id) => id.trim().slice(0, 40))
      : [];
    const action =
      raw.action === 'publish' || raw.action === 'suspend' || raw.action === 'archive'
        ? raw.action
        : null;
    const reason = typeof raw.reason === 'string' ? raw.reason.trim().slice(0, 200) : undefined;

    if (!action || programIds.length === 0) {
      res.status(400).json({ error: 'Valid bulk action and program selection are required.' });
      return;
    }
    if ((action === 'suspend' || action === 'archive') && !reason) {
      res.status(400).json({ error: 'Audit reason is required for suspend or archive actions.' });
      return;
    }

    const current = getOrCreateAdminPrograms(user.id);
    const nextPrograms = applyBulkProgramAction(
      current,
      programIds,
      action,
      user.fullName,
      reason
    );
    adminProgramsByAdminId.set(user.id, nextPrograms);

    res.json({ programs: nextPrograms });
  });

  app.patch('/api/admin/programs/:programId', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const targetId =
      typeof req.params.programId === 'string' ? req.params.programId.trim().slice(0, 40) : '';
    const current = getOrCreateAdminPrograms(user.id);
    const target = current.find((p) => p.id === targetId);
    if (!target) {
      res.status(404).json({ error: 'Academic program record not found.' });
      return;
    }

    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;

    if (raw.programInput && typeof raw.programInput === 'object') {
      const parsedInput = parseProgramPayload(raw.programInput as Record<string, unknown>);
      const validationError = validateCreateProgramInput(parsedInput);
      if (validationError) {
        res.status(400).json({ error: validationError });
        return;
      }
      const { nextPrograms, record } = createOrUpdateProgramRecord(
        current,
        parsedInput,
        user.fullName,
        targetId
      );
      adminProgramsByAdminId.set(user.id, nextPrograms);
      res.json({ program: record, programs: nextPrograms });
      return;
    }

    if (typeof raw.addCourseId === 'string' && raw.addCourseId.trim()) {
      const nextPrograms = addCourseToProgramRecord(
        current,
        targetId,
        raw.addCourseId.trim().slice(0, 40),
        user.fullName
      );
      adminProgramsByAdminId.set(user.id, nextPrograms);
      res.json({
        program: nextPrograms.find((p) => p.id === targetId) || null,
        programs: nextPrograms,
      });
      return;
    }

    const status: AdminProgramStatus | null =
      raw.status === 'Active' ||
      raw.status === 'Draft' ||
      raw.status === 'Pending Review' ||
      raw.status === 'Archived' ||
      raw.status === 'Suspended'
        ? (raw.status as AdminProgramStatus)
        : null;
    const reason = typeof raw.reason === 'string' ? raw.reason.trim().slice(0, 200) : undefined;

    if (!status) {
      res.status(400).json({ error: 'Valid program status or update payload is required.' });
      return;
    }
    if ((status === 'Suspended' || status === 'Archived') && !reason) {
      res.status(400).json({ error: 'Audit reason is required when suspending or archiving.' });
      return;
    }

    const nextPrograms = applyProgramStatusMutation(
      current,
      targetId,
      status,
      user.fullName,
      reason
    );
    adminProgramsByAdminId.set(user.id, nextPrograms);
    const updatedProgram = nextPrograms.find((p) => p.id === targetId) || null;

    res.json({
      program: updatedProgram,
      programs: nextPrograms,
    });
  });

  const parseDateRangeParam = (raw: unknown): PlatformAnalyticsDateRange => {
    if (
      raw === 'today' ||
      raw === '7d' ||
      raw === '30d' ||
      raw === '90d' ||
      raw === '12m' ||
      raw === 'custom'
    ) {
      return raw;
    }
    return '30d';
  };

  const parseRoleFilterParam = (raw: unknown): PlatformAnalyticsRoleFilter => {
    if (
      raw === 'Students' ||
      raw === 'Instructors' ||
      raw === 'Institution Admins'
    ) {
      return raw;
    }
    return 'all';
  };

  const parseInstSortParam = (raw: unknown): PlatformAnalyticsInstSortBy => {
    if (raw === 'courses' || raw === 'enrollments') return raw;
    return 'users';
  };

  app.get('/api/admin/analytics', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;

    const dateRange = parseDateRangeParam(req.query.dateRange);
    const institutionFilter =
      typeof req.query.institution === 'string'
        ? req.query.institution.trim().slice(0, 120) || 'all'
        : 'all';
    const categoryFilter =
      typeof req.query.category === 'string'
        ? req.query.category.trim().slice(0, 120) || 'all'
        : 'all';
    const roleFilter = parseRoleFilterParam(req.query.role);
    const searchQuery =
      typeof req.query.search === 'string' ? req.query.search.trim().slice(0, 120) : '';
    const instSortBy = parseInstSortParam(req.query.sortBy);
    const partialMode = req.query.partial === 'true';

    const recentExports = getOrCreateAdminAnalyticsExports(user.id);
    const snapshot = resolveFilteredAnalyticsSnapshot({
      dateRange,
      institutionFilter,
      categoryFilter,
      roleFilter,
      searchQuery,
      instSortBy,
      partialMode,
      recentExports,
    });

    res.json({ snapshot });
  });

  app.post('/api/admin/analytics/export', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;

    const reportType: PlatformAnalyticsReportType = ANALYTICS_REPORT_TYPES.includes(
      raw.reportType as PlatformAnalyticsReportType
    )
      ? (raw.reportType as PlatformAnalyticsReportType)
      : 'Platform Overview Report';

    const format: PlatformAnalyticsExportFormat = ANALYTICS_EXPORT_FORMATS.includes(
      raw.format as PlatformAnalyticsExportFormat
    )
      ? (raw.format as PlatformAnalyticsExportFormat)
      : 'CSV';

    const dateRange = parseDateRangeParam(raw.dateRange);
    const institutionFilter =
      typeof raw.institutionFilter === 'string'
        ? raw.institutionFilter.trim().slice(0, 120) || 'all'
        : 'all';
    const categoryFilter =
      typeof raw.categoryFilter === 'string'
        ? raw.categoryFilter.trim().slice(0, 120) || 'all'
        : 'all';
    const roleFilter = parseRoleFilterParam(raw.roleFilter);

    const existing = getOrCreateAdminAnalyticsExports(user.id);
    const report = createGeneratedReportRecord(reportType, format, user.fullName);
    const nextExports = [report, ...existing.slice(0, 9)];
    adminAnalyticsExportsByAdminId.set(user.id, nextExports);

    const snapshot = resolveFilteredAnalyticsSnapshot({
      dateRange,
      institutionFilter,
      categoryFilter,
      roleFilter,
      searchQuery: '',
      instSortBy: 'users',
      recentExports: nextExports,
    });
    const content = buildPlatformAnalyticsAggregateCsv(reportType, snapshot);

    res.status(201).json({
      report,
      recentExports: nextExports,
      content,
    });
  });

  app.get('/api/admin/payments', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const payments = getOrCreateAdminPayments(user.id);
    res.json({ payments });
  });

  app.post('/api/admin/payments/refunds', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const refundId = typeof raw.refundId === 'string' ? raw.refundId.trim().slice(0, 40) : undefined;
    const transactionId =
      typeof raw.transactionId === 'string' ? raw.transactionId.trim().slice(0, 40) : undefined;
    const reason = typeof raw.reason === 'string' ? raw.reason.trim().slice(0, 240) : undefined;

    if (!refundId && !transactionId) {
      res.status(400).json({ error: 'A valid refund or transaction identifier is required.' });
      return;
    }

    const current = getOrCreateAdminPayments(user.id);
    const result = submitRefundWorkflow(current, {
      refundId,
      transactionId,
      reason,
      actorName: user.fullName,
    });
    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }

    adminPaymentsByAdminId.set(user.id, result.payload);
    res.status(201).json({
      refundId: result.refundId,
      payments: result.payload,
    });
  });

  app.get('/api/admin/support', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const support = getOrCreateAdminSupport(user.id);
    res.json({ support });
  });

  app.post('/api/admin/support/tickets', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const requesterAccount =
      typeof raw.requesterAccount === 'string' ? raw.requesterAccount.trim().slice(0, 100) : '';
    const categoryRaw = typeof raw.category === 'string' ? raw.category : '';
    const category: AdminSupportTicketCategory = (
      ADMIN_SUPPORT_CATEGORIES as readonly string[]
    ).includes(categoryRaw)
      ? (categoryRaw as AdminSupportTicketCategory)
      : 'Account & Auth';
    const priorityRaw = typeof raw.priority === 'string' ? raw.priority : '';
    const priority: AdminSupportTicketPriority = (
      ADMIN_SUPPORT_PRIORITIES as readonly string[]
    ).includes(priorityRaw)
      ? (priorityRaw as AdminSupportTicketPriority)
      : 'Normal';
    const subject = typeof raw.subject === 'string' ? raw.subject.trim().slice(0, 140) : '';
    const description =
      typeof raw.description === 'string' ? raw.description.trim().slice(0, 2000) : '';

    const input = {
      requesterAccount,
      category,
      priority,
      subject,
      description,
    };
    const validationErr = validateCreateSupportTicketInput(input);
    if (validationErr) {
      res.status(400).json({ error: validationErr });
      return;
    }

    const current = getOrCreateAdminSupport(user.id);
    const created = createSupportTicketRecord(current, input, user.fullName);
    adminSupportByAdminId.set(user.id, created.payload);

    res.status(201).json({
      ticket: created.ticket,
      support: created.payload,
    });
  });

  app.post('/api/admin/support/tickets/action', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const ticketIds = Array.isArray(raw.ticketIds)
      ? raw.ticketIds
          .filter((id): id is string => typeof id === 'string')
          .map((id) => id.trim().slice(0, 40))
      : [];
    const action: SupportActionType | null =
      raw.action === 'assign' ||
      raw.action === 'escalate' ||
      raw.action === 'resolve' ||
      raw.action === 'priority'
        ? raw.action
        : null;
    if (!action || ticketIds.length === 0) {
      res.status(400).json({ error: 'Valid support action and ticket selection are required.' });
      return;
    }

    const agentName =
      typeof raw.agentName === 'string' ? raw.agentName.trim().slice(0, 80) : undefined;
    const priorityRaw = typeof raw.priority === 'string' ? raw.priority : '';
    const priority = (ADMIN_SUPPORT_PRIORITIES as readonly string[]).includes(priorityRaw)
      ? (priorityRaw as AdminSupportTicketPriority)
      : undefined;
    const note = typeof raw.note === 'string' ? raw.note.trim().slice(0, 240) : undefined;

    const current = getOrCreateAdminSupport(user.id);
    const result = applySupportTicketAction(current, {
      ticketIds,
      action,
      agentName,
      priority,
      note,
      actorName: user.fullName,
    });
    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }

    adminSupportByAdminId.set(user.id, result.payload);
    res.json({ support: result.payload });
  });

  app.post('/api/admin/support/tickets/:ticketId/messages', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const ticketId =
      typeof req.params.ticketId === 'string' ? req.params.ticketId.trim().slice(0, 40) : '';
    const raw = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const mode = raw.mode === 'internal' ? 'internal' : 'public';
    const body = typeof raw.body === 'string' ? raw.body.trim().slice(0, 2000) : '';

    if (!ticketId || !body) {
      res.status(400).json({ error: 'Ticket identifier and message content are required.' });
      return;
    }

    const current = getOrCreateAdminSupport(user.id);
    const result = appendSupportTicketMessage(current, {
      ticketId,
      mode,
      body,
      actorName: user.fullName,
    });
    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }

    adminSupportByAdminId.set(user.id, result.payload);
    res.status(201).json({ support: result.payload });
  });

  app.get('/api/admin/system-settings', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const systemSettings = getOrCreateAdminSystemSettings(user.id);
    res.status(200).json({ systemSettings });
  });

  app.put('/api/admin/system-settings', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const rawConfig =
      body.config && typeof body.config === 'object'
        ? (body.config as Record<string, unknown>)
        : null;

    if (!rawConfig) {
      res.status(400).json({ error: 'System configuration payload is required.' });
      return;
    }

    const current = getOrCreateAdminSystemSettings(user.id);
    const prev = current.config;

    const statusCandidate =
      typeof rawConfig.platformStatus === 'string' &&
      PLATFORM_STATUS_OPTIONS.includes(rawConfig.platformStatus as AdminPlatformAvailabilityStatus)
        ? (rawConfig.platformStatus as AdminPlatformAvailabilityStatus)
        : prev.platformStatus;

    const languageCandidate =
      typeof rawConfig.defaultLanguage === 'string' &&
      SYSTEM_LANGUAGES.includes(rawConfig.defaultLanguage)
        ? rawConfig.defaultLanguage
        : prev.defaultLanguage;

    const timezoneCandidate =
      typeof rawConfig.defaultTimezone === 'string' &&
      SYSTEM_TIMEZONES.includes(rawConfig.defaultTimezone)
        ? rawConfig.defaultTimezone
        : prev.defaultTimezone;

    const nextConfig: AdminSystemSettingsConfig = {
      platformName:
        typeof rawConfig.platformName === 'string' ? rawConfig.platformName : prev.platformName,
      platformUrl:
        typeof rawConfig.platformUrl === 'string' ? rawConfig.platformUrl : prev.platformUrl,
      supportEmail:
        typeof rawConfig.supportEmail === 'string' ? rawConfig.supportEmail : prev.supportEmail,
      platformStatus: statusCandidate,
      platformDescription:
        typeof rawConfig.platformDescription === 'string'
          ? rawConfig.platformDescription
          : prev.platformDescription,
      allowNewRegistrations:
        typeof rawConfig.allowNewRegistrations === 'boolean'
          ? rawConfig.allowNewRegistrations
          : prev.allowNewRegistrations,
      requireInstitutionApproval:
        typeof rawConfig.requireInstitutionApproval === 'boolean'
          ? rawConfig.requireInstitutionApproval
          : prev.requireInstitutionApproval,
      requireCourseApproval:
        typeof rawConfig.requireCourseApproval === 'boolean'
          ? rawConfig.requireCourseApproval
          : prev.requireCourseApproval,
      minPasswordLength:
        typeof rawConfig.minPasswordLength === 'number'
          ? Math.round(rawConfig.minPasswordLength)
          : prev.minPasswordLength,
      idleSessionTimeoutMin:
        typeof rawConfig.idleSessionTimeoutMin === 'number'
          ? Math.round(rawConfig.idleSessionTimeoutMin)
          : prev.idleSessionTimeoutMin,
      requireEmailVerification:
        typeof rawConfig.requireEmailVerification === 'boolean'
          ? rawConfig.requireEmailVerification
          : prev.requireEmailVerification,
      enforceAdminMfa:
        typeof rawConfig.enforceAdminMfa === 'boolean'
          ? rawConfig.enforceAdminMfa
          : prev.enforceAdminMfa,
      loginRateLimitLockout:
        typeof rawConfig.loginRateLimitLockout === 'boolean'
          ? rawConfig.loginRateLimitLockout
          : prev.loginRateLimitLockout,
      inAppNotificationsEnabled:
        typeof rawConfig.inAppNotificationsEnabled === 'boolean'
          ? rawConfig.inAppNotificationsEnabled
          : prev.inAppNotificationsEnabled,
      transactionalEmailEnabled:
        typeof rawConfig.transactionalEmailEnabled === 'boolean'
          ? rawConfig.transactionalEmailEnabled
          : prev.transactionalEmailEnabled,
      senderName:
        typeof rawConfig.senderName === 'string' ? rawConfig.senderName : prev.senderName,
      senderEmail:
        typeof rawConfig.senderEmail === 'string' ? rawConfig.senderEmail : prev.senderEmail,
      defaultLanguage: languageCandidate,
      defaultTimezone: timezoneCandidate,
      aiAssistantEnabled:
        typeof rawConfig.aiAssistantEnabled === 'boolean'
          ? rawConfig.aiAssistantEnabled
          : prev.aiAssistantEnabled,
      maxUploadSizeMb:
        typeof rawConfig.maxUploadSizeMb === 'number'
          ? Math.round(rawConfig.maxUploadSizeMb)
          : prev.maxUploadSizeMb,
      submissionRetentionDays:
        typeof rawConfig.submissionRetentionDays === 'number'
          ? Math.round(rawConfig.submissionRetentionDays)
          : prev.submissionRetentionDays,
      maintenanceWindowNote:
        typeof rawConfig.maintenanceWindowNote === 'string'
          ? rawConfig.maintenanceWindowNote
          : prev.maintenanceWindowNote,
    };

    const result = applySystemSettingsUpdate(current, nextConfig, user.fullName);
    if (result.error) {
      res.status(400).json({ error: result.error });
      return;
    }

    adminSystemSettingsByAdminId.set(user.id, result.payload);
    res.status(200).json({ systemSettings: result.payload });
  });

  app.post('/api/admin/system-settings/test-email', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const current = getOrCreateAdminSystemSettings(user.id);
    const recipient =
      typeof body.recipient === 'string' && body.recipient.trim()
        ? body.recipient.trim().slice(0, 120)
        : current.config.supportEmail;
    const senderEmail =
      typeof body.senderEmail === 'string' && body.senderEmail.trim()
        ? body.senderEmail.trim().slice(0, 120)
        : current.config.senderEmail;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipient) || !emailRegex.test(senderEmail)) {
      res.status(400).json({ error: 'Valid recipient and sender email addresses are required.' });
      return;
    }

    res.status(200).json({
      message: `Test email dispatched to ${recipient}.`,
    });
  });

  app.get('/api/admin/audit-logs', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;
    const auditLogs = getOrCreateAdminAuditLogs(user.id);
    res.status(200).json({ auditLogs });
  });

  app.post('/api/admin/audit-logs/export', (req, res) => {
    const user = authenticateAdmin(req, res);
    if (!user) return;

    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const format =
      typeof body.format === 'string' &&
      AUDIT_EXPORT_FORMATS.includes(body.format as AdminAuditExportFormat)
        ? (body.format as AdminAuditExportFormat)
        : null;

    if (!format) {
      res.status(400).json({ error: 'Invalid audit report export format.' });
      return;
    }

    const rawCount = typeof body.exportedCount === 'number' ? Math.round(body.exportedCount) : 0;
    const exportedCount = Number.isFinite(rawCount) ? Math.max(0, Math.min(100000, rawCount)) : 0;

    const current = getOrCreateAdminAuditLogs(user.id);
    const updated = recordAuditExportEvent(current, user.fullName, format, exportedCount);
    adminAuditLogsByAdminId.set(user.id, updated);
    res.status(201).json({ auditLogs: updated });
  });

  // Server-side Gemini AI Learning Assistant endpoint
  app.post('/api/ai-assistant/chat', rateLimitAiChat, async (req, res) => {
    const body = (req.body && typeof req.body === 'object' ? req.body : {}) as Record<string, unknown>;
    const message = typeof body.message === 'string' ? body.message.trim() : '';

    if (message.length < 1 || message.length > 2000) {
      res.status(400).json({
        error: 'Please enter a learning question between 1 and 2000 characters.',
        code: 'INVALID_PROMPT',
      });
      return;
    }

    const rawCourse =
      body.courseContext && typeof body.courseContext === 'object'
        ? (body.courseContext as Record<string, unknown>)
        : null;

    const courseContext = rawCourse
      ? {
          courseId: typeof rawCourse.courseId === 'string' ? rawCourse.courseId.trim().slice(0, 80) : '',
          courseTitle:
            typeof rawCourse.courseTitle === 'string' ? rawCourse.courseTitle.trim().slice(0, 140) : '',
          module: typeof rawCourse.module === 'string' ? rawCourse.module.trim().slice(0, 140) : '',
          lesson: typeof rawCourse.lesson === 'string' ? rawCourse.lesson.trim().slice(0, 140) : '',
          sectionRef:
            typeof rawCourse.sectionRef === 'string' ? rawCourse.sectionRef.trim().slice(0, 200) : '',
        }
      : null;

    const rawHistory = Array.isArray(body.history) ? body.history.slice(-8) : [];
    const sanitizedHistory = rawHistory
      .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
      .map((item) => ({
        role: item.role === 'assistant' ? ('model' as const) : ('user' as const),
        text: typeof item.text === 'string' ? item.text.trim().slice(0, 2000) : '',
      }))
      .filter((item) => item.text.length > 0);

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
      res.status(503).json({
        error: 'The AI Learning Assistant service is unavailable right now because no Gemini API key is configured on the server.',
        code: 'AI_NOT_CONFIGURED',
      });
      return;
    }

    const systemParts = [
      'You are EdvoSkill AI Learning Assistant, a concise, accurate academic tutor for university and technical students.',
      'Format answers clearly using short paragraphs, concise ### section headings, numbered steps or bullet points when helpful, and simple Markdown comparison tables when contrasting concepts.',
      'Be encouraging, pedagogically clear, and honest about scope.',
    ];

    if (courseContext && courseContext.courseTitle) {
      systemParts.push(
        `Current student course context: "${courseContext.courseTitle}"` +
          (courseContext.module ? `, Module: "${courseContext.module}"` : '') +
          (courseContext.lesson ? `, Lesson: "${courseContext.lesson}"` : '') +
          '. Ground examples in this subject whenever relevant.'
      );
    } else {
      systemParts.push(
        'No specific enrolled course is selected right now. Give helpful foundational explanations and mention briefly that the student can select a course in the context panel for lesson-grounded answers.'
      );
    }

    try {
      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });

      const contents = [
        ...sanitizedHistory.map((turn) => ({
          role: turn.role,
          parts: [{ text: turn.text }],
        })),
        {
          role: 'user' as const,
          parts: [{ text: message }],
        },
      ];

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: systemParts.join(' '),
        },
      });

      const replyText = (response.text || '').trim();
      if (!replyText) {
        res.status(502).json({
          error: 'The AI Learning Assistant returned an empty response. Please try asking again.',
          code: 'AI_EMPTY_RESPONSE',
        });
        return;
      }

      res.json({
        replyText,
        sourceReference:
          courseContext && courseContext.courseTitle
            ? {
                courseId: courseContext.courseId || 'full-stack-web',
                courseTitle: courseContext.courseTitle,
                sectionDetail:
                  courseContext.sectionRef ||
                  `${courseContext.module || 'Course Module'} → ${courseContext.lesson || 'Current Lesson'}`,
              }
            : undefined,
      });
    } catch (err) {
      console.error('AI Learning Assistant error:', err instanceof Error ? err.message : 'Unknown error');
      res.status(502).json({
        error: 'We could not reach the AI service right now. Your conversation history is preserved.',
        code: 'AI_UPSTREAM_ERROR',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build artifacts not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`EdvoSkill server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
