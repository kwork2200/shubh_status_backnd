import CampaignImage from '../components/CampaignImage';
import { NotificationTopic } from '../components/NotificationTopic';
import { localDateTime } from '../utilsDate';
import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { assetUrl, create, errorMessage, getList, remove, update } from '../api/client';
import { Button, Card, Empty, ErrorBox, Input, Label, LInput, Modal, Select, Spinner, Textarea } from '../components/ui';
import { Plus, Trash2 } from 'lucide-react';

const empty = { topicKey: '', title: { en: '' }, body: { en: '' }, imageUrl: '', greetingId: '', audienceType: 'all', audienceValue: '', scheduleAt: '', sendNow: false };

export default function Campaigns() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<any>(empty);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState('');
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ['campaigns', page, status], refetchInterval: 15000, queryFn: () => getList('/campaigns', { page, limit: 20, status: status || undefined }) });
  const { data: greetings } = useQuery({ queryKey: ['greetings-all'], queryFn: () => getList('/greetings', { limit: 100 }) });

  const openCreate = () => { setFile(null); setError(''); setEditing(null); setForm(empty); setModal(true); };
  const openEdit = (c: any) => {
    setFile(null); setError(''); setEditing(c);
    setForm({
      topicKey: c.topicKey || '',
      title: c.title || { en: '' }, body: c.body || { en: '' }, imageUrl: c.imageUrl || '',
      greetingId: c.greetingId || c.greeting || '', audienceType: c.audience?.type || 'all', audienceValue: c.audience?.value || '',
      scheduleAt: localDateTime(c.scheduleAt), sendNow: false,
    });
    setModal(true);
  };

  const payload = (imageUrl: string) => ({
    topicKey: form.topicKey, title: form.title, body: form.body, imageUrl: imageUrl || null, greetingId: form.greetingId || null,
    audience: { type: form.audienceType, value: form.audienceValue || undefined },
    scheduleAt: !form.sendNow && form.scheduleAt ? new Date(form.scheduleAt).toISOString() : null,
    sendNow: form.sendNow,
  });

  const save = useMutation({
    mutationFn: async () => {
      let imageUrl = form.imageUrl.trim();
      if (file) {
        const upload = new FormData();
        upload.append('image', file);
        imageUrl = (await create('/campaigns/image', upload)).imageUrl;
        if (!imageUrl) throw new Error('Upload failed. Please choose the image again.');
        setFile(null);
        setForm({ ...form, imageUrl });
      }
      if (editing) await update(`/campaigns/${editing.id}`, payload(imageUrl));
      else await create('/campaigns', payload(imageUrl));
    },
    onSuccess: () => { setModal(false); qc.invalidateQueries({ queryKey: ['campaigns'] }); },
    onError: (e) => setError(errorMessage(e)),
  });
  const del = useMutation({ mutationFn: async (c: any) => remove(`/campaigns/${c.id}`), onSuccess: () => qc.invalidateQueries({ queryKey: ['campaigns'] }) });

  return (
    <div className="space-y-4">
      <Card className="p-4"><div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><h1 className="font-heading text-2xl font-bold">Notification Campaigns</h1><div className="flex gap-2"><Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-36"><option value="">All</option><option value="draft">Draft</option><option value="scheduled">Scheduled</option><option value="sent">Sent</option><option value="failed">Failed</option></Select><Button onClick={openCreate}><Plus size={16} className="mr-1 inline" />Compose</Button></div></div></Card>
      <ErrorBox message={error} />
      <Card className="overflow-x-auto">
        {isLoading ? <Spinner /> : !data?.items.length ? <Empty /> : (
          <table className="min-w-full text-sm">
            <thead className="bg-cream text-left text-muted"><tr><th className="px-4 py-3">Title</th><th className="px-4 py-3">Audience</th><th className="px-4 py-3">Schedule</th><th className="px-4 py-3">Status</th><th className="px-4 py-3">Inbox</th><th className="px-4 py-3">FCM accepted</th><th className="px-4 py-3 text-right">Actions</th></tr></thead>
            <tbody>{data.items.map((c: any) => <tr key={c.id} className="border-t border-border"><td className="px-4 py-3">{c.imageUrl && <img src={assetUrl(c.imageUrl)} referrerPolicy="no-referrer" alt="" className="mr-2 inline-block h-10 w-10 rounded-lg object-cover" />}{c.title?.en || c.title}<div className="text-xs capitalize text-muted">{c.topicKey || '—'}{c.automatic ? ' · Auto' : ''}</div></td><td className="px-4 py-3">{c.audience?.type === 'language' ? 'Saved audience' : [c.audience?.type, c.audience?.value].filter(Boolean).join(': ')}</td><td className="px-4 py-3">{c.scheduleAt ? new Date(c.scheduleAt).toLocaleString() : '-'}</td><td className="px-4 py-3">{c.status === 'sent' && c.pushTargets > 0 && !c.pushAccepted ? 'Inbox saved · Push rejected' : c.status === 'sent' && c.pushTargets === 0 ? 'Inbox saved · No device' : c.status}</td><td className="px-4 py-3">{c.sentCount || 0}</td><td className="px-4 py-3">{c.pushTargets == null ? 'Not tracked' : c.pushTargets === 0 ? 'No devices' : `${c.pushAccepted}/${c.pushTargets}`}</td><td className="px-4 py-3 text-right"><Button variant="secondary" className="px-3 py-1 text-xs" disabled={c.automatic || ['sent', 'sending'].includes(c.status)} onClick={() => openEdit(c)}>Edit</Button><button className="ml-2 text-danger" onClick={() => del.mutate(c)}><Trash2 size={16} className="inline" /></button></td></tr>)}</tbody>
          </table>
        )}
        <div className="flex justify-between border-t border-border px-4 py-3 text-sm text-muted"><span>Page {page}</span><div className="flex gap-2"><Button variant="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Prev</Button><Button variant="secondary" disabled={page * 20 >= (data?.total || 0)} onClick={() => setPage(page + 1)}>Next</Button></div></div>
      </Card>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Campaign' : 'Compose Campaign'} wide>
        {error && <div className="mb-4"><ErrorBox message={error} /></div>}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <NotificationTopic value={form.topicKey} onChange={topicKey => setForm({ ...form, topicKey })} />
          <div><LInput label="Title" value={form.title} onChange={(v) => setForm({ ...form, title: v })} /></div>
          <div className="md:col-span-2"><Label>Body</Label><Textarea rows={3} value={form.body.en} onChange={(e) => setForm({ ...form, body: { ...form.body, en: e.target.value } })} /></div>
          <div><Label>Audience</Label><Select value={form.audienceType} onChange={(e) => setForm({ ...form, audienceType: e.target.value, audienceValue: '' })}><option value="all">All</option><option value="free">Free</option><option value="premium">Premium</option>{form.audienceType === 'language' && <option value="language">Saved audience</option>}<option value="interest">Interest</option></Select></div>
          {form.audienceType === 'interest' && <div><Label>Category ID</Label><Input value={form.audienceValue} onChange={(e) => setForm({ ...form, audienceValue: e.target.value })} /></div>}
          <div><Label>Greeting</Label><Select value={form.greetingId} onChange={(e) => setForm({ ...form, greetingId: e.target.value })}><option value="">None</option>{(greetings?.items || []).map((g: any) => <option key={g.id} value={g.id}>{g.title?.en || g.title}</option>)}</Select></div>
          <CampaignImage url={form.imageUrl} file={file} onChange={(imageUrl, selected) => {
            setFile(selected);
            setForm({ ...form, imageUrl });
          }} />
          <div><Label>Schedule At</Label><Input disabled={form.sendNow} type="datetime-local" value={form.scheduleAt ? form.scheduleAt.slice(0, 16) : ''} onChange={(e) => setForm({ ...form, scheduleAt: e.target.value })} /></div>
          <label className="check-field self-end"><input type="checkbox" checked={form.sendNow} onChange={(e) => setForm({ ...form, sendNow: e.target.checked })} /> Send now</label>
        </div>
        <div className="dialog-actions"><Button variant="secondary" onClick={() => setModal(false)}>Cancel</Button><Button disabled={save.isPending || !form.topicKey} onClick={() => save.mutate()}>{form.sendNow ? 'Send now' : form.scheduleAt ? 'Schedule' : 'Save draft'}</Button></div>
      </Modal>
    </div>
  );
}
