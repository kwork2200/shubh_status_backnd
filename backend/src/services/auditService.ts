import { AuditLog } from '../models';

export async function audit(adminId: string | null | undefined, action: string, entity: string, entityId?: unknown, meta: Record<string, unknown> = {}) {
  await AuditLog.create({ admin: adminId || null, action, entity, entityId: entityId || null, meta });
}
