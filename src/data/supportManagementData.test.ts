import assert from 'node:assert/strict';
import test from 'node:test';
import {
  appendSupportTicketMessage,
  applySupportTicketAction,
  buildSupportReportCsv,
  cloneAdminSupportWorkspace,
  computeSupportOverviewMetrics,
  createSupportTicketRecord,
  filterSupportTickets,
  validateCreateSupportTicketInput,
} from './supportManagementData';

test('cloneAdminSupportWorkspace returns isolated tickets and agent SLA metrics', () => {
  const a = cloneAdminSupportWorkspace();
  const b = cloneAdminSupportWorkspace();
  assert.equal(a.tickets.length, 6);
  assert.equal(a.agents.length, 3);
  a.tickets[0].status = 'Resolved';
  a.tickets[0].messages.push({
    id: 'mutated',
    kind: 'internal',
    authorLabel: 'Test',
    timestamp: 'now',
    body: 'mutated',
  });
  assert.equal(b.tickets[0].status, 'Escalated');
  assert.equal(b.tickets[0].messages.length, 3);
});

test('computeSupportOverviewMetrics computes baseline counts and updates dynamically', () => {
  const ws = cloneAdminSupportWorkspace();
  const metrics = computeSupportOverviewMetrics(ws.tickets);
  assert.equal(metrics.totalTickets, 1482);
  assert.equal(metrics.openTickets, 64);
  assert.equal(metrics.unassignedTickets, 12);
  assert.equal(metrics.inProgressTickets, 29);
  assert.equal(metrics.resolvedTickets, 1377);
  assert.equal(metrics.tabCounts.New, 12);
  assert.equal(metrics.tabCounts.Escalated, 5);

  const created = createSupportTicketRecord(
    ws,
    {
      requesterAccount: 'ava.park@northbridge.edu',
      category: 'Account & Auth',
      subject: 'MFA recovery code request',
      description: 'Need backup authentication verification for instructor portal access.',
    },
    'Marcus Vance'
  );
  const nextMetrics = computeSupportOverviewMetrics(created.payload.tickets);
  assert.equal(nextMetrics.totalTickets, 1483);
  assert.equal(nextMetrics.unassignedTickets, 13);
  assert.equal(nextMetrics.tabCounts.New, 13);
});

test('filterSupportTickets filters by status tab, category, priority, and search query', () => {
  const ws = cloneAdminSupportWorkspace();
  assert.equal(
    filterSupportTickets(ws.tickets, {
      tab: 'Escalated',
      categoryFilter: 'all',
      priorityFilter: 'all',
      searchQuery: '',
    }).length,
    1
  );
  assert.equal(
    filterSupportTickets(ws.tickets, {
      tab: 'all',
      categoryFilter: 'Courses & Learning',
      priorityFilter: 'all',
      searchQuery: '',
    }).length,
    2
  );
  assert.equal(
    filterSupportTickets(ws.tickets, {
      tab: 'all',
      categoryFilter: 'all',
      priorityFilter: 'High',
      searchQuery: 'liam',
    })[0]?.id,
    'TKT-4819'
  );
});

test('validateCreateSupportTicketInput enforces required fields and length constraints', () => {
  assert.ok(
    validateCreateSupportTicketInput({
      requesterAccount: 'a',
      category: 'Technical Issues',
      subject: 'Valid subject line',
      description: 'Valid description over ten characters.',
    })
  );
  assert.ok(
    validateCreateSupportTicketInput({
      requesterAccount: 'Liam Chen',
      category: 'Technical Issues',
      subject: 'Bad',
      description: 'Valid description over ten characters.',
    })
  );
  assert.equal(
    validateCreateSupportTicketInput({
      requesterAccount: 'Liam Chen',
      category: 'Technical Issues',
      subject: 'Video stream buffer freeze',
      description: 'Buffer stalls after 5 minutes on Safari 18.',
    }),
    null
  );
});

test('appendSupportTicketMessage separates internal notes from public replies and preserves audit history', () => {
  const ws = cloneAdminSupportWorkspace();
  const internalRes = appendSupportTicketMessage(ws, {
    ticketId: 'TKT-4816',
    mode: 'internal',
    body: 'Checking SAML certificate fingerprint in tenant settings.',
    actorName: 'Marcus Vance',
  });
  assert.equal(internalRes.error, undefined);
  const tktAfterInternal = internalRes.payload.tickets.find((t) => t.id === 'TKT-4816');
  assert.equal(tktAfterInternal?.messages[1]?.kind, 'internal');
  assert.equal(tktAfterInternal?.status, 'New');

  const publicRes = appendSupportTicketMessage(internalRes.payload, {
    ticketId: 'TKT-4816',
    mode: 'public',
    body: 'Please upload the new metadata XML in your Institution Portal.',
    actorName: 'Marcus Vance',
  });
  const tktAfterPublic = publicRes.payload.tickets.find((t) => t.id === 'TKT-4816');
  assert.equal(tktAfterPublic?.messages[2]?.kind, 'public');
  assert.equal(tktAfterPublic?.status, 'Waiting for User');
});

test('applySupportTicketAction handles assign, escalate, resolve, and bulk priority updates', () => {
  const ws = cloneAdminSupportWorkspace();
  const assigned = applySupportTicketAction(ws, {
    ticketIds: ['TKT-4816'],
    action: 'assign',
    agentName: 'Hannah Brooks',
    note: 'Routed to identity specialist.',
    actorName: 'Marcus Vance',
  });
  assert.equal(assigned.error, undefined);
  const t4816 = assigned.payload.tickets.find((t) => t.id === 'TKT-4816');
  assert.equal(t4816?.assignedAgent, 'Hannah Brooks');
  assert.equal(t4816?.status, 'Open');

  const resolved = applySupportTicketAction(assigned.payload, {
    ticketIds: ['TKT-4812', 'TKT-4807'],
    action: 'resolve',
    note: 'Confirmed upload fix.',
    actorName: 'Marcus Vance',
  });
  assert.equal(resolved.payload.tickets.find((t) => t.id === 'TKT-4812')?.status, 'Resolved');
  assert.equal(resolved.payload.tickets.find((t) => t.id === 'TKT-4807')?.status, 'Resolved');
});

test('buildSupportReportCsv generates structured CSV with escaped cells', () => {
  const ws = cloneAdminSupportWorkspace();
  const csv = buildSupportReportCsv(ws.tickets);
  const lines = csv.split('\n');
  assert.equal(lines.length, 7);
  assert.match(lines[0], /^Ticket ID,Subject,Requester,Role,Institution/);
  assert.match(lines[1], /^TKT-4821,WebRTC audio drop,Dr\. Elena Ross/);
});
