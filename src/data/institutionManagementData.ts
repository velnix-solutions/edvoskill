import {
  AdminInstitutionCategory,
  AdminInstitutionOverviewMetrics,
  AdminInstitutionTabId,
  AdminManagedInstitutionRecord,
  AdminManagedInstitutionStatus,
  CreateAdminInstitutionInput,
} from '../types/edvoskill';

export const ADMIN_INSTITUTION_CATEGORIES: AdminInstitutionCategory[] = [
  'University',
  'College',
  'Academy',
  'Enterprise',
];

export const INITIAL_ADMIN_MANAGED_INSTITUTIONS: AdminManagedInstitutionRecord[] = [
  {
    id: 'INST-101',
    name: 'Pacific Tech Institute',
    initials: 'PT',
    type: 'University',
    location: 'San Francisco, US',
    domain: 'pacifictech.edu',
    officialEmail: 'office@pacifictech.edu',
    adminName: 'Claire Bennett',
    adminEmail: 'c.bennett@pacifictech.edu',
    usersCount: 1240,
    coursesCount: 48,
    programsCount: 8,
    status: 'Active',
    verificationLabel: 'Verified Oct 14, 2026',
    auditSummary: 'Approved & verified by Marcus Vance',
  },
  {
    id: 'INST-108',
    name: 'Northbridge Academy',
    initials: 'NA',
    type: 'College',
    location: 'Toronto, Canada',
    domain: 'northbridge.edu',
    officialEmail: 'office@northbridge.edu',
    adminName: 'Liam Patel',
    adminEmail: 'l.patel@northbridge.edu',
    usersCount: 380,
    coursesCount: 14,
    programsCount: 3,
    status: 'Pending',
    verificationLabel: 'Pending Review',
    auditSummary: 'Submitted Dec 05, 2026',
  },
  {
    id: 'INST-112',
    name: 'Apex Systems School',
    initials: 'AS',
    type: 'Academy',
    location: 'London, UK',
    domain: 'apexsystems.ac.uk',
    officialEmail: 'admin@apexsystems.ac.uk',
    adminName: 'Nora Hayes',
    adminEmail: 'n.hayes@apexsystems.ac.uk',
    usersCount: 215,
    coursesCount: 9,
    programsCount: 2,
    status: 'Suspended',
    verificationLabel: 'Compliance Hold',
    auditSummary: 'Suspended by Marcus Vance · Domain verification renewal required',
    suspendedReason: 'Domain verification renewal required',
  },
];

const BASE_INSTITUTION_METRICS: AdminInstitutionOverviewMetrics = {
  totalInstitutions: 34,
  activeInstitutions: 29,
  pendingApproval: 5,
  suspended: 2,
  associatedUsers: 4680,
  institutionalCourses: 174,
};

function computeSampleMetrics(
  institutions: AdminManagedInstitutionRecord[]
): AdminInstitutionOverviewMetrics {
  return {
    totalInstitutions: institutions.length,
    activeInstitutions: institutions.filter((i) => i.status === 'Active').length,
    pendingApproval: institutions.filter((i) => i.status === 'Pending').length,
    suspended: institutions.filter((i) => i.status === 'Suspended').length,
    associatedUsers: institutions.reduce((sum, i) => sum + i.usersCount, 0),
    institutionalCourses: institutions.reduce((sum, i) => sum + i.coursesCount, 0),
  };
}

const INITIAL_SAMPLE_METRICS = computeSampleMetrics(INITIAL_ADMIN_MANAGED_INSTITUTIONS);

export function computeInstitutionOverviewMetrics(
  institutions: AdminManagedInstitutionRecord[]
): AdminInstitutionOverviewMetrics {
  const current = computeSampleMetrics(institutions);
  return {
    totalInstitutions: Math.max(
      0,
      BASE_INSTITUTION_METRICS.totalInstitutions +
        (current.totalInstitutions - INITIAL_SAMPLE_METRICS.totalInstitutions)
    ),
    activeInstitutions: Math.max(
      0,
      BASE_INSTITUTION_METRICS.activeInstitutions +
        (current.activeInstitutions - INITIAL_SAMPLE_METRICS.activeInstitutions)
    ),
    pendingApproval: Math.max(
      0,
      BASE_INSTITUTION_METRICS.pendingApproval +
        (current.pendingApproval - INITIAL_SAMPLE_METRICS.pendingApproval)
    ),
    suspended: Math.max(
      0,
      BASE_INSTITUTION_METRICS.suspended + (current.suspended - INITIAL_SAMPLE_METRICS.suspended)
    ),
    associatedUsers: Math.max(
      0,
      BASE_INSTITUTION_METRICS.associatedUsers +
        (current.associatedUsers - INITIAL_SAMPLE_METRICS.associatedUsers)
    ),
    institutionalCourses: Math.max(
      0,
      BASE_INSTITUTION_METRICS.institutionalCourses +
        (current.institutionalCourses - INITIAL_SAMPLE_METRICS.institutionalCourses)
    ),
  };
}

export function cloneAdminManagedInstitutions(
  source: AdminManagedInstitutionRecord[] = INITIAL_ADMIN_MANAGED_INSTITUTIONS
): AdminManagedInstitutionRecord[] {
  return source.map((i) => ({ ...i }));
}

export function filterAdminManagedInstitutions(
  institutions: AdminManagedInstitutionRecord[],
  filters: {
    activeTab: AdminInstitutionTabId;
    searchQuery: string;
    typeFilter: string;
  }
): AdminManagedInstitutionRecord[] {
  const q = filters.searchQuery.trim().toLowerCase();
  return institutions.filter((inst) => {
    if (filters.activeTab !== 'all' && inst.status !== filters.activeTab) return false;
    if (filters.typeFilter !== 'all' && inst.type !== filters.typeFilter) return false;
    if (
      q &&
      !inst.name.toLowerCase().includes(q) &&
      !inst.id.toLowerCase().includes(q) &&
      !inst.domain.toLowerCase().includes(q) &&
      !inst.adminName.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });
}

export function computeInstitutionInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'IN';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export function validateCreateInstitutionInput(
  input: CreateAdminInstitutionInput,
  existing: AdminManagedInstitutionRecord[]
): { valid: boolean; error?: string } {
  const name = input.name.trim();
  const officialEmail = input.officialEmail.trim().toLowerCase();
  const location = input.location.trim();
  const adminName = input.adminName.trim();
  const adminEmail = input.adminEmail.trim().toLowerCase();

  if (name.length < 2 || name.length > 140) {
    return { valid: false, error: 'Institution Name must be between 2 and 140 characters.' };
  }
  if (!ADMIN_INSTITUTION_CATEGORIES.includes(input.type)) {
    return { valid: false, error: 'Please select a valid institution type.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(officialEmail)) {
    return { valid: false, error: 'A valid Official Email address is required.' };
  }
  if (location.length < 2 || location.length > 120) {
    return { valid: false, error: 'City & Country location is required.' };
  }
  if (adminName.length < 2 || adminName.length > 120) {
    return { valid: false, error: 'Primary Administrator Name is required.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmail)) {
    return { valid: false, error: 'A valid Primary Administrator Email is required.' };
  }
  if (existing.some((i) => i.name.toLowerCase() === name.toLowerCase())) {
    return { valid: false, error: 'An institution with this name is already registered.' };
  }

  return { valid: true };
}

export function createAdminManagedInstitutionRecord(
  input: CreateAdminInstitutionInput,
  existing: AdminManagedInstitutionRecord[],
  actorName = 'Marcus Vance'
): AdminManagedInstitutionRecord {
  const usedIds = new Set(existing.map((i) => i.id));
  let suffix = 115 + existing.length;
  while (usedIds.has(`INST-${suffix}`)) {
    suffix += 1;
  }

  const cleanName = input.name.trim().slice(0, 140);
  const cleanOfficialEmail = input.officialEmail.trim().toLowerCase().slice(0, 160);
  const cleanLocation = input.location.trim().slice(0, 120);
  const cleanAdminName = input.adminName.trim().slice(0, 120);
  const cleanAdminEmail = input.adminEmail.trim().toLowerCase().slice(0, 160);
  const domain = cleanOfficialEmail.split('@')[1] || 'institution.edu';

  return {
    id: `INST-${suffix}`,
    name: cleanName,
    initials: computeInstitutionInitials(cleanName),
    type: input.type,
    location: cleanLocation,
    domain,
    officialEmail: cleanOfficialEmail,
    adminName: cleanAdminName,
    adminEmail: cleanAdminEmail,
    usersCount: 1,
    coursesCount: 0,
    programsCount: 0,
    status: 'Pending',
    verificationLabel: 'Pending Review',
    auditSummary: `Registered & admin invited by ${actorName}`,
  };
}

export function applyAdminInstitutionMutation(
  institutions: AdminManagedInstitutionRecord[],
  institutionId: string,
  mutation: {
    status: AdminManagedInstitutionStatus;
    reason?: string;
  },
  actorName = 'Marcus Vance'
): AdminManagedInstitutionRecord[] {
  const cleanReason = mutation.reason?.trim().slice(0, 200);
  return institutions.map((inst) => {
    if (inst.id !== institutionId) return inst;

    let verificationLabel = inst.verificationLabel;
    let auditSummary = inst.auditSummary;
    let suspendedReason = inst.suspendedReason;

    if (mutation.status === 'Active') {
      verificationLabel = 'Verified & Active';
      auditSummary = `Approved & activated by ${actorName}`;
      suspendedReason = undefined;
    } else if (mutation.status === 'Suspended') {
      verificationLabel = 'Suspended Hold';
      suspendedReason = cleanReason || 'Administrative policy hold';
      auditSummary = `Suspended by ${actorName} (${suspendedReason})`;
    } else if (mutation.status === 'Inactive') {
      verificationLabel = 'Deactivated';
      auditSummary = `Marked Inactive by ${actorName}`;
      suspendedReason = undefined;
    } else {
      verificationLabel = 'Pending Review';
      auditSummary = `Moved to Pending Review by ${actorName}`;
      suspendedReason = undefined;
    }

    return {
      ...inst,
      status: mutation.status,
      verificationLabel,
      auditSummary,
      suspendedReason,
    };
  });
}

export function applyBulkAdminInstitutionAction(
  institutions: AdminManagedInstitutionRecord[],
  institutionIds: string[],
  action: 'activate' | 'suspend',
  reason = '',
  actorName = 'Marcus Vance'
): AdminManagedInstitutionRecord[] {
  const idSet = new Set(institutionIds);
  let next = institutions;
  for (const id of idSet) {
    next = applyAdminInstitutionMutation(
      next,
      id,
      {
        status: action === 'activate' ? 'Active' : 'Suspended',
        reason,
      },
      actorName
    );
  }
  return next;
}

export function buildAdminInstitutionsCsv(
  institutions: AdminManagedInstitutionRecord[]
): string {
  const escape = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [
    'Institution ID,Institution Name,Type,Location,Domain,Primary Administrator,Users,Courses,Status',
    ...institutions.map((i) =>
      [
        escape(i.id),
        escape(i.name),
        escape(i.type),
        escape(i.location),
        escape(i.domain),
        escape(i.adminName),
        escape(i.usersCount),
        escape(i.coursesCount),
        escape(i.status),
      ].join(',')
    ),
  ];

  return lines.join('\n');
}
