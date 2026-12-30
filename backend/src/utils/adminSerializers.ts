import { Types } from 'mongoose';

export function adminDoc<T extends Record<string, any>>(doc: T | null | undefined) {
  if (!doc) return null;
  const copy: any = { ...(doc as any) };
  copy.id = copy._id ? String(copy._id) : copy.id;
  delete copy._id;
  delete copy.__v;
  return copy;
}

export function adminDocs<T extends Record<string, any>>(docs: T[]) {
  return docs.map(adminDoc);
}

export function adminId(value: unknown): string {
  if (!value) return '';
  if (value instanceof Types.ObjectId) return value.toString();
  if (typeof value === 'object' && value !== null && '_id' in value) return String((value as any)._id);
  return String(value);
}
