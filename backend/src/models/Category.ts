import { Schema, model } from 'mongoose';

const categorySchema = new Schema(
  {
    name: { type: Schema.Types.Mixed, required: true, default: { en: '', hi: '' } },
    parentId: { type: Schema.Types.ObjectId, ref: 'Category', default: null, index: true },
    imageUrl: { type: String, default: null },
    showInInterests: { type: Boolean, default: false },
    order: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

categorySchema.index({ parentId: 1, active: 1, order: 1 });

export const Category = model('Category', categorySchema);
