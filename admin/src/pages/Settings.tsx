import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getOne, api, errorMessage } from '../api/client';
import { Button, Card, ErrorBox, Input, Label, LInput, Spinner } from '../components/ui';

// Edit one display value while retaining other saved variants by stable item ID.
function settingsJSON(items: any[] = []) {
  return JSON.stringify(items, (key, value) =>
    (key === 'label' || key === 'title') && value && typeof value === 'object'
      ? value.en ?? '' : value, 2);
}

function settingsItems(raw: string, saved: any[] = [], id: string, field: string) {
  const items = JSON.parse(raw || '[]');
  if (!Array.isArray(items)) throw new Error('Expected a list');
  return items.map(item => {
    const previous = saved.find(row => row[id] === item[id])?.[field];
    if (!previous || typeof previous !== 'object' || typeof item[field] !== 'string') return item;
    return { ...item, [field]: { ...previous, en: item[field] } };
  });
}

export default function Settings() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ['settings'], queryFn: () => getOne('/settings') });
  const [form, setForm] = useState<any>({ minAppVersion: '1.0.0', forceUpdate: false, rateAppAfterShares: 3, trialBanner: { en: '' }, profileMenu: '[]', support: '[]', policies: '[]' });
  const [error, setError] = useState('');
  const parsed = (field: 'profileMenu' | 'support' | 'policies'): any[] => {
    try { return JSON.parse(form[field] || '[]'); } catch { return []; }
  };
  const editItem = (field: 'profileMenu' | 'support' | 'policies', index: number, key: string, value: unknown) => {
    const items = parsed(field);
    items[index] = { ...items[index], [key]: value };
    setForm((current: any) => ({ ...current, [field]: JSON.stringify(items, null, 2) }));
  };

  useEffect(() => {
    if (data) {
      setForm({
        minAppVersion: data.minAppVersion || '1.0.0',
        forceUpdate: Boolean(data.forceUpdate),
        rateAppAfterShares: data.rateAppAfterShares ?? 3,
        trialBanner: data.trialBanner || { en: '' },
        profileMenu: settingsJSON(data.profileMenu || []),
        support: settingsJSON(data.support || []),
        policies: settingsJSON(data.policies || []),
      });
    }
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      let profileMenu: any, support: any, policies: any;
      try { profileMenu = settingsItems(form.profileMenu, data?.profileMenu || [], 'key', 'label'); } catch { throw new Error('profileMenu JSON invalid'); }
      try { support = settingsItems(form.support, data?.support || [], 'type', 'label'); } catch { throw new Error('support JSON invalid'); }
      try { policies = settingsItems(form.policies, data?.policies || [], 'slug', 'title'); } catch { throw new Error('policies JSON invalid'); }
      await api.put('/settings', { minAppVersion: form.minAppVersion, forceUpdate: form.forceUpdate, rateAppAfterShares: Number(form.rateAppAfterShares), trialBanner: form.trialBanner, profileMenu, support, policies });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }),
    onError: (e) => setError(errorMessage(e)),
  });

  if (isLoading) return <Spinner />;
  return (
    <div className="space-y-4">
      <Card className="p-4"><h1 className="font-heading text-2xl font-bold">App Settings</h1><p className="mt-1 text-sm text-muted">The app config API serves these values. Edit policy text in Pages.</p></Card>
      <ErrorBox message={error} />
      <Card className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2 md:p-7">
        <div><Label>Minimum App Version</Label><Input value={form.minAppVersion} onChange={(e) => setForm({ ...form, minAppVersion: e.target.value })} /><p className="mt-1 text-xs text-muted">Config flag; verify app-side enforcement before turning on Force update.</p></div>
        <div><Label>Rate App After Shares</Label><Input type="number" value={form.rateAppAfterShares} onChange={(e) => setForm({ ...form, rateAppAfterShares: e.target.value })} /></div>
        <label className="check-field"><input type="checkbox" checked={form.forceUpdate} onChange={(e) => setForm({ ...form, forceUpdate: e.target.checked })} /> Force update</label>
        <div className="md:col-span-2"><LInput label="Trial Banner" value={form.trialBanner} onChange={(v) => setForm({ ...form, trialBanner: v })} /></div>
        <div className="md:col-span-2 space-y-3"><h2 className="font-heading text-lg font-bold">Profile menu labels</h2>{parsed('profileMenu').map((item, i) => <div key={item.key} className="grid gap-3 rounded-xl border border-border p-3 md:grid-cols-[8rem_1fr_6rem]"><span className="self-center text-sm font-semibold">{item.key}</span><div><Label>Label</Label><Input value={item.label || ''} onChange={e => editItem('profileMenu', i, 'label', e.target.value)} /></div><div><Label>Order</Label><Input type="number" value={item.order ?? 0} onChange={e => editItem('profileMenu', i, 'order', Number(e.target.value))} /></div></div>)}</div>
        <div className="md:col-span-2 space-y-3"><h2 className="font-heading text-lg font-bold">Support contacts</h2>{parsed('support').map((item, i) => <div key={item.type} className="grid gap-3 rounded-xl border border-border p-3 md:grid-cols-[8rem_1fr_1fr]"><span className="self-center text-sm font-semibold">{item.type}</span><div><Label>Label</Label><Input value={item.label || ''} onChange={e => editItem('support', i, 'label', e.target.value)} /></div><div><Label>{item.type === 'email' ? 'Email address' : 'Number or URL'}</Label><Input value={item.value || ''} onChange={e => editItem('support', i, 'value', e.target.value)} /></div></div>)}</div>
        <div className="md:col-span-2 space-y-3"><h2 className="font-heading text-lg font-bold">Policy labels</h2><p className="text-xs text-muted">Policy content is edited in Pages.</p>{parsed('policies').map((item, i) => <div key={item.slug} className="grid gap-3 rounded-xl border border-border p-3 md:grid-cols-[8rem_1fr]"><span className="self-center text-sm font-semibold">{item.slug}</span><div><Label>Title</Label><Input value={item.title || ''} onChange={e => editItem('policies', i, 'title', e.target.value)} /></div></div>)}</div>
        <div className="md:col-span-2 flex justify-end"><Button disabled={save.isPending} onClick={() => save.mutate()}>Save Settings</Button></div>
      </Card>
    </div>
  );
}
