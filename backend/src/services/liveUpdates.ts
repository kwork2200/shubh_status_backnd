import type { RequestHandler, Response } from 'express';

// Send only invalidations. User data still comes from authenticated APIs.
const clients = new Set<Response>();
export function notifyChanges() {
  for (const client of clients) {
    if (!client.write('data: refresh\n\n')) client.end();
  }
}

export const liveUpdates: RequestHandler = (_req, res) => {
  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'X-Accel-Buffering': 'no',
  });
  res.write('data: refresh\n\n');
  clients.add(res);
  const timer = setInterval(() => res.write(': ping\n\n'), 20000);
  res.once('close', () => {
    clearInterval(timer);
    clients.delete(res);
  });
};

export const publishAdminChanges: RequestHandler = (req, res, next) => {
  if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(req.method) && !req.path.startsWith('/auth/')) {
    res.once('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 300) notifyChanges();
    });
  }
  next();
};
