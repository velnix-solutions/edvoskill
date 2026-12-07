import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildFinancialReportCsv,
  buildTransactionsCsv,
  cloneAdminPaymentWorkspace,
  computePaymentOverviewMetrics,
  filterAndSortTransactions,
  submitRefundWorkflow,
} from './paymentManagementData';

test('cloneAdminPaymentWorkspace provides isolated transactions, refunds, invoices, and gateways', () => {
  const a = cloneAdminPaymentWorkspace();
  const b = cloneAdminPaymentWorkspace();
  assert.equal(a.transactions.length, 6);
  assert.equal(a.refunds.length, 2);
  assert.equal(a.invoices.length, 4);
  assert.equal(a.gateways.length, 3);
  a.transactions[0].customerName = 'Changed';
  assert.notEqual(b.transactions[0].customerName, 'Changed');
});

test('filterAndSortTransactions filters by status tab, method, search query, and amount sorting', () => {
  const { transactions } = cloneAdminPaymentWorkspace();

  const cardsOnly = filterAndSortTransactions(transactions, {
    tab: 'all',
    methodFilter: 'Card',
    searchQuery: '',
    sortBy: 'highest',
  });
  assert.equal(cardsOnly.length, 3);
  assert.equal(cardsOnly[0].id, 'TXN-904688');

  const pendingOnly = filterAndSortTransactions(transactions, {
    tab: 'Pending',
    methodFilter: 'all',
    searchQuery: 'Northbridge',
    sortBy: 'newest',
  });
  assert.equal(pendingOnly.length, 1);
  assert.equal(pendingOnly[0].id, 'TXN-904744');
});

test('computePaymentOverviewMetrics computes baseline 30d financial KPIs cleanly', () => {
  const { transactions, refunds } = cloneAdminPaymentWorkspace();
  const metrics = computePaymentOverviewMetrics(transactions, refunds, '30d');
  assert.equal(metrics.netRevenueUsd, 142860);
  assert.equal(metrics.successfulCount, 1248);
  assert.equal(metrics.pendingCount, 18);
  assert.equal(metrics.failedCount, 24);
  assert.equal(metrics.refundsCount, 31);
  assert.equal(metrics.avgTransactionUsd, 114.47);
});

test('submitRefundWorkflow submits pending refunds or eligible transactions and prevents duplicate refunds', () => {
  const initial = cloneAdminPaymentWorkspace();

  const reviewResult = submitRefundWorkflow(initial, {
    refundId: 'RFD-3091',
    reason: 'Confirmed duplicate billing',
    actorName: 'Marcus Vance',
  });
  assert.equal(reviewResult.error, undefined);
  assert.equal(reviewResult.payload.refunds.find((r) => r.id === 'RFD-3091')?.status, 'Submitted');

  const duplicate = submitRefundWorkflow(reviewResult.payload, {
    refundId: 'RFD-3091',
    actorName: 'Marcus Vance',
  });
  assert.ok(duplicate.error);

  const txnResult = submitRefundWorkflow(reviewResult.payload, {
    transactionId: 'TXN-904821',
    reason: 'Learner withdrew within 7 days',
    actorName: 'Marcus Vance',
  });
  assert.equal(txnResult.error, undefined);
  assert.equal(
    txnResult.payload.transactions.find((t) => t.id === 'TXN-904821')?.status,
    'Refunded'
  );
  assert.equal(
    txnResult.payload.invoices.find((i) => i.transactionId === 'TXN-904821')?.status,
    'Refunded'
  );
});

test('buildTransactionsCsv and buildFinancialReportCsv generate structured statements', () => {
  const payload = cloneAdminPaymentWorkspace();
  const csv = buildTransactionsCsv(payload.transactions);
  assert.equal(csv.split('\n').length, 7);
  assert.ok(csv.includes('TXN-904821'));

  const rep = buildFinancialReportCsv('Revenue Report', 'CSV', payload, '30d');
  assert.equal(rep.filename, 'Revenue_Report_Dec_2026.csv');
  assert.ok(rep.content.includes('Net Revenue,142860.00'));
});
