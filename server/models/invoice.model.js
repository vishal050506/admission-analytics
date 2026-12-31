const mongoose = require('mongoose');

const INVOICE_STATUSES = ['paid', 'pending', 'refunded', 'cancelled'];

const invoiceSchema = new mongoose.Schema(
  {
    leadId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      required: [true, 'Lead reference is required'],
    },
    counsellorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Counsellor reference is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Invoice amount is required'],
      min: [0, 'Invoice amount cannot be negative'],
    },
    status: {
      type: String,
      enum: INVOICE_STATUSES,
      required: [true, 'Invoice status is required'],
      default: 'pending',
    },
    paidAt: {
      type: Date,
      default: null,
    },
    refundedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

invoiceSchema.index({ status: 1, paidAt: -1 });
invoiceSchema.index({ counsellorId: 1, status: 1, paidAt: -1 });
invoiceSchema.index({ leadId: 1 });
invoiceSchema.index({ refundedAt: -1 });

const Invoice = mongoose.model('Invoice', invoiceSchema);

module.exports = Invoice;
module.exports.INVOICE_STATUSES = INVOICE_STATUSES;
