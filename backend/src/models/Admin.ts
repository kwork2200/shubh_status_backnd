import { Schema, model } from 'mongoose';

const adminSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['super_admin', 'editor'], default: 'editor' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Admin = model('Admin', adminSchema);
