import {
  AdminManagedUserRecord,
  AdminManagedUserRole,
  AdminManagedUserStatus,
  AdminManagedUserVerification,
  AdminUserOverviewMetrics,
  AdminUserTabId,
  CreateAdminUserInput,
} from '../types/edvoskill';

export const ADMIN_MANAGED_USER_ROLES: AdminManagedUserRole[] = [
  'Student',
  'Instructor',
  'Institution Admin',
  'Platform Admin',
];

export const ADMIN_USER_INSTITUTIONS: string[] = [
  'Pacific Tech Institute',
  'Northbridge Academy',
  'Cascade Cloud University',
  'EdvoSkill Platform',
];

export const ROLE_SCOPE_SUMMARIES: Record<AdminManagedUserRole, string> = {
  Student: 'Course Enrollment, Learning Labs, Assessments',
  Instructor: 'Course Authoring, Grading, Live Classes',
  'Institution Admin': 'Department Cohorts, Faculty Provisioning, Analytics',
  'Platform Admin': 'Global Governance, Security Policies, Audit Logs',
};

export const INITIAL_ADMIN_MANAGED_USERS: AdminManagedUserRecord[] = [
  {
    id: 'USR-2041',
    name: 'Dr. Elena Ross',
    email: 'elena.ross@pacifictech.edu',
    initials: 'ER',
    role: 'Instructor',
    institution: 'Pacific Tech Institute',
    verification: 'Verified',
    status: 'Active',
    scopeSummary: ROLE_SCOPE_SUMMARIES.Instructor,
    lastSignInLabel: 'Dec 06, 2026 · 01:45 PST',
    auditSummary: 'Role verified by Marcus Vance',
  },
  {
    id: 'USR-4821',
    name: 'Maya Lin',
    email: 'maya.lin@pacifictech.edu',
    initials: 'ML',
    role: 'Student',
    institution: 'Pacific Tech Institute',
    verification: 'Verified',
    status: 'Active',
    scopeSummary: ROLE_SCOPE_SUMMARIES.Student,
    lastSignInLabel: 'Dec 06, 2026 · 00:52 PST',
    auditSummary: 'Enrolled via SSO cohort sync',
  },
  {
    id: 'USR-4867',
    name: 'Amina Hassan',
    email: 'amina.h@northbridge.edu',
    initials: 'AH',
    role: 'Student',
    institution: 'Northbridge Academy',
    verification: 'Pending',
    status: 'Inactive',
    scopeSummary: ROLE_SCOPE_SUMMARIES.Student,
    lastSignInLabel: 'Pending activation',
    auditSummary: 'Verification email dispatched 12m ago',
  },
  {
    id: 'USR-1104',
    name: 'Claire Bennett',
    email: 'c.bennett@pacifictech.edu',
    initials: 'CB',
    role: 'Institution Admin',
    institution: 'Pacific Tech Institute',
    verification: 'Verified',
    status: 'Active',
    scopeSummary: ROLE_SCOPE_SUMMARIES['Institution Admin'],
    lastSignInLabel: 'Dec 05, 2026 · 18:20 PST',
    auditSummary: 'Approved as Institution Admin on Nov 12, 2026',
  },
  {
    id: 'USR-3092',
    name: 'Devon Brooks',
    email: 'devon.b@northbridge.edu',
    initials: 'DB',
    role: 'Instructor',
    institution: 'Northbridge Academy',
    verification: 'Verified',
    status: 'Suspended',
    scopeSummary: ROLE_SCOPE_SUMMARIES.Instructor,
    lastSignInLabel: 'Dec 01, 2026 · 14:08 PST',
    auditSummary: 'Suspended by Marcus Vance · Policy review requested',
    suspendedReason: 'Policy review requested',
  },
  {
    id: 'USR-0001',
    name: 'Marcus Vance',
    email: 'm.vance@edvoskill.com',
    initials: 'MV',
    role: 'Platform Admin',
    institution: 'EdvoSkill Platform',
    verification: 'Verified',
    status: 'Active',
    scopeSummary: ROLE_SCOPE_SUMMARIES['Platform Admin'],
    lastSignInLabel: 'Dec 06, 2026 · 02:15 PST',
    auditSummary: 'Root governance session active',
  },
];

const BASE_DIRECTORY_COUNTS: AdminUserOverviewMetrics = {
  totalUsers: 4820,
  students: 4210,
  instructors: 482,
  institutionAdmins: 116,
  activeUsers: 3140,
  pendingVerification: 48,
};

function computeSampleCounts(users: AdminManagedUserRecord[]): AdminUserOverviewMetrics {
  return {
    totalUsers: users.length,
    students: users.filter((u) => u.role === 'Student').length,
    instructors: users.filter((u) => u.role === 'Instructor').length,
    institutionAdmins: users.filter((u) => u.role === 'Institution Admin').length,
    activeUsers: users.filter((u) => u.status === 'Active').length,
    pendingVerification: users.filter((u) => u.verification === 'Pending').length,
  };
}

const INITIAL_SAMPLE_COUNTS = computeSampleCounts(INITIAL_ADMIN_MANAGED_USERS);

export function computeUserOverviewMetrics(
  users: AdminManagedUserRecord[]
): AdminUserOverviewMetrics {
  const current = computeSampleCounts(users);
  return {
    totalUsers: Math.max(
      0,
      BASE_DIRECTORY_COUNTS.totalUsers + (current.totalUsers - INITIAL_SAMPLE_COUNTS.totalUsers)
    ),
    students: Math.max(
      0,
      BASE_DIRECTORY_COUNTS.students + (current.students - INITIAL_SAMPLE_COUNTS.students)
    ),
    instructors: Math.max(
      0,
      BASE_DIRECTORY_COUNTS.instructors + (current.instructors - INITIAL_SAMPLE_COUNTS.instructors)
    ),
    institutionAdmins: Math.max(
      0,
      BASE_DIRECTORY_COUNTS.institutionAdmins +
        (current.institutionAdmins - INITIAL_SAMPLE_COUNTS.institutionAdmins)
    ),
    activeUsers: Math.max(
      0,
      BASE_DIRECTORY_COUNTS.activeUsers + (current.activeUsers - INITIAL_SAMPLE_COUNTS.activeUsers)
    ),
    pendingVerification: Math.max(
      0,
      BASE_DIRECTORY_COUNTS.pendingVerification +
        (current.pendingVerification - INITIAL_SAMPLE_COUNTS.pendingVerification)
    ),
  };
}

export function cloneAdminManagedUsers(
  source: AdminManagedUserRecord[] = INITIAL_ADMIN_MANAGED_USERS
): AdminManagedUserRecord[] {
  return source.map((u) => ({ ...u }));
}

export function filterAdminManagedUsers(
  users: AdminManagedUserRecord[],
  filters: {
    activeTab: AdminUserTabId;
    searchQuery: string;
    institutionFilter: string;
    statusFilter: string;
  }
): AdminManagedUserRecord[] {
  const q = filters.searchQuery.trim().toLowerCase();
  return users.filter((user) => {
    if (filters.activeTab === 'Pending' && user.verification !== 'Pending') return false;
    if (
      filters.activeTab !== 'all' &&
      filters.activeTab !== 'Pending' &&
      user.role !== filters.activeTab
    ) {
      return false;
    }
    if (
      filters.institutionFilter !== 'all' &&
      user.institution !== filters.institutionFilter
    ) {
      return false;
    }
    if (filters.statusFilter !== 'all' && user.status !== filters.statusFilter) {
      return false;
    }
    if (
      q &&
      !user.name.toLowerCase().includes(q) &&
      !user.email.toLowerCase().includes(q) &&
      !user.id.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });
}

export function computeUserInitials(name: string): string {
  const cleaned = name.replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s+/i, '');
  const parts = cleaned.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'US';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function validateCreateAdminUserInput(
  input: CreateAdminUserInput,
  existingUsers: AdminManagedUserRecord[]
): { valid: boolean; error?: string } {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();

  if (name.length < 2 || name.length > 120) {
    return { valid: false, error: 'Full Name must be between 2 and 120 characters.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { valid: false, error: 'Please provide a valid institutional or personal email address.' };
  }
  if (existingUsers.some((u) => u.email.toLowerCase() === email)) {
    return { valid: false, error: 'A user account with this email address already exists.' };
  }
  if (!ADMIN_MANAGED_USER_ROLES.includes(input.role)) {
    return { valid: false, error: 'Please select a valid user role.' };
  }
  if (!input.institution.trim() || input.institution.trim().length > 120) {
    return { valid: false, error: 'Please select a valid institution.' };
  }

  return { valid: true };
}

export function createAdminManagedUserRecord(
  input: CreateAdminUserInput,
  existingUsers: AdminManagedUserRecord[],
  actorName = 'Marcus Vance'
): AdminManagedUserRecord {
  const usedIds = new Set(existingUsers.map((u) => u.id));
  let suffix = 5010 + existingUsers.length;
  while (usedIds.has(`USR-${suffix}`)) {
    suffix += 1;
  }

  const cleanName = input.name.trim().slice(0, 120);
  const cleanEmail = input.email.trim().toLowerCase().slice(0, 160);
  const cleanInst = input.institution.trim().slice(0, 120);

  return {
    id: `USR-${suffix}`,
    name: cleanName,
    email: cleanEmail,
    initials: computeUserInitials(cleanName),
    role: input.role,
    institution: cleanInst,
    verification: 'Pending',
    status: 'Inactive',
    scopeSummary: ROLE_SCOPE_SUMMARIES[input.role],
    lastSignInLabel: input.sendInvite ? 'Invite sent · Pending setup' : 'Account provisioned',
    auditSummary: input.sendInvite
      ? `Provisioned & invited by ${actorName}`
      : `Provisioned by ${actorName}`,
  };
}

export function applyAdminUserMutation(
  users: AdminManagedUserRecord[],
  userId: string,
  mutation: {
    role?: AdminManagedUserRole;
    status?: AdminManagedUserStatus;
    verification?: AdminManagedUserVerification;
    reason?: string;
  },
  actorName = 'Marcus Vance'
): AdminManagedUserRecord[] {
  return users.map((user) => {
    if (user.id !== userId) return user;

    const nextRole = mutation.role ?? user.role;
    const nextStatus = mutation.status ?? user.status;
    const nextVerification = mutation.verification ?? user.verification;
    const cleanReason = mutation.reason?.trim().slice(0, 200);

    const trailParts: string[] = [];
    if (mutation.role && mutation.role !== user.role) {
      trailParts.push(`Role changed to ${mutation.role} by ${actorName}`);
    }
    if (mutation.status && mutation.status !== user.status) {
      if (mutation.status === 'Suspended') {
        trailParts.push(
          `Suspended by ${actorName}${cleanReason ? ` (${cleanReason})` : ''}`
        );
      } else if (mutation.status === 'Active') {
        trailParts.push(`Activated by ${actorName}`);
      } else {
        trailParts.push(`Marked Inactive by ${actorName}`);
      }
    }
    if (mutation.verification && mutation.verification !== user.verification) {
      trailParts.push(`Verification updated to ${mutation.verification} by ${actorName}`);
    }

    return {
      ...user,
      role: nextRole,
      status: nextStatus,
      verification: nextVerification,
      scopeSummary: ROLE_SCOPE_SUMMARIES[nextRole],
      suspendedReason:
        nextStatus === 'Suspended' ? cleanReason || user.suspendedReason : undefined,
      auditSummary: trailParts.length > 0 ? trailParts.join(' · ') : user.auditSummary,
    };
  });
}

export function applyBulkAdminUserAction(
  users: AdminManagedUserRecord[],
  userIds: string[],
  action: 'activate' | 'suspend',
  reason = '',
  actorName = 'Marcus Vance'
): AdminManagedUserRecord[] {
  const idSet = new Set(userIds);
  let next = users;
  for (const id of idSet) {
    next = applyAdminUserMutation(
      next,
      id,
      action === 'activate'
        ? { status: 'Active', verification: 'Verified' }
        : { status: 'Suspended', reason },
      actorName
    );
  }
  return next;
}

export function buildAdminUsersCsv(users: AdminManagedUserRecord[]): string {
  const escape = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };

  const lines = [
    'User ID,Full Name,Email,Role,Institution,Verification,Status,Last Sign-In',
    ...users.map((u) =>
      [
        escape(u.id),
        escape(u.name),
        escape(u.email),
        escape(u.role),
        escape(u.institution),
        escape(u.verification),
        escape(u.status),
        escape(u.lastSignInLabel),
      ].join(',')
    ),
  ];

  return lines.join('\n');
}
