import { Schema, model } from 'mongoose';

const greetingSchema = new Schema(
  {
    title: { type: Schema.Types.Mixed, required: true, default: { en: '', hi: '' } },
    category: { type: Schema.Types.ObjectId, ref: 'Category', required: true, index: true },
    language: { type: String, required: true, default: 'en', index: true },
    mediaType: { type: String, enum: ['image', 'video'], default: 'image' },
    imageUrl: { type: String, required: function(this: any) { return this.mediaType !== 'video'; } },
    videoUrl: { type: String, required: function(this: any) { return this.mediaType === 'video'; } },
    thumbUrl: { type: String, default: null },
    isPremium: { type: Boolean, default: false },
    photoPosition: { type: Schema.Types.Mixed, default: { x: 50, y: 50, size: 28 } },
    namePosition: { type: Schema.Types.Mixed, default: { x: 50, y: 78 } },
    topicKey: { type: String, default: null },
    notificationCampaign: { type: Schema.Types.ObjectId, ref: 'Campaign', default: null },
    publishAt: { type: Date, default: null, index: true },
    active: { type: Boolean, default: true, index: true },
    shareCount: { type: Number, default: 0 },
    downloadCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

greetingSchema.index({ notificationCampaign: 1, active: 1, publishAt: 1 }, { partialFilterExpression: { topicKey: { $type: 'string' } } });
greetingSchema.index({ category: 1, language: 1, publishAt: 1 });
greetingSchema.index({ active: 1, language: 1, publishAt: 1 });

export const Greeting = model('Greeting', greetingSchema);
