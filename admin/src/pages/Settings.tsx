import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { getOne, update, errorMessage } from '../api/client';
import { Button, Card, ErrorBox, Input, Label, LInput, Spinner, Textarea } from '../components/ui';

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
      await update('/settings', { minAppVersion: form.minAppVersion, forceUpdate: form.forceUpdate, rateAppAfterShares: Number(form.rateAppAfterShares), trialBanner: form.trialBanner, profileMenu, support, policies });
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ['settings'] }),
    onError: (e) => setError(errorMessage(e)),
  });

  if (isLoading) return <Spinner />;
  return (
    <div className="space-y-4">
      <Card className="p-4"><h1 className="font-heading text-2xl font-bold">Settings</h1></Card>
      <ErrorBox message={error} />
      <Card className="grid grid-cols-1 gap-5 p-5 md:grid-cols-2 md:p-7">
        <div><Label>Min App Version</Label><Input value={form.minAppVersion} onChange={(e) => setForm({ ...form, minAppVersion: e.target.value })} /></div>
        <div><Label>Rate App After Shares</Label><Input type="number" value={form.rateAppAfterShares} onChange={(e) => setForm({ ...form, rateAppAfterShares: e.target.value })} /></div>
        <label className="check-field"><input type="checkbox" checked={form.forceUpdate} onChange={(e) => setForm({ ...form, forceUpdate: e.target.checked })} /> Force update</label>
        <div className="md:col-span-2"><LInput label="Trial Banner" value={form.trialBanner} onChange={(v) => setForm({ ...form, trialBanner: v })} /></div>
        <div className="md:col-span-2"><Label>Profile Menu (JSON)</Label><Textarea spellCheck={false} className="font-mono" rows={6} value={form.profileMenu} onChange={(e) => setForm({ ...form, profileMenu: e.target.value })} /></div>
        <div className="md:col-span-2"><Label>Support Options (JSON)</Label><Textarea spellCheck={false} className="font-mono" rows={6} value={form.support} onChange={(e) => setForm({ ...form, support: e.target.value })} /></div>
        <div className="md:col-span-2"><Label>Policies (JSON)</Label><Textarea spellCheck={false} className="font-mono" rows={6} value={form.policies} onChange={(e) => setForm({ ...form, policies: e.target.value })} /></div>
        <div className="md:col-span-2 flex justify-end"><Button disabled={save.isPending} onClick={() => save.mutate()}>Save Settings</Button></div>
      </Card>
    </div>
  );
}
