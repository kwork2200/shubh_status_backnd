import { Schema, model } from 'mongoose';

const languageSchema = new Schema(
  {
    code: { type: String, required: true, unique: true, lowercase: true, trim: true },
    nativeName: { type: String, required: true },
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Language = model('Language', languageSchema);
