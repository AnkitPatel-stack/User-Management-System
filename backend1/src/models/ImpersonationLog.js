const mongoose = require('mongoose');

const impersonationLogSchema = new mongoose.Schema(
  {
    adminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    targetUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    startedAt: {
      type: Date,
      default: Date.now,
    },
    endedAt: {
      type: Date,
      default: null,
    },
    ipAddress: {
      type: String,
    },
    userAgent: {
      type: String,
    },
  },
  { timestamps: true }
);

impersonationLogSchema.index({ adminId: 1 });
impersonationLogSchema.index({ targetUserId: 1 });
impersonationLogSchema.index({ startedAt: -1 });

module.exports = mongoose.model('ImpersonationLog', impersonationLogSchema);
