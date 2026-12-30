export function localize(value: unknown, lang = 'en'): string {
  if (value == null) return '';
  if (typeof value === 'string') return value;
  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const direct = record[lang];
    if (typeof direct === 'string' && direct.trim()) return direct;
    const english = record.en;
    if (typeof english === 'string' && english.trim()) return english;
    const first = Object.values(record).find((v) => typeof v === 'string' && v.trim());
    return typeof first === 'string' ? first : '';
  }
  return String(value);
}

export function localizeArray(value: unknown, lang = 'en'): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    const translated = record[lang];
    const arr = Array.isArray(translated) && translated.length ? translated : record.en;
    return Array.isArray(arr) ? arr.map(String) : [];
  }
  return [];
}
