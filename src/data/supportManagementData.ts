import {
  AdminManagedSupportTicketRecord,
  AdminSupportAgentMetric,
  AdminSupportMessageKind,
  AdminSupportOverviewMetrics,
  AdminSupportTabId,
  AdminSupportTicketCategory,
  AdminSupportTicketPriority,
  AdminSupportTicketStatus,
  AdminSupportWorkspacePayload,
  CreateSupportTicketInput,
} from '../types/edvoskill';

export const ADMIN_SUPPORT_CATEGORIES: AdminSupportTicketCategory[] = [
  'Account & Auth',
  'Courses & Learning',
  'Payments & Billing',
  'Technical Issues',
  'Live Classroom',
];

export const ADMIN_SUPPORT_PRIORITIES: AdminSupportTicketPriority[] = [
  'Urgent',
  'High',
  'Normal',
  'Low',
];

export const ADMIN_SUPPORT_SAVED_REPLIES: { label: string; value: string }[] = [
  {
    label: 'Investigating Update',
    value: 'We are investigating this issue and will share an update within 2 hours.',
  },
  {
    label: 'Resolution Verification',
    value: 'This issue has been resolved. Please verify and let us know if anything persists.',
  },
  {
    label: 'Escalation Notice',
    value:
      'Your request has been routed to our specialized platform engineering team with priority diagnostic tracking.',
  },
];

export const INITIAL_SUPPORT_AGENTS: AdminSupportAgentMetric[] = [
  {
    id: 'agent-mv',
    name: 'Marcus Vance',
    roleTitle: 'Lead Platform Administrator',
    assignedCount: 312,
    openCount: 14,
    resolvedCount: 298,
    avgFirstResponseLabel: '24m',
    avgResolutionLabel: '4.1 hrs',
    slaCompliancePct: 97.4,
  },
  {
    id: 'agent-hb',
    name: 'Hannah Brooks',
    roleTitle: 'Billing & Enrollment Specialist',
    assignedCount: 284,
    openCount: 11,
    resolvedCount: 273,
    avgFirstResponseLabel: '29m',
    avgResolutionLabel: '4.8 hrs',
    slaCompliancePct: 95.8,
  },
  {
    id: 'agent-dc',
    name: 'Daniel Cho',
    roleTitle: 'Live Classroom Media Engineer',
    assignedCount: 196,
    openCount: 8,
    resolvedCount: 188,
    avgFirstResponseLabel: '18m',
    avgResolutionLabel: '3.6 hrs',
    slaCompliancePct: 98.2,
  },
];

export const INITIAL_SUPPORT_TICKETS: AdminManagedSupportTicketRecord[] = [
  {
    id: 'TKT-4821',
    subject: 'WebRTC audio drop',
    requesterName: 'Dr. Elena Ross',
    requesterRole: 'Instructor',
    requesterInitials: 'ER',
    requesterEmail: 'elena.ross@northbridge.edu',
    institution: 'Northbridge Academy',
    category: 'Live Classroom',
    priority: 'Urgent',
    assignedAgent: 'Marcus Vance',
    status: 'Escalated',
    createdAtLabel: 'Dec 6, 08:14',
    orderRank: 600,
    messages: [
      {
        id: 'msg-4821-1',
        kind: 'requester',
        authorLabel: 'Dr. Elena Ross (Requester)',
        timestamp: 'Dec 6 · 08:14 UTC',
        body: 'Audio intermittently disconnects for 14 students during the Distributed Systems live session when screen sharing is active.',
      },
      {
        id: 'msg-4821-2',
        kind: 'internal',
        authorLabel: 'Internal Note — Not Visible to Requester',
        timestamp: 'Dec 6 · 08:29 UTC',
        body: 'Escalated to Media Infrastructure Specialist. Session ID SES-9921 attached for review.',
      },
      {
        id: 'msg-4821-3',
        kind: 'public',
        authorLabel: 'Marcus Vance (Support Agent · Public Reply)',
        timestamp: 'Dec 6 · 08:35 UTC',
        body: 'Thank you, Dr. Ross. Our specialist team is inspecting session SES-9921 diagnostics and will update you shortly.',
      },
    ],
  },
  {
    id: 'TKT-4819',
    subject: 'Duplicate course enrollment charge',
    requesterName: 'Liam Chen',
    requesterRole: 'Student',
    requesterInitials: 'LC',
    requesterEmail: 'liam.chen@pacifictech.edu',
    institution: 'Pacific Institute of Tech',
    category: 'Payments & Billing',
    priority: 'High',
    assignedAgent: 'Hannah Brooks',
    status: 'In Progress',
    createdAtLabel: 'Dec 6, 07:40',
    orderRank: 500,
    messages: [
      {
        id: 'msg-4819-1',
        kind: 'requester',
        authorLabel: 'Liam Chen (Requester)',
        timestamp: 'Dec 6 · 07:40 UTC',
        body: 'I refreshed checkout during card verification for Full-Stack TypeScript Patterns and see two pending charges.',
      },
      {
        id: 'msg-4819-2',
        kind: 'internal',
        authorLabel: 'Internal Note — Not Visible to Requester',
        timestamp: 'Dec 6 · 07:58 UTC',
        body: 'Cross-referenced against Payment Management record TXN-904712; duplicate authorization queued for release.',
      },
    ],
  },
  {
    id: 'TKT-4816',
    subject: 'Institution SSO metadata update',
    requesterName: 'Northbridge Admin',
    requesterRole: 'Institution Admin',
    requesterInitials: 'NA',
    requesterEmail: 'it-sso@northbridge.edu',
    institution: 'Northbridge Academy',
    category: 'Account & Auth',
    priority: 'Normal',
    assignedAgent: 'Unassigned',
    status: 'New',
    createdAtLabel: 'Dec 6, 06:55',
    orderRank: 400,
    messages: [
      {
        id: 'msg-4816-1',
        kind: 'requester',
        authorLabel: 'Northbridge Admin (Requester)',
        timestamp: 'Dec 6 · 06:55 UTC',
        body: 'We rotated our SAML signing certificate for winter term onboarding and need updated IdP verification on our tenant.',
      },
    ],
  },
  {
    id: 'TKT-4812',
    subject: 'Assignment PDF upload timeout',
    requesterName: 'Maya Patel',
    requesterRole: 'Student',
    requesterInitials: 'MP',
    requesterEmail: 'maya.patel@meridian.edu',
    institution: 'Meridian Technical College',
    category: 'Technical Issues',
    priority: 'High',
    assignedAgent: 'Marcus Vance',
    status: 'Open',
    createdAtLabel: 'Dec 5, 19:20',
    orderRank: 300,
    messages: [
      {
        id: 'msg-4812-1',
        kind: 'requester',
        authorLabel: 'Maya Patel (Requester)',
        timestamp: 'Dec 5 · 19:20 UTC',
        body: 'Submitting my 18MB architecture PDF in Capstone Module 4 times out at 85% over campus Wi-Fi.',
      },
    ],
  },
  {
    id: 'TKT-4807',
    subject: 'Quiz timer reset inquiry',
    requesterName: 'David Kim',
    requesterRole: 'Student',
    requesterInitials: 'DK',
    requesterEmail: 'david.kim@pacifictech.edu',
    institution: 'Pacific Institute of Tech',
    category: 'Courses & Learning',
    priority: 'Normal',
    assignedAgent: 'Hannah Brooks',
    status: 'Waiting for User',
    createdAtLabel: 'Dec 5, 16:05',
    orderRank: 200,
    messages: [
      {
        id: 'msg-4807-1',
        kind: 'requester',
        authorLabel: 'David Kim (Requester)',
        timestamp: 'Dec 5 · 16:05 UTC',
        body: 'My browser restarted 10 minutes into the Cloud Security midterm; can the instructor grant an attempt reset?',
      },
      {
        id: 'msg-4807-2',
        kind: 'public',
        authorLabel: 'Hannah Brooks (Support Agent · Public Reply)',
        timestamp: 'Dec 5 · 16:28 UTC',
        body: 'Please confirm your course section code so we can notify your course instructor for an approved reset.',
      },
    ],
  },
  {
    id: 'TKT-4799',
    subject: 'Certificate verification link fixed',
    requesterName: 'Sofia Alvarez',
    requesterRole: 'Student',
    requesterInitials: 'SA',
    requesterEmail: 'sofia.alvarez@aurora.edu',
    institution: 'Aurora Design Institute',
    category: 'Courses & Learning',
    priority: 'Low',
    assignedAgent: 'Marcus Vance',
    status: 'Resolved',
    createdAtLabel: 'Dec 4, 14:12',
    orderRank: 100,
    messages: [
      {
        id: 'msg-4799-1',
        kind: 'requester',
        authorLabel: 'Sofia Alvarez (Requester)',
        timestamp: 'Dec 4 · 14:12 UTC',
        body: 'My credential verification slug returned a 404 right after completing the UI Engineering track.',
      },
      {
        id: 'msg-4799-2',
        kind: 'public',
        authorLabel: 'Marcus Vance (Support Agent · Public Reply)',
        timestamp: 'Dec 4 · 14:48 UTC',
        body: 'Credential index propagation completed and your public verification link is now live.',
      },
    ],
  },
];

export function cloneAdminSupportWorkspace(): AdminSupportWorkspacePayload {
  return {
    tickets: INITIAL_SUPPORT_TICKETS.map((t) => ({
      ...t,
      messages: t.messages.map((m) => ({ ...m })),
    })),
    agents: INITIAL_SUPPORT_AGENTS.map((a) => ({ ...a })),
  };
}

export function computeSupportOverviewMetrics(
  tickets: AdminManagedSupportTicketRecord[]
): AdminSupportOverviewMetrics {
  const baselineCounts: Record<AdminSupportTicketStatus, number> = {
    New: 12,
    Open: 64,
    'In Progress': 29,
    'Waiting for User': 18,
    Escalated: 5,
    Resolved: 1377,
  };

  const countStatus = (list: AdminManagedSupportTicketRecord[], st: AdminSupportTicketStatus) =>
    list.filter((t) => t.status === st).length;

  const newDelta = countStatus(tickets, 'New') - countStatus(INITIAL_SUPPORT_TICKETS, 'New');
  const openDelta = countStatus(tickets, 'Open') - countStatus(INITIAL_SUPPORT_TICKETS, 'Open');
  const inProgressDelta =
    countStatus(tickets, 'In Progress') - countStatus(INITIAL_SUPPORT_TICKETS, 'In Progress');
  const waitingDelta =
    countStatus(tickets, 'Waiting for User') -
    countStatus(INITIAL_SUPPORT_TICKETS, 'Waiting for User');
  const escalatedDelta =
    countStatus(tickets, 'Escalated') - countStatus(INITIAL_SUPPORT_TICKETS, 'Escalated');
  const resolvedDelta =
    countStatus(tickets, 'Resolved') - countStatus(INITIAL_SUPPORT_TICKETS, 'Resolved');

  const unassignedDelta =
    tickets.filter((t) => t.assignedAgent === 'Unassigned').length -
    INITIAL_SUPPORT_TICKETS.filter((t) => t.assignedAgent === 'Unassigned').length;

  const newCount = Math.max(0, baselineCounts.New + newDelta);
  const openCount = Math.max(0, baselineCounts.Open + openDelta);
  const inProgressCount = Math.max(0, baselineCounts['In Progress'] + inProgressDelta);
  const waitingCount = Math.max(0, baselineCounts['Waiting for User'] + waitingDelta);
  const escalatedCount = Math.max(0, baselineCounts.Escalated + escalatedDelta);
  const resolvedCount = Math.max(0, baselineCounts.Resolved + resolvedDelta);

  const totalDelta = tickets.length - INITIAL_SUPPORT_TICKETS.length;
  const totalTickets = Math.max(0, 1482 + totalDelta);
  const unassignedTickets = Math.max(0, 12 + unassignedDelta);
  const resolutionRatePct =
    totalTickets > 0 ? Number(((resolvedCount / totalTickets) * 100).toFixed(1)) : 0;

  return {
    totalTickets,
    openTickets: openCount,
    unassignedTickets,
    inProgressTickets: inProgressCount,
    resolvedTickets: resolvedCount,
    resolutionRatePct,
    avgResolutionLabel: '4.6 hrs',
    unreadRequestsCount: newCount,
    tabCounts: {
      all: totalTickets,
      New: newCount,
      Open: openCount,
      'In Progress': inProgressCount,
      'Waiting for User': waitingCount,
      Escalated: escalatedCount,
      Resolved: resolvedCount,
    },
  };
}

export interface SupportFilterOptions {
  tab: AdminSupportTabId;
  categoryFilter: string;
  priorityFilter: string;
  searchQuery: string;
}

export function filterSupportTickets(
  tickets: AdminManagedSupportTicketRecord[],
  options: SupportFilterOptions
): AdminManagedSupportTicketRecord[] {
  const q = options.searchQuery.trim().toLowerCase();
  return [...tickets]
    .filter((t) => {
      if (options.tab !== 'all' && t.status !== options.tab) return false;
      if (options.categoryFilter !== 'all' && t.category !== options.categoryFilter) return false;
      if (options.priorityFilter !== 'all' && t.priority !== options.priorityFilter) return false;
      if (q) {
        const hay =
          `${t.id} ${t.subject} ${t.requesterName} ${t.requesterEmail} ${t.institution} ${t.assignedAgent}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => b.orderRank - a.orderRank);
}

export function validateCreateSupportTicketInput(input: CreateSupportTicketInput): string | null {
  if (!input.requesterAccount || input.requesterAccount.trim().length < 2) {
    return 'Please specify a valid requester name or account email.';
  }
  if (!input.subject || input.subject.trim().length < 4) {
    return 'Ticket subject must be at least 4 characters.';
  }
  if (!input.description || input.description.trim().length < 10) {
    return 'Ticket description must provide at least 10 characters of context.';
  }
  return null;
}

export function createSupportTicketRecord(
  payload: AdminSupportWorkspacePayload,
  input: CreateSupportTicketInput,
  actorName: string
): { payload: AdminSupportWorkspacePayload; ticket: AdminManagedSupportTicketRecord } {
  const cleanRequester = input.requesterAccount.trim().slice(0, 100);
  const cleanSubject = input.subject.trim().slice(0, 140);
  const cleanDesc = input.description.trim().slice(0, 2000);
  const cleanInstitution = (input.institution || 'Northbridge Academy').trim().slice(0, 100);
  const priority: AdminSupportTicketPriority = input.priority || 'Normal';

  const maxNum = payload.tickets.reduce((max, t) => {
    const parsed = Number.parseInt(t.id.replace('TKT-', ''), 10);
    return Number.isFinite(parsed) && parsed > max ? parsed : max;
  }, 4821);
  const nextId = `TKT-${maxNum + 1}`;
  const maxRank = payload.tickets.reduce((m, t) => Math.max(m, t.orderRank), 600);

  const namePart = cleanRequester.includes('@')
    ? cleanRequester
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : cleanRequester;
  const words = namePart.split(/\s+/).filter(Boolean);
  const initials =
    words.length <= 1
      ? namePart.slice(0, 2).toUpperCase() || 'US'
      : `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase();

  const newTicket: AdminManagedSupportTicketRecord = {
    id: nextId,
    subject: cleanSubject,
    requesterName: namePart,
    requesterRole: 'Platform User',
    requesterInitials: initials,
    requesterEmail: cleanRequester.includes('@')
      ? cleanRequester
      : `${namePart.toLowerCase().replace(/\s+/g, '.')}@edvoskill.edu`,
    institution: cleanInstitution,
    category: input.category,
    priority,
    assignedAgent: 'Unassigned',
    status: 'New',
    createdAtLabel: 'Dec 6, Just now',
    orderRank: maxRank + 10,
    messages: [
      {
        id: `msg-${nextId}-1`,
        kind: 'requester',
        authorLabel: `${namePart} (Requester)`,
        timestamp: 'Dec 6 · Just now',
        body: cleanDesc,
      },
      {
        id: `msg-${nextId}-2`,
        kind: 'audit',
        authorLabel: `Ticket logged by ${actorName}`,
        timestamp: 'Dec 6 · Just now',
        body: `Created in ${input.category} queue with ${priority} priority.`,
      },
    ],
  };

  return {
    ticket: newTicket,
    payload: {
      ...payload,
      tickets: [newTicket, ...payload.tickets],
    },
  };
}

export function appendSupportTicketMessage(
  payload: AdminSupportWorkspacePayload,
  params: {
    ticketId: string;
    mode: 'public' | 'internal';
    body: string;
    actorName: string;
  }
): { payload: AdminSupportWorkspacePayload; error?: string } {
  const cleanBody = params.body.trim().slice(0, 2000);
  if (!cleanBody) {
    return { payload, error: 'Message content cannot be empty.' };
  }
  const target = payload.tickets.find((t) => t.id === params.ticketId);
  if (!target) {
    return { payload, error: 'Support ticket record not found.' };
  }

  const kind: AdminSupportMessageKind = params.mode === 'internal' ? 'internal' : 'public';
  const authorLabel =
    kind === 'internal'
      ? `Internal Note (${params.actorName}) — Not Visible to Requester`
      : `${params.actorName} (Support Agent · Public Reply)`;

  const nextTickets = payload.tickets.map((t) => {
    if (t.id !== params.ticketId) return t;
    const nextStatus: AdminSupportTicketStatus =
      kind === 'public' && t.status === 'New' ? 'Waiting for User' : t.status;
    return {
      ...t,
      status: nextStatus,
      messages: [
        ...t.messages,
        {
          id: `msg-${t.id}-${t.messages.length + 1}-${Date.now()}`,
          kind,
          authorLabel,
          timestamp: 'Dec 6 · Just now',
          body: cleanBody,
        },
      ],
    };
  });

  return {
    payload: {
      ...payload,
      tickets: nextTickets,
    },
  };
}

export type SupportActionType = 'assign' | 'escalate' | 'resolve' | 'priority';

export function applySupportTicketAction(
  payload: AdminSupportWorkspacePayload,
  params: {
    ticketIds: string[];
    action: SupportActionType;
    agentName?: string;
    priority?: AdminSupportTicketPriority;
    note?: string;
    actorName: string;
  }
): { payload: AdminSupportWorkspacePayload; error?: string } {
  if (!params.ticketIds || params.ticketIds.length === 0) {
    return { payload, error: 'Select at least one support ticket.' };
  }
  const idSet = new Set(params.ticketIds);
  const hasMatch = payload.tickets.some((t) => idSet.has(t.id));
  if (!hasMatch) {
    return { payload, error: 'Selected ticket record(s) not found.' };
  }

  const cleanNote = (params.note || '').trim().slice(0, 240);
  const targetAgent = (params.agentName || 'Marcus Vance').trim().slice(0, 80);
  const targetPriority: AdminSupportTicketPriority = params.priority || 'High';

  const nextTickets = payload.tickets.map((t) => {
    if (!idSet.has(t.id)) return t;

    let nextStatus = t.status;
    let nextAgent = t.assignedAgent;
    let nextPriority = t.priority;
    let auditSummary = '';

    if (params.action === 'assign') {
      nextAgent = targetAgent;
      if (nextStatus === 'New') nextStatus = 'Open';
      auditSummary = `Assigned to ${targetAgent} by ${params.actorName}.`;
    } else if (params.action === 'escalate') {
      nextStatus = 'Escalated';
      nextPriority = 'Urgent';
      auditSummary = `Ticket escalated to Urgent priority by ${params.actorName}.`;
    } else if (params.action === 'resolve') {
      nextStatus = 'Resolved';
      auditSummary = `Ticket marked Resolved by ${params.actorName}.`;
    } else if (params.action === 'priority') {
      nextPriority = targetPriority;
      auditSummary = `Priority updated to ${targetPriority} by ${params.actorName}.`;
    }

    const fullAuditBody = cleanNote ? `${auditSummary} Note: ${cleanNote}` : auditSummary;

    return {
      ...t,
      status: nextStatus,
      assignedAgent: nextAgent,
      priority: nextPriority,
      messages: [
        ...t.messages,
        {
          id: `msg-${t.id}-audit-${t.messages.length + 1}`,
          kind: 'internal' as const,
          authorLabel: `Internal Audit — Not Visible to Requester`,
          timestamp: 'Dec 6 · Just now',
          body: fullAuditBody,
        },
      ],
    };
  });

  return {
    payload: {
      ...payload,
      tickets: nextTickets,
    },
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildSupportReportCsv(tickets: AdminManagedSupportTicketRecord[]): string {
  const header = [
    'Ticket ID',
    'Subject',
    'Requester',
    'Role',
    'Institution',
    'Category',
    'Priority',
    'Assigned Agent',
    'Status',
    'Created',
  ].join(',');
  const rows = tickets.map((t) =>
    [
      t.id,
      t.subject,
      t.requesterName,
      t.requesterRole,
      t.institution,
      t.category,
      t.priority,
      t.assignedAgent,
      t.status,
      t.createdAtLabel,
    ]
      .map(escapeCsvCell)
      .join(',')
  );
  return [header, ...rows].join('\n');
}
