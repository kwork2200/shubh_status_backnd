import { Schema, model } from 'mongoose';

const uiStringSchema = new Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    values: { type: Schema.Types.Mixed, required: true, default: { en: '', hi: '' } },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const UiString = model('UiString', uiStringSchema);
