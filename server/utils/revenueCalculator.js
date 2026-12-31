const { getBusinessMonth } = require('./businessDate');

const EXCLUDED_INVOICE_STATUSES = ['cancelled', 'pending'];

/**
 * MongoDB aggregation expression for signed transaction amount:
 * payments add (+amount), refunds subtract (-amount).
 */
const buildSignedTransactionAmountExpr = () => ({
  $cond: [
    { $eq: ['$type', 'refund'] },
    { $multiply: ['$amount', -1] },
    '$amount',
  ],
});

/**
 * Pure JS net revenue calculator for unit verification and summaries.
 * - Excludes cancelled and pending invoices
 * - Payments add to revenue in their business month
 * - Refunds reduce revenue in the business month they occur
 */
const calculateNetRevenueByMonth = (transactions, invoiceStatusById = new Map()) => {
  const monthly = new Map();
  let totalRevenue = 0;
  let totalRefunds = 0;

  for (const tx of transactions) {
    const invStatus = invoiceStatusById.get(String(tx.invoiceId));
    if (invStatus && EXCLUDED_INVOICE_STATUSES.includes(invStatus)) {
      continue;
    }

    const month = getBusinessMonth(tx.occurredAt);
    const prev = monthly.get(month) || 0;

    if (tx.type === 'payment') {
      monthly.set(month, prev + tx.amount);
      totalRevenue += tx.amount;
    } else if (tx.type === 'refund') {
      monthly.set(month, prev - tx.amount);
      totalRevenue -= tx.amount;
      totalRefunds += tx.amount;
    }
  }

  return {
    totalRevenue,
    totalRefunds,
    byMonth: Object.fromEntries(
      [...monthly.entries()].sort(([a], [b]) => a.localeCompare(b))
    ),
  };
};

module.exports = {
  EXCLUDED_INVOICE_STATUSES,
  buildSignedTransactionAmountExpr,
  calculateNetRevenueByMonth,
};
