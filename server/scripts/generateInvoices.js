const mongoose = require('mongoose');
const Invoice = require('../models/invoice.model');
const InvoiceTransaction = require('../models/invoiceTransaction.model');

const generateInvoices = async ({
  rng,
  invoiceCandidates,
  now = new Date(),
  targetInvoices = 20000,
  batchSize = 5000,
}) => {
  let invoiceBatch = [];
  let txBatch = [];
  let totalInvoices = 0;
  let totalTransactions = 0;

  const count = Math.min(targetInvoices, invoiceCandidates.length);

  for (let i = 0; i < count; i += 1) {
    const candidate = invoiceCandidates[i];
    const invoiceId = new mongoose.Types.ObjectId();
    const amount = candidate.amount;

    const r = rng();
    let status = 'paid';
    if (r < 0.72) status = 'paid';
    else if (r < 0.85) status = 'pending';
    else if (r < 0.93) status = 'cancelled';
    else status = 'refunded';

    const createdMs = Math.min(
      now.getTime(),
      candidate.lastEnquiryAt.getTime() + Math.floor(rng() * 10 * 24 * 3600 * 1000)
    );

    let paidAt = null;
    let refundedAt = null;

    if (status === 'paid') {
      paidAt = new Date(createdMs);
      txBatch.push({
        invoiceId,
        type: 'payment',
        amount,
        occurredAt: paidAt,
      });
      totalTransactions += 1;

      // ~5% of paid invoices have a partial refund
      if (rng() < 0.05) {
        const refundMs = Math.min(
          now.getTime(),
          paidAt.getTime() + Math.floor((1 + rng() * 20) * 24 * 3600 * 1000)
        );
        refundedAt = new Date(refundMs);
        const partialRefund = Math.round(amount * (0.25 + rng() * 0.35));
        txBatch.push({
          invoiceId,
          type: 'refund',
          amount: partialRefund,
          occurredAt: refundedAt,
        });
        totalTransactions += 1;
      }
    } else if (status === 'refunded') {
      paidAt = new Date(createdMs);
      const refundMs = Math.min(
        now.getTime(),
        paidAt.getTime() + Math.floor((1 + rng() * 25) * 24 * 3600 * 1000)
      );
      refundedAt = new Date(refundMs);

      txBatch.push({
        invoiceId,
        type: 'payment',
        amount,
        occurredAt: paidAt,
      });
      totalTransactions += 1;

      // Full or partial refund
      const isPartial = rng() < 0.4;
      const refundAmount = isPartial
        ? Math.round(amount * (0.4 + rng() * 0.4))
        : amount;

      txBatch.push({
        invoiceId,
        type: 'refund',
        amount: refundAmount,
        occurredAt: refundedAt,
      });
      totalTransactions += 1;
    }

    invoiceBatch.push({
      _id: invoiceId,
      leadId: candidate.leadId,
      counsellorId: candidate.counsellorId,
      amount,
      status,
      paidAt,
      refundedAt,
    });
    totalInvoices += 1;

    if (invoiceBatch.length >= batchSize) {
      await Invoice.insertMany(invoiceBatch, { ordered: false });
      invoiceBatch = [];
    }
    if (txBatch.length >= batchSize) {
      await InvoiceTransaction.insertMany(txBatch, { ordered: false });
      txBatch = [];
    }
  }

  if (invoiceBatch.length > 0) {
    await Invoice.insertMany(invoiceBatch, { ordered: false });
  }
  if (txBatch.length > 0) {
    await InvoiceTransaction.insertMany(txBatch, { ordered: false });
  }

  return {
    totalInvoices,
    totalTransactions,
  };
};

module.exports = generateInvoices;
