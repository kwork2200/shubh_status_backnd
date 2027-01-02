import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getList } from '../api/client';
import { Button, Card, Empty, Input, Select, Spinner } from '../components/ui';

function downloadCsv(filename: string, rows: any[], columns: { key: string; label: string }[]) {
  const escape = (v: any) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const csv = [columns.map((c) => c.label).join(','), ...rows.map((r) => columns.map((c) => escape(r[c.key])).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

export default function Subscriptions() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [source, setSource] = useState('');
  const [search, setSearch] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['subscriptions', page, status, source, search], queryFn: () => getList('/subscriptions', { page, limit: 20, status: status || undefined, source: source || undefined, search: search || undefined }) });
  const rows = (data?.items || []).map((s: any) => ({ user: s.user ? `${s.user.name || s.user.id}${s.user.phone ? ` (${s.user.phone})` : ''}` : 'Deleted user', account: s.user?.status || '—', plan: s.plan?.name?.en || s.plan?.name || 'No plan', status: s.status === 'none' ? 'No subscription' : s.status, source: s.status === 'none' ? '—' : s.source || '—', product: s.productId || '—', store: s.store || '—', renewal: s.willRenew === true ? 'Yes' : s.willRenew === false ? 'No' : '—', startedAt: s.startedAt ? new Date(s.startedAt).toLocaleDateString() : '—', expiresAt: s.expiresAt ? new Date(s.expiresAt).toLocaleDateString() : '—' }));
  return (
    <div className="space-y-4">
      <Card className="p-4"><div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div><h1 className="font-heading text-2xl font-bold">Subscriptions</h1><p className="text-xs text-muted">Verified Google Play/App Store purchases sync from RevenueCat. Manual grants remain visible separately.</p></div><div className="flex gap-2"><Input placeholder="Search user" className="w-40" value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} /><Select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="w-36"><option value="">All statuses</option><option value="none">No subscription</option><option value="trial">Trial</option><option value="active">Active</option><option value="cancelled">Cancelled</option><option value="expired">Expired</option></Select><Select value={source} onChange={(e) => { setSource(e.target.value); setPage(1); }} className="w-36"><option value="">All sources</option><option value="revenuecat">RevenueCat</option><option value="razorpay">Razorpay</option><option value="manual">Manual</option><option value="trial">Trial</option></Select><Button variant="secondary" onClick={() => downloadCsv('subscriptions.csv', rows, [{ key: 'user', label: 'User' }, { key: 'account', label: 'Account' }, { key: 'plan', label: 'Plan' }, { key: 'status', label: 'Subscription' }, { key: 'source', label: 'Source' }, { key: 'product', label: 'Product' }, { key: 'store', label: 'Store' }, { key: 'renewal', label: 'Will renew' }, { key: 'startedAt', label: 'Started' }, { key: 'expiresAt', label: 'Expires' }])}>CSV</Button></div></div></Card>
      <Card className="overflow-hidden">
        {isLoading ? <Spinner /> : !rows.length ? <Empty /> : (
          <table className="min-w-full text-sm"><thead className="bg-cream text-left text-muted"><tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Account</th><th className="px-4 py-3">Plan</th><th className="px-4 py-3">Subscription</th><th className="px-4 py-3">Source</th><th className="px-4 py-3">Product / Store</th><th className="px-4 py-3">Renew</th><th className="px-4 py-3">Started</th><th className="px-4 py-3">Expires</th></tr></thead><tbody>{rows.map((r: any, i: number) => <tr key={i} className="border-t border-border"><td className="px-4 py-3">{r.user}</td><td className="px-4 py-3">{r.account}</td><td className="px-4 py-3">{r.plan}</td><td className="px-4 py-3">{r.status}</td><td className="px-4 py-3">{r.source}</td><td className="px-4 py-3">{r.product}<div className="text-xs text-muted">{r.store}</div></td><td className="px-4 py-3">{r.renewal}</td><td className="px-4 py-3">{r.startedAt}</td><td className="px-4 py-3">{r.expiresAt}</td></tr>)}</tbody></table>
        )}
        <div className="flex justify-between border-t border-border px-4 py-3 text-sm text-muted"><span>Page {page}</span><div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</Button><Button variant="secondary" disabled={page * 20 >= (data?.total || 0)} onClick={() => setPage(page + 1)}>Next</Button></div></div>
      </Card>
    </div>
  );
}
