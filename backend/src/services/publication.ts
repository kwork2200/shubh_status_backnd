import { Greeting } from '../models';
import { notifyChanges } from './liveUpdates';

export function publishedGreetings(now = new Date()) {
  return { active: true, $or: [{ publishAt: null }, { publishAt: { $lte: now } }] };
}

// A scheduled publication changes visibility without an admin write or push.
export async function refreshPublishedGreetings(since: Date, now: Date) {
  if (await Greeting.exists({ active: true, publishAt: { $gt: since, $lte: now } })) {
    notifyChanges();
  }
}
