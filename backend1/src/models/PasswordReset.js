const mongoose = require('mongoose');
const crypto = require('crypto');

const passwordResetSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  token: {
    type: String,
    required: true,
  },
  expiresAt: {
    type: Date,
    required: true,
    default: () => new Date(Date.now() + 15 * 60 * 1000), // 15 minutes
  },
  used: {
    type: Boolean,
    default: false,
  },
});

passwordResetSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // TTL index
passwordResetSchema.index({ token: 1 });
passwordResetSchema.index({ userId: 1 });

passwordResetSchema.statics.createToken = function (userId) {
  const token = crypto.randomBytes(32).toString('hex');
  return this.create({ userId, token });
};

module.exports = mongoose.model('PasswordReset', passwordResetSchema);
