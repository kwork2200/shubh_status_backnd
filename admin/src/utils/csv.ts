export function downloadCsv(filename: string, rows: any[], columns: { key: string; label: string }[]) {
  const escape = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [columns.map((c) => c.label).join(','), ...rows.map((r) => columns.map((c) => escape(r[c.key])).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
