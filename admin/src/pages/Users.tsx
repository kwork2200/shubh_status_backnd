import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, create, errorMessage, getList, remove, update } from '../api/client';
import { Button, Card, Confirm, Empty, ErrorBox, Input, Label, Modal, Select, Spinner } from '../components/ui';
import { Eye, Pencil, Trash2, Ban, CheckCircle } from 'lucide-react';

export default function Users() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [deleteUser, setDeleteUser] = useState<any>(null);
  const [form, setForm] = useState<any>({ name: '', phone: '', interests: '', premiumUntil: '' });
  const [error, setError] = useState('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['users', page, search, status],
    queryFn: () => getList('/users', { page, limit: 20, search: search || undefined, status: status || undefined }),
  });

  const save = useMutation({
    mutationFn: async () => {
      const payload = { ...form, phone: form.phone || undefined, interests: String(form.interests || '').split(',').map((s) => s.trim()).filter(Boolean), premiumUntil: form.premiumUntil || null };
      if (editing) await update(`/users/${editing.id}`, payload);
      else await create('/users', payload);
    },
    onSuccess: () => { setModal(false); setEditing(null); qc.invalidateQueries({ queryKey: ['users'] }); },
    onError: (e) => setError(errorMessage(e)),
  });

  const toggleStatus = useMutation({
    mutationFn: async (user: any) => api.patch(`/users/${user.id}/status`, { status: user.status === 'blocked' ? 'active' : 'blocked' }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['users'] }),
  });

  const del = useMutation({
    mutationFn: async (user: any) => remove(`/users/${user.id}`),
    onSuccess: () => { setDeleteUser(null); qc.invalidateQueries({ queryKey: ['users'] }); },
  });

  const openCreate = () => { setEditing(null); setForm({ name: '', phone: '', interests: '', premiumUntil: '' }); setModal(true); };
  const openEdit = (u: any) => { setEditing(u); setForm({ name: u.name, phone: u.phone, interests: (u.interests || []).join(','), premiumUntil: '' }); setModal(true); };

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h1 className="font-heading text-2xl font-bold">Users</h1>
          <div className="flex gap-2">
            <Input placeholder="Search" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setPage(1)} className="w-48" />
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-32">
              <option value="">All</option><option value="active">Active</option><option value="blocked">Blocked</option>
            </Select>
            <Button onClick={openCreate}>Add User</Button>
          </div>
        </div>
      </Card>
      <ErrorBox message={error} />
      <Card className="overflow-hidden">
        {isLoading ? <Spinner /> : !data?.items.length ? <Empty /> : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-cream text-left text-muted"><tr><th className="px-4 py-3">Name</th><th className="px-4 py-3">Mobile</th><th className="px-4 py-3">Plan</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Joined</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
              <tbody>
                {data.items.map((u: any) => (
                  <tr key={u.id} className="border-t border-border">
                    <td className="px-4 py-3 font-medium">{u.name}</td>
                    <td className="px-4 py-3">{u.phone || u.email || '—'}<div className="text-xs text-muted">{Object.keys(u.linkedLogins || {}).join(' · ')}</div></td>
                    <td className="px-4 py-3">{u.premium?.isPremium ? 'Premium' : 'Free'}</td>
                    <td className="px-4 py-3"><span className={u.status === 'blocked' ? 'text-danger' : 'text-success'}>{u.status}</span></td>
                    <td className="px-4 py-3">{u.createdAt ? new Date(u.createdAt).toLocaleDateString() : ''}</td>
                    <td className="px-4 py-3 text-right">
                      <Link to={`/users/${u.id}`} className="mr-2 text-link"><Eye size={16} className="inline" /></Link>
                      <button className="mr-2 text-link" onClick={() => openEdit(u)}><Pencil size={16} className="inline" /></button>
                      <button className="mr-2 text-muted" onClick={() => toggleStatus.mutate(u)}>{u.status === 'blocked' ? <CheckCircle size={16} className="inline" /> : <Ban size={16} className="inline" />}</button>
                      <button className="text-danger" onClick={() => setDeleteUser(u)}><Trash2 size={16} className="inline" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex justify-between border-t border-border px-4 py-3 text-sm text-muted">
          <span>Page {page}</span>
          <div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</Button><Button variant="secondary" disabled={page * 20 >= (data?.total || 0)} onClick={() => setPage(page + 1)}>Next</Button></div>
        </div>
      </Card>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit User' : 'Add User'}>
        {error && <div className="mb-4"><ErrorBox message={error} /></div>}
        <div className="space-y-5">
          <div><Label>Name</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><Label>Phone (+91)</Label><Input value={form.phone || ""} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><Label>Interests</Label><Input placeholder="Category IDs, separated by commas" value={form.interests} onChange={(e) => setForm({ ...form, interests: e.target.value })} /></div>
          {!editing && <div><Label>Premium Until (optional)</Label><Input type="datetime-local" value={form.premiumUntil ? form.premiumUntil.slice(0, 16) : ''} onChange={(e) => setForm({ ...form, premiumUntil: e.target.value ? new Date(e.target.value).toISOString() : '' })} /></div>}
          <div className="dialog-actions"><Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button disabled={save.isPending} onClick={() => save.mutate()}>{editing ? 'Save' : 'Create'}</Button></div>
        </div>
      </Modal>
      <Confirm open={Boolean(deleteUser)} onClose={() => setDeleteUser(null)} onConfirm={() => del.mutate(deleteUser)} />
    </div>
  );
}
