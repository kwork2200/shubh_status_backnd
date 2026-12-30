import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getList } from '../api/client';
import { Button, Card, Empty, Input, Select, Spinner } from '../components/ui';
import { downloadCsv } from '../utils/csv';

export default function Payments() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [search, setSearch] = useState('');
  const { data, isLoading } = useQuery({ queryKey: ['payments', page, status, search], queryFn: () => getList('/payments', { page, limit: 20, status: status || undefined, search: search || undefined }) });
  const rows = (data?.items || []).map((p: any) => ({ user: p.user ? `${p.user.name} (${p.user.phone})` : '', amount: p.amount, currency: p.currency, status: p.status, razorpayPaymentId: p.razorpayPaymentId || '', createdAt: p.createdAt ? new Date(p.createdAt).toLocaleString() : '' }));
  return (
    <div className="space-y-4">
      <Card className="p-4"><div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><h1 className="font-heading text-2xl font-bold">Payments</h1><div className="flex gap-2"><Input placeholder="Search" className="w-40" value={search} onChange={(e) => setSearch(e.target.value)} /><Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-36"><option value="">All</option><option value="created">Created</option><option value="paid">Paid</option><option value="failed">Failed</option><option value="refunded">Refunded</option></Select><Button variant="secondary" onClick={() => downloadCsv('payments.csv', rows, [{ key: 'user', label: 'User' }, { key: 'amount', label: 'Amount' }, { key: 'currency', label: 'Currency' }, { key: 'status', label: 'Status' }, { key: 'razorpayPaymentId', label: 'Razorpay Payment ID' }, { key: 'createdAt', label: 'Date' }])}>CSV</Button></div></div></Card>
      <Card className="overflow-hidden">
        {isLoading ? <Spinner /> : !rows.length ? <Empty /> : (
          <table className="min-w-full text-sm"><thead className="bg-cream text-left text-muted"><tr><th className="px-4 py-3">User</th><th className="px-4 py-3">Amount</th><th className="px-4 py-3">Currency</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Razorpay ID</th><th className="px-4 py-3">Date</th></tr></thead><tbody>{rows.map((r: any, i: number) => <tr key={i} className="border-t border-border"><td className="px-4 py-3">{r.user}</td><td className="px-4 py-3">₹{r.amount}</td><td className="px-4 py-3">{r.currency}</td><td className="px-4 py-3">{r.status}</td><td className="px-4 py-3">{r.razorpayPaymentId || '-'}</td><td className="px-4 py-3">{r.createdAt}</td></tr>)}</tbody></table>
        )}
        <div className="flex justify-between border-t border-border px-4 py-3 text-sm text-muted"><span>Page {page}</span><div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</Button><Button variant="secondary" disabled={page * 20 >= (data?.total || 0)} onClick={() => setPage(page + 1)}>Next</Button></div></div>
      </Card>
    </div>
  );
}
