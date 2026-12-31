const mongoose = require('mongoose');

const teamMembershipSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    teamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: [true, 'Team reference is required'],
    },
    validFrom: {
      type: Date,
      required: [true, 'Membership validFrom date is required'],
    },
    validTo: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

teamMembershipSchema.index({ userId: 1, validFrom: -1 });
teamMembershipSchema.index({ teamId: 1, validFrom: 1, validTo: 1 });
teamMembershipSchema.index({ userId: 1, validTo: 1 });

const TeamMembership = mongoose.model('TeamMembership', teamMembershipSchema);

module.exports = TeamMembership;
