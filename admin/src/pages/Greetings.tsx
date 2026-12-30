import { NotificationTopic } from '../components/NotificationTopic';
import { localDateTime } from '../utilsDate';
import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, assetUrl, errorMessage, getList } from '../api/client';
import { Button, Card, Empty, ErrorBox, Input, Label, LInput, Modal, Select, Spinner } from '../components/ui';
import { Plus, Trash2 } from 'lucide-react';

function PublicationStatus({ active, publishAt }: { active: boolean; publishAt?: string }) {
  const timestamp = publishAt ? Date.parse(publishAt) : 0;
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!active || timestamp <= now) return;
    const timer = window.setTimeout(() => setNow(Date.now()), Math.min(timestamp - Date.now(), 2147483647));
    return () => window.clearTimeout(timer);
  }, [active, timestamp, now]);
  const status = !active ? 'Inactive' : timestamp > now ? 'Scheduled' : 'Published';
  return <p className="mt-1 text-xs text-muted">{status}{active && publishAt && ' · ' + new Date(timestamp).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</p>;
}

export default function Greetings() {
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState({ category: '', active: '', search: '' });
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [file, setFile] = useState<File | null>(null);
  const [form, setForm] = useState<any>({ topicKey: '', title: { en: '' }, category: '', isPremium: false, active: true, publishAt: '', photoPosition: { x: 50, y: 50, size: 28 }, namePosition: { x: 50, y: 78 } });
  const [error, setError] = useState('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ['greetings', page, filters],
    queryFn: () => getList('/greetings', { page, limit: 20, ...Object.fromEntries(Object.entries(filters).filter(([, v]) => v !== '')) }),
  });
  const { data: categories } = useQuery({ queryKey: ['categories-all'], queryFn: () => getList('/categories', { limit: 100 }) });

  const openCreate = () => { setError(''); setEditing(null); setFile(null); setForm({ topicKey: '', title: { en: '' }, category: '', isPremium: false, active: true, publishAt: '', photoPosition: { x: 50, y: 50, size: 28 }, namePosition: { x: 50, y: 78 } }); setModal(true); };
  const openEdit = (g: any) => {
    setError(''); setEditing(g); setFile(null);
    setForm({
      topicKey: g.topicKey || '',
      title: g.title || { en: '' },
      category: g.category?._id || g.category || '',
      isPremium: Boolean(g.isPremium),
      active: g.active !== false,
      publishAt: localDateTime(g.publishAt),
      photoPosition: g.photoPosition || { x: 50, y: 50, size: 28 },
      namePosition: g.namePosition || { x: 50, y: 78 },
    });
    setModal(true);
  };

  const save = useMutation({
    mutationFn: async () => {
      const payload: any = {
        ...(!editing?.notificationCampaign && { topicKey: form.topicKey || null }),
        title: form.title,
        category: form.category,
        isPremium: form.isPremium,
        active: form.active,
        publishAt: form.publishAt ? new Date(form.publishAt).toISOString() : null,
        photoPosition: form.photoPosition,
        namePosition: form.namePosition,
      };
      if (editing && !file) {
        await api.patch(`/greetings/${editing.id}`, payload);
      } else {
        const fd = new FormData();
        Object.entries(payload).forEach(([k, v]) => fd.append(k, v == null ? '' : typeof v === 'object' ? JSON.stringify(v) : String(v)));
        if (file) fd.append('image', file);
        if (editing) await api.patch(`/greetings/${editing.id}`, fd);
        else await api.post('/greetings', fd);
      }
    },
    onSuccess: () => { setModal(false); qc.invalidateQueries({ queryKey: ['greetings'] }); },
    onError: (e) => setError(errorMessage(e)),
  });

  const del = useMutation({
    mutationFn: async (g: any) => api.delete(`/greetings/${g.id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['greetings'] }),
  });

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h1 className="font-heading text-2xl font-bold">Greetings</h1>
          <div className="flex flex-wrap gap-2">
            <Input placeholder="Search" className="w-40" value={filters.search} onChange={(e) => setFilters({ ...filters, search: e.target.value })} />
            <Select className="w-40" value={filters.category} onChange={(e) => setFilters({ ...filters, category: e.target.value })}><option value="">All categories</option>{(categories?.items || []).map((c: any) => <option key={c.id} value={c.id}>{c.name?.en || c.id}</option>)}</Select>
            <Select className="w-28" value={filters.active} onChange={(e) => setFilters({ ...filters, active: e.target.value })}><option value="">All</option><option value="true">Active</option><option value="false">Inactive</option></Select>
            <Button onClick={openCreate}><Plus size={16} className="mr-1 inline" />Add</Button>
          </div>
        </div>
      </Card>
      <ErrorBox message={error} />
      <Card className="overflow-hidden">
        {isLoading ? <Spinner /> : !data?.items.length ? <Empty /> : (
          <div className="grid grid-cols-2 gap-4 p-4 md:grid-cols-4">
            {data.items.map((g: any) => (
              <div key={g.id} className="overflow-hidden rounded-card border border-border bg-white">
                {g.videoUrl ? <video controls playsInline preload="metadata" src={assetUrl(g.videoUrl)} className="h-40 w-full bg-black object-contain" /> : g.imageUrl ? <img src={assetUrl(g.imageUrl)} className="h-40 w-full object-cover" alt="" /> : <div className="flex h-40 items-center justify-center bg-peach text-muted">No media</div>}
                <div className="p-3">
                  <div className="font-semibold">{g.title?.en || g.title}</div>
                  <div className="text-xs text-muted">{g.isPremium ? 'Premium' : 'Free'}{g.topicKey && ' · '+g.topicKey}</div>
                  <PublicationStatus active={g.active} publishAt={g.publishAt} />
                  <div className="mt-2 flex gap-2">
                    <Button variant="secondary" className="px-3 py-1 text-xs" onClick={() => openEdit(g)}>Edit</Button>
                    <Button variant="danger" className="px-3 py-1 text-xs" onClick={() => del.mutate(g)}><Trash2 size={14} /></Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
        <div className="flex justify-between border-t border-border px-4 py-3 text-sm text-muted"><span>Page {page}</span><div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</Button><Button variant="secondary" disabled={page * 20 >= (data?.total || 0)} onClick={() => setPage(page + 1)}>Next</Button></div></div>
      </Card>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Greeting' : 'Add Greeting'} wide>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <LInput label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} />
          <div><Label>Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}><option value="">Select</option>{(categories?.items || []).map((c: any) => <option key={c.id} value={c.id}>{c.name?.en || c.id}</option>)}</Select></div>
          <div><Label>Publish At</Label><Input type="datetime-local" value={form.publishAt ? form.publishAt.slice(0, 16) : ''} onChange={(e) => setForm({ ...form, publishAt: e.target.value })} />
            <p className="mt-1.5 text-xs text-muted">{!form.active ? "Inactive greetings stay hidden." : form.publishAt ? "Local time: " + Intl.DateTimeFormat().resolvedOptions().timeZone : "Leave blank to publish immediately."}</p></div>
          <NotificationTopic automatic locked={Boolean(editing?.notificationCampaign)} value={form.topicKey} onChange={topicKey => setForm({ ...form, topicKey })} />
          <div className="md:col-span-2"><Label>Photo or video {editing ? '(optional)' : ''}</Label><Input type="file" accept="image/jpeg,image/png,image/webp,video/mp4" onChange={(e) => { setError(''); setFile(e.target.files?.[0] || null); }} />
            <p className="mt-1 text-xs text-muted">JPG, PNG, WebP up to 5 MB or MP4 (H.264) up to 30 seconds, 50 MB.</p>
            <ErrorBox message={error} />
          </div>
          <div className="flex flex-wrap gap-4 md:col-span-2"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.isPremium} onChange={(e) => setForm({ ...form, isPremium: e.target.checked })} /> Premium</label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active</label></div>
          <div className="md:col-span-2 grid grid-cols-2 gap-3 rounded-xl bg-cream p-4">
            <div className="text-xs font-semibold text-muted">Photo position (%)</div>
            <div className="text-xs font-semibold text-muted">Name position (%)</div>
            {(['x', 'y'] as const).map((k) => (
              <div key={`p${k}`} className="contents">
                <label className="flex min-w-0 items-center gap-2 text-xs font-bold uppercase text-muted">{k}<Input type="number" min={0} max={100} value={form.photoPosition[k]} onChange={(e) => setForm({ ...form, photoPosition: { ...form.photoPosition, [k]: Math.max(0, Math.min(100, Number(e.target.value))) } })} placeholder={`photo ${k}`} /></label>
                <label className="flex min-w-0 items-center gap-2 text-xs font-bold uppercase text-muted">{k}<Input type="number" min={0} max={100} value={form.namePosition[k]} onChange={(e) => setForm({ ...form, namePosition: { ...form.namePosition, [k]: Math.max(0, Math.min(100, Number(e.target.value))) } })} placeholder={`name ${k}`} /></label>
              </div>
            ))}
          </div>
        </div>
        <div className="dialog-actions"><Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button disabled={save.isPending || (!editing && !file)} onClick={() => save.mutate()}>{editing ? 'Save' : 'Create'}</Button></div>
      </Modal>
    </div>
  );
}
