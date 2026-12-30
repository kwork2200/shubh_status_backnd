import { UiString } from '../models';
import { localize } from '../utils/localize';

let cache: { loadedAt: number; version: number; map: Map<string, Record<string, string>> } | null = null;
const TTL_MS = 60 * 1000;

async function load() {
  if (cache && Date.now() - cache.loadedAt < TTL_MS) return cache;
  const docs = await UiString.find({ active: true }).lean();
  const map = new Map<string, Record<string, string>>();
  let version = 0;
  for (const doc of docs) {
    map.set(doc.key, (doc.values as Record<string, string>) || {});
    version = Math.max(version, new Date(doc.updatedAt || 0).getTime());
  }
  cache = { loadedAt: Date.now(), version, map };
  return cache;
}

export async function appStrings(lang: string) {
  const data = await load();
  const strings: Record<string, string> = {};
  for (const [key, values] of data.map.entries()) {
    strings[key] = localize(values, lang) || values.en || '';
  }
  return { language: lang, version: String(data.version || Date.now()), strings };
}

export async function translate(lang: string, key: string, fallback = ''): Promise<string> {
  const data = await load();
  const values = data.map.get(key);
  return (values ? localize(values, lang) : '') || fallback || key;
}
