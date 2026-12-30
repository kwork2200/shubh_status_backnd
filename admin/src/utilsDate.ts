// datetime-local uses wall time; API timestamps are UTC.
export function localDateTime(timestamp?: string) {
  if (!timestamp) return '';
  const date = new Date(timestamp);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
