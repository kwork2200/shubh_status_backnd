import { Response } from 'express';

export function ok(res: Response, data: unknown, extra: Record<string, unknown> = {}) {
  return res.json({ success: true, data, ...extra });
}

export function list(res: Response, data: unknown[], page: number, total: number) {
  return res.json({ success: true, data, page, total });
}

export function fail(res: Response, status: number, code: string, message: string) {
  return res.status(status).json({ success: false, code, message });
}
