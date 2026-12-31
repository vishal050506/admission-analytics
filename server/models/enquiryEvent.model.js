const mongoose = require('mongoose');

const enquiryEventSchema = new mongoose.Schema(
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
    occurredAt: {
      type: Date,
      required: [true, 'Enquiry timestamp is required'],
    },
  },
  {
    timestamps: true,
  }
);

enquiryEventSchema.index({ occurredAt: -1, counsellorId: 1 });
enquiryEventSchema.index({ counsellorId: 1, occurredAt: -1 });
enquiryEventSchema.index({ leadId: 1, occurredAt: -1 });
enquiryEventSchema.index({ source: 1, occurredAt: -1 });
enquiryEventSchema.index({ program: 1, occurredAt: -1 });

const EnquiryEvent = mongoose.model('EnquiryEvent', enquiryEventSchema);

module.exports = EnquiryEvent;
