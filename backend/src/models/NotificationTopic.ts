import { Schema, model } from 'mongoose';

const notificationTopicSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: Schema.Types.Mixed, required: true, default: { en: '', hi: '' } },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const NotificationTopic = model('NotificationTopic', notificationTopicSchema);
