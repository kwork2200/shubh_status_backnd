import { Schema, model } from 'mongoose';

const settingsSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, default: 'app' },
    homeAd: {
      enabled: { type: Boolean, default: false },
      title: { type: String, default: '' },
      text: { type: String, default: '' },
      button: { type: String, default: '' },
      link: { type: String, default: '' },
    },
    profileMenu: { type: Schema.Types.Mixed, default: [] },
    support: { type: Schema.Types.Mixed, default: [] },
    policies: { type: Schema.Types.Mixed, default: [] },
    minAppVersion: { type: String, default: '1.0.0' },
    forceUpdate: { type: Boolean, default: false },
    rateAppAfterShares: { type: Number, default: 3, min: 0 },
    trialBanner: { type: Schema.Types.Mixed, default: { en: '', hi: '' } },
  },
  { timestamps: true }
);

export const Settings = model('Settings', settingsSchema);
