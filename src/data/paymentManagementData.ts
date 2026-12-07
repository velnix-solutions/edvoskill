import {
  AdminFinancialReportType,
  AdminGatewayChannelStatus,
  AdminManagedInvoiceRecord,
  AdminManagedRefundRecord,
  AdminManagedTransactionRecord,
  AdminPaymentDateRange,
  AdminPaymentMethod,
  AdminPaymentOverviewMetrics,
  AdminPaymentSortBy,
  AdminPaymentTabId,
  AdminPaymentWorkspacePayload,
  PlatformAnalyticsExportFormat,
} from '../types/edvoskill';

export const ADMIN_PAYMENT_METHODS: AdminPaymentMethod[] = [
  'Card',
  'Digital Wallet',
  'Bank Transfer',
];

export const ADMIN_FINANCIAL_REPORT_TYPES: AdminFinancialReportType[] = [
  'Revenue Report',
  'Transaction Report',
  'Refund Report',
  'Invoice Report',
];

export const ADMIN_PAYMENT_DATE_RANGE_LABELS: Record<AdminPaymentDateRange, string> = {
  '30d': 'Last 30 Days (Nov 6 – Dec 6, 2026)',
  '7d': 'Last 7 Days (Nov 29 – Dec 6, 2026)',
  '90d': 'Last 90 Days (Sep 7 – Dec 6, 2026)',
  '12m': 'Last 12 Months (Dec 2025 – Dec 2026)',
};

export const INITIAL_ADMIN_TRANSACTIONS: AdminManagedTransactionRecord[] = [
  {
    id: 'TXN-904821',
    customerName: 'Elena Rostova',
    customerId: 'USR-4012',
    customerEmail: 'elena.rostova@northbridge.edu',
    institution: 'Northbridge Academy',
    description: 'Applied AI & Distributed Systems',
    subtotalUsd: 279,
    discountUsd: 30,
    taxUsd: 0,
    amountUsd: 249,
    gatewayFeeUsd: 7.52,
    netSettlementUsd: 241.48,
    method: 'Card',
    methodDetail: 'Card (•••• 4242)',
    invoiceId: 'INV-2026-8841',
    date: 'Dec 6, 2026',
    orderRank: 600,
    status: 'Successful',
    timeline: [
      { label: 'Settlement confirmed by payment provider', timestamp: 'Dec 6, 2026 · 09:42 UTC' },
      { label: 'Payment authorization verified', timestamp: 'Dec 6, 2026 · 09:41 UTC' },
      { label: 'Checkout session initiated', timestamp: 'Dec 6, 2026 · 09:40 UTC' },
    ],
  },
  {
    id: 'TXN-904795',
    customerName: 'Marcus Sterling',
    customerId: 'USR-4088',
    customerEmail: 'm.sterling@pacifictech.edu',
    institution: 'Pacific Institute of Tech',
    description: 'Cloud Data Engineering Track',
    subtotalUsd: 199,
    discountUsd: 0,
    taxUsd: 0,
    amountUsd: 199,
    gatewayFeeUsd: 6.07,
    netSettlementUsd: 192.93,
    method: 'Digital Wallet',
    methodDetail: 'Digital Wallet (Express)',
    invoiceId: 'INV-2026-8834',
    date: 'Dec 6, 2026',
    orderRank: 500,
    status: 'Successful',
    timeline: [
      { label: 'Settlement confirmed by wallet provider', timestamp: 'Dec 6, 2026 · 07:15 UTC' },
      { label: 'Wallet token verified', timestamp: 'Dec 6, 2026 · 07:14 UTC' },
    ],
  },
  {
    id: 'TXN-904744',
    customerName: 'Northbridge Academy',
    customerId: 'INS-1042',
    customerEmail: 'billing@northbridge.edu',
    institution: 'Northbridge Academy',
    description: 'Institutional Seat License (25)',
    subtotalUsd: 3420,
    discountUsd: 0,
    taxUsd: 0,
    amountUsd: 3420,
    gatewayFeeUsd: 25,
    netSettlementUsd: 3395,
    method: 'Bank Transfer',
    methodDetail: 'ACH Wire (•••• 8910)',
    invoiceId: 'INV-2026-8820',
    date: 'Dec 5, 2026',
    orderRank: 400,
    status: 'Pending',
    timeline: [
      { label: 'ACH clearing pending settlement confirmation', timestamp: 'Dec 5, 2026 · 16:22 UTC' },
      { label: 'Institutional purchase order verified', timestamp: 'Dec 5, 2026 · 14:10 UTC' },
    ],
  },
  {
    id: 'TXN-904712',
    customerName: 'Liam Chen',
    customerId: 'USR-3890',
    customerEmail: 'liam.chen@pacifictech.edu',
    institution: 'Pacific Institute of Tech',
    description: 'Full-Stack TypeScript Patterns',
    subtotalUsd: 149,
    discountUsd: 0,
    taxUsd: 0,
    amountUsd: 149,
    gatewayFeeUsd: 4.62,
    netSettlementUsd: 144.38,
    method: 'Card',
    methodDetail: 'Card (•••• 1184)',
    invoiceId: 'INV-2026-8807',
    date: 'Dec 5, 2026',
    orderRank: 300,
    status: 'Refunded',
    timeline: [
      { label: 'Refund settled with card issuer', timestamp: 'Dec 5, 2026 · 19:05 UTC' },
      { label: 'Duplicate order refund approved', timestamp: 'Dec 5, 2026 · 18:10 UTC' },
    ],
  },
  {
    id: 'TXN-904688',
    customerName: 'Sofia Alvarez',
    customerId: 'USR-3744',
    customerEmail: 'sofia.alvarez@apexglobal.io',
    institution: 'Apex Global Training',
    description: 'Enterprise Cybersecurity Ops',
    subtotalUsd: 299,
    discountUsd: 0,
    taxUsd: 0,
    amountUsd: 299,
    gatewayFeeUsd: 0,
    netSettlementUsd: 0,
    method: 'Card',
    methodDetail: 'Card (•••• 9921)',
    invoiceId: 'INV-2026-8792',
    date: 'Dec 4, 2026',
    orderRank: 200,
    status: 'Failed',
    timeline: [
      { label: 'Provider declined authorization (insufficient funds)', timestamp: 'Dec 4, 2026 · 21:08 UTC' },
      { label: 'Checkout session initiated', timestamp: 'Dec 4, 2026 · 21:07 UTC' },
    ],
  },
  {
    id: 'TXN-904610',
    customerName: 'David Kim',
    customerId: 'USR-3619',
    customerEmail: 'd.kim@meridian.edu',
    institution: 'Meridian Business School',
    description: 'AI Product Leadership',
    subtotalUsd: 179,
    discountUsd: 0,
    taxUsd: 0,
    amountUsd: 179,
    gatewayFeeUsd: 5.49,
    netSettlementUsd: 173.51,
    method: 'Digital Wallet',
    methodDetail: 'Digital Wallet (Express)',
    invoiceId: 'INV-2026-8765',
    date: 'Dec 4, 2026',
    orderRank: 100,
    status: 'Successful',
    timeline: [
      { label: 'Settlement confirmed by wallet provider', timestamp: 'Dec 4, 2026 · 11:32 UTC' },
      { label: 'Checkout session initiated', timestamp: 'Dec 4, 2026 · 11:31 UTC' },
    ],
  },
];

export const INITIAL_ADMIN_REFUNDS: AdminManagedRefundRecord[] = [
  {
    id: 'RFD-3091',
    transactionId: 'TXN-904712',
    customerName: 'Liam Chen',
    amountUsd: 149,
    refundableUsd: 149,
    reason: 'Duplicate enrollment order',
    requestedAt: 'Dec 5, 2026',
    status: 'Under Review',
  },
  {
    id: 'RFD-3088',
    transactionId: 'TXN-904519',
    customerName: 'Maya Patel',
    amountUsd: 199,
    refundableUsd: 0,
    reason: 'Course schedule conflict',
    requestedAt: 'Dec 3, 2026',
    status: 'Refunded',
  },
];

export const INITIAL_ADMIN_INVOICES: AdminManagedInvoiceRecord[] = [
  {
    id: 'INV-2026-8841',
    transactionId: 'TXN-904821',
    customerName: 'Elena Rostova',
    purchaseTitle: 'Applied AI & Distributed Systems',
    amountUsd: 249,
    issueDate: 'Dec 6, 2026',
    status: 'Paid',
  },
  {
    id: 'INV-2026-8834',
    transactionId: 'TXN-904795',
    customerName: 'Marcus Sterling',
    purchaseTitle: 'Cloud Data Engineering Track',
    amountUsd: 199,
    issueDate: 'Dec 6, 2026',
    status: 'Paid',
  },
  {
    id: 'INV-2026-8820',
    transactionId: 'TXN-904744',
    customerName: 'Northbridge Academy',
    purchaseTitle: 'Institutional Seat License (25)',
    amountUsd: 3420,
    issueDate: 'Dec 5, 2026',
    status: 'Pending',
  },
  {
    id: 'INV-2026-8807',
    transactionId: 'TXN-904712',
    customerName: 'Liam Chen',
    purchaseTitle: 'Full-Stack TypeScript Patterns',
    amountUsd: 149,
    issueDate: 'Dec 5, 2026',
    status: 'Refunded',
  },
];

export const INITIAL_GATEWAY_CHANNELS: AdminGatewayChannelStatus[] = [
  {
    id: 'gw-cards',
    name: 'Card Payments',
    badgeLabel: 'Connected',
    badgeTone: 'success',
    description: 'Supports major credit/debit cards in USD, EUR, and GBP with 3DS verification.',
    summaryLine: '97.2% success rate · Synced 2m ago',
  },
  {
    id: 'gw-wallets',
    name: 'Digital Wallets',
    badgeLabel: 'Active',
    badgeTone: 'success',
    description: 'Express checkout wallets for individual student course enrollments.',
    summaryLine: '98.1% success rate · Synced 2m ago',
  },
  {
    id: 'gw-bank',
    name: 'Bank Transfers',
    badgeLabel: 'Settlement Delay',
    badgeTone: 'warning',
    description: 'Institutional invoice settlement via ACH and SEPA wire transfers.',
    summaryLine: '2–3 business days settlement',
  },
];

export function cloneAdminPaymentWorkspace(): AdminPaymentWorkspacePayload {
  return {
    transactions: INITIAL_ADMIN_TRANSACTIONS.map((t) => ({
      ...t,
      timeline: t.timeline.map((e) => ({ ...e })),
    })),
    refunds: INITIAL_ADMIN_REFUNDS.map((r) => ({ ...r })),
    invoices: INITIAL_ADMIN_INVOICES.map((inv) => ({ ...inv })),
    gateways: INITIAL_GATEWAY_CHANNELS.map((gw) => ({ ...gw })),
  };
}

export function computePaymentOverviewMetrics(
  transactions: AdminManagedTransactionRecord[],
  refunds: AdminManagedRefundRecord[],
  dateRange: AdminPaymentDateRange
): AdminPaymentOverviewMetrics {
  const scaleMap: Record<AdminPaymentDateRange, number> = {
    '7d': 0.28,
    '30d': 1,
    '90d': 2.85,
    '12m': 10.4,
  };
  const scale = scaleMap[dateRange] || 1;

  const seededRefundedTotal = INITIAL_ADMIN_REFUNDS.filter(
    (r) => r.status === 'Refunded' || r.status === 'Submitted'
  ).reduce((sum, r) => sum + r.amountUsd, 0);
  const currentRefundedTotal = refunds
    .filter((r) => r.status === 'Refunded' || r.status === 'Submitted')
    .reduce((sum, r) => sum + r.amountUsd, 0);
  const extraRefundUsd = currentRefundedTotal - seededRefundedTotal;
  const extraRefundCount =
    refunds.filter((r) => r.status === 'Refunded' || r.status === 'Submitted').length -
    INITIAL_ADMIN_REFUNDS.filter((r) => r.status === 'Refunded' || r.status === 'Submitted').length;

  const grossCollectedUsd = Math.round(151240 * scale);
  const gatewayFeesUsd = Math.round(4190 * scale);
  const processedRefundsUsd = Math.max(0, Math.round(4190 * scale) + extraRefundUsd);
  const netRevenueUsd = Math.max(0, grossCollectedUsd - processedRefundsUsd - gatewayFeesUsd);

  const successfulCount = Math.max(
    0,
    Math.round(1248 * scale) +
      (transactions.filter((t) => t.status === 'Successful').length -
        INITIAL_ADMIN_TRANSACTIONS.filter((t) => t.status === 'Successful').length)
  );
  const pendingCount = Math.max(
    0,
    Math.round(18 * scale) +
      (transactions.filter((t) => t.status === 'Pending').length -
        INITIAL_ADMIN_TRANSACTIONS.filter((t) => t.status === 'Pending').length)
  );
  const failedCount = Math.max(
    0,
    Math.round(24 * scale) +
      (transactions.filter((t) => t.status === 'Failed').length -
        INITIAL_ADMIN_TRANSACTIONS.filter((t) => t.status === 'Failed').length)
  );
  const refundsCount = Math.max(0, Math.round(31 * scale) + extraRefundCount);

  return {
    netRevenueUsd,
    grossCollectedUsd,
    processedRefundsUsd,
    gatewayFeesUsd,
    totalTransactionsCount: successfulCount + pendingCount + failedCount,
    successfulCount,
    pendingCount,
    pendingVolumeUsd: Math.round(3420 * scale),
    failedCount,
    refundsCount,
    avgTransactionUsd:
      successfulCount > 0 ? Number((netRevenueUsd / successfulCount).toFixed(2)) : 114.47,
  };
}

export interface TransactionFilterOptions {
  tab: AdminPaymentTabId;
  methodFilter: string;
  searchQuery: string;
  sortBy: AdminPaymentSortBy;
}

export function filterAndSortTransactions(
  transactions: AdminManagedTransactionRecord[],
  options: TransactionFilterOptions
): AdminManagedTransactionRecord[] {
  const q = options.searchQuery.trim().toLowerCase();

  const filtered = transactions.filter((txn) => {
    if (options.tab !== 'all' && txn.status !== options.tab) return false;
    if (options.methodFilter !== 'all' && txn.method !== options.methodFilter) return false;
    if (q) {
      const hay = `${txn.id} ${txn.customerName} ${txn.description} ${txn.invoiceId} ${txn.institution}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  if (options.sortBy === 'highest') {
    return [...filtered].sort((a, b) => b.amountUsd - a.amountUsd);
  }
  if (options.sortBy === 'lowest') {
    return [...filtered].sort((a, b) => a.amountUsd - b.amountUsd);
  }
  return [...filtered].sort((a, b) => b.orderRank - a.orderRank);
}

export function submitRefundWorkflow(
  payload: AdminPaymentWorkspacePayload,
  params: { refundId?: string; transactionId?: string; reason?: string; actorName: string }
): { payload: AdminPaymentWorkspacePayload; error?: string; refundId?: string } {
  const cleanReason = (params.reason || '').trim() || 'Administrator approved refund submission';
  const targetRefund = params.refundId
    ? payload.refunds.find((r) => r.id === params.refundId)
    : payload.refunds.find((r) => r.transactionId === params.transactionId);

  const targetTxnId = targetRefund?.transactionId || params.transactionId || '';
  const targetTxn = payload.transactions.find((t) => t.id === targetTxnId);

  if (targetRefund) {
    if (targetRefund.status === 'Refunded' || targetRefund.status === 'Submitted') {
      return { payload, error: 'Refund has already been submitted to the payment provider.' };
    }
    if (targetRefund.refundableUsd <= 0) {
      return { payload, error: 'No remaining refundable balance for this transaction.' };
    }

    const nextRefunds = payload.refunds.map((r) =>
      r.id === targetRefund.id
        ? { ...r, status: 'Submitted' as const, refundableUsd: 0 }
        : r
    );
    const nextTransactions = payload.transactions.map((t) =>
      t.id === targetRefund.transactionId
        ? {
            ...t,
            status: 'Refunded' as const,
            timeline: [
              {
                label: `Refund ${targetRefund.id} submitted by ${params.actorName} — ${cleanReason}`,
                timestamp: 'Dec 6, 2026 · Just now',
              },
              ...t.timeline,
            ],
          }
        : t
    );
    const nextInvoices = payload.invoices.map((inv) =>
      inv.transactionId === targetRefund.transactionId ? { ...inv, status: 'Refunded' as const } : inv
    );

    return {
      refundId: targetRefund.id,
      payload: {
        ...payload,
        refunds: nextRefunds,
        transactions: nextTransactions,
        invoices: nextInvoices,
      },
    };
  }

  if (!targetTxn) {
    return { payload, error: 'Transaction record not found for refund.' };
  }
  if (targetTxn.status !== 'Successful') {
    return { payload, error: 'Only settled successful transactions are eligible for refund.' };
  }

  const newRefundId = `RFD-${3092 + payload.refunds.length}`;
  const newRefund: AdminManagedRefundRecord = {
    id: newRefundId,
    transactionId: targetTxn.id,
    customerName: targetTxn.customerName,
    amountUsd: targetTxn.amountUsd,
    refundableUsd: 0,
    reason: cleanReason,
    requestedAt: 'Dec 6, 2026',
    status: 'Submitted',
  };

  const nextTransactions = payload.transactions.map((t) =>
    t.id === targetTxn.id
      ? {
          ...t,
          status: 'Refunded' as const,
          timeline: [
            {
              label: `Refund ${newRefundId} submitted to provider by ${params.actorName}`,
              timestamp: 'Dec 6, 2026 · Just now',
            },
            ...t.timeline,
          ],
        }
      : t
  );
  const nextInvoices = payload.invoices.map((inv) =>
    inv.transactionId === targetTxn.id ? { ...inv, status: 'Refunded' as const } : inv
  );

  return {
    refundId: newRefundId,
    payload: {
      ...payload,
      refunds: [newRefund, ...payload.refunds],
      transactions: nextTransactions,
      invoices: nextInvoices,
    },
  };
}

function escapeCsvCell(value: string | number): string {
  const text = String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildTransactionsCsv(transactions: AdminManagedTransactionRecord[]): string {
  const header = [
    'Transaction ID',
    'Customer',
    'Description',
    'Amount (USD)',
    'Method',
    'Invoice ID',
    'Date',
    'Status',
  ];
  const rows = transactions.map((t) =>
    [t.id, t.customerName, t.description, t.amountUsd.toFixed(2), t.method, t.invoiceId, t.date, t.status]
      .map(escapeCsvCell)
      .join(',')
  );
  return [header.join(','), ...rows].join('\n');
}

export function buildFinancialReportCsv(
  reportType: AdminFinancialReportType,
  format: PlatformAnalyticsExportFormat,
  payload: AdminPaymentWorkspacePayload,
  dateRange: AdminPaymentDateRange
): { filename: string; content: string } {
  const slug = reportType.replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '');
  const filename = `${slug}_Dec_2026.${format.toLowerCase()}`;
  const metrics = computePaymentOverviewMetrics(payload.transactions, payload.refunds, dateRange);

  if (reportType === 'Transaction Report') {
    return { filename, content: buildTransactionsCsv(payload.transactions) };
  }

  if (reportType === 'Refund Report') {
    const header = ['Refund ID', 'Transaction ID', 'Customer', 'Amount (USD)', 'Reason', 'Requested', 'Status'];
    const rows = payload.refunds.map((r) =>
      [r.id, r.transactionId, r.customerName, r.amountUsd.toFixed(2), r.reason, r.requestedAt, r.status]
        .map(escapeCsvCell)
        .join(',')
    );
    return { filename, content: [header.join(','), ...rows].join('\n') };
  }

  if (reportType === 'Invoice Report') {
    const header = ['Invoice #', 'Transaction ID', 'Customer', 'Purchase', 'Amount (USD)', 'Issue Date', 'Status'];
    const rows = payload.invoices.map((inv) =>
      [inv.id, inv.transactionId, inv.customerName, inv.purchaseTitle, inv.amountUsd.toFixed(2), inv.issueDate, inv.status]
        .map(escapeCsvCell)
        .join(',')
    );
    return { filename, content: [header.join(','), ...rows].join('\n') };
  }

  const lines = [
    'Metric,Value (USD)',
    `Gross Collected,${metrics.grossCollectedUsd.toFixed(2)}`,
    `Processed Refunds,-${metrics.processedRefundsUsd.toFixed(2)}`,
    `Gateway Fees,-${metrics.gatewayFeesUsd.toFixed(2)}`,
    `Net Revenue,${metrics.netRevenueUsd.toFixed(2)}`,
    `Average Transaction,${metrics.avgTransactionUsd.toFixed(2)}`,
  ];
  return { filename, content: lines.join('\n') };
}
