const mongoose = require('mongoose');

const LEAD_STATUSES = ['new', 'open', 'admitted', 'lost'];

const leadSchema = new mongoose.Schema(
  {
    normalizedPhone: {
      type: String,
      required: [true, 'Normalized phone number is required'],
      unique: true,
      trim: true,
    },
    studentName: {
      type: String,
      trim: true,
      default: null,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Lead owner is required'],
    },
    currentTeamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: [true, 'Current team is required'],
    },
    boardTeamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: [true, 'Board team is required'],
    },
    source: {
      type: String,
      trim: true,
      default: null,
    },
    program: {
      type: String,
      trim: true,
      default: null,
    },
    location: {
      type: String,
      trim: true,
      default: null,
    },
    status: {
      type: String,
      enum: LEAD_STATUSES,
      required: [true, 'Lead status is required'],
      default: 'new',
    },
    expectedValue: {
      type: Number,
      min: 0,
      default: 0,
    },
    lastEnquiryAt: {
      type: Date,
      required: [true, 'Last enquiry timestamp is required'],
    },
  },
  {
    timestamps: true,
  }
);

leadSchema.index({ ownerId: 1, status: 1, lastEnquiryAt: -1 });
leadSchema.index({ boardTeamId: 1, status: 1, lastEnquiryAt: -1 });
leadSchema.index({ source: 1, program: 1, lastEnquiryAt: -1 });
leadSchema.index({ lastEnquiryAt: -1 });

const Lead = mongoose.model('Lead', leadSchema);

module.exports = Lead;
module.exports.LEAD_STATUSES = LEAD_STATUSES;
