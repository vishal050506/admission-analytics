const mongoose = require('mongoose');

const TRANSACTION_TYPES = ['payment', 'refund'];

const invoiceTransactionSchema = new mongoose.Schema(
  {
    invoiceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Invoice',
      required: [true, 'Invoice reference is required'],
    },
    type: {
      type: String,
      enum: TRANSACTION_TYPES,
      required: [true, 'Transaction type is required'],
    },
    amount: {
      type: Number,
      required: [true, 'Transaction amount is required'],
      min: [0, 'Transaction amount cannot be negative'],
    },
    occurredAt: {
      type: Date,
      required: [true, 'Transaction timestamp is required'],
    },
  },
  {
    timestamps: true,
  }
);

invoiceTransactionSchema.index({ invoiceId: 1, occurredAt: -1 });
invoiceTransactionSchema.index({ type: 1, occurredAt: -1 });

const InvoiceTransaction = mongoose.model(
  'InvoiceTransaction',
  invoiceTransactionSchema
);

module.exports = InvoiceTransaction;
module.exports.TRANSACTION_TYPES = TRANSACTION_TYPES;
