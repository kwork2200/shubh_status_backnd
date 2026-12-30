import { Schema, model } from 'mongoose';

const pageSchema = new Schema(
  {
    slug: { type: String, required: true, index: true },
    language: { type: String, required: true, default: 'en' },
    title: { type: String, required: true },
    body: { type: String, default: '' },
  },
  { timestamps: true }
);

pageSchema.index({ slug: 1, language: 1 }, { unique: true });

export const Page = model('Page', pageSchema);
