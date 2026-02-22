const mongoose = require('mongoose');

const oauthProviderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    provider: {
      type: String,
      enum: ['google'],
      required: true,
    },
    providerId: {
      type: String,
      required: true,
    },
    email: {
      type: String,
      required: true,
    },
    accessToken: {
      type: String,
      select: false,
    },
  },
  { timestamps: true }
);

oauthProviderSchema.index({ provider: 1, providerId: 1 }, { unique: true });
oauthProviderSchema.index({ userId: 1 });

module.exports = mongoose.model('OAuthProvider', oauthProviderSchema);
