import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, getOne } from '../api/client';
import { Button, Card, ErrorBox, Input, Spinner, Textarea } from '../components/ui';

type Ad = { enabled: boolean; title: string; text: string; button: string; link: string };

export default function Ads() {
  const qc = useQueryClient();
  const query = useQuery<Ad>({ queryKey: ['ads'], queryFn: () => getOne('/ads') });
  const [draft, setDraft] = useState<Ad | null>(null);
  const save = useMutation({
    mutationFn: async (ad: Ad) => (await api.put('/ads', ad)).data.data as Ad,
    onSuccess: saved => { qc.setQueryData(['ads'], saved); setDraft(null); },
  });
  const ad = draft ?? query.data;
  if (!ad) return query.isError ? <ErrorBox message={errorMessage(query.error)} /> : <Spinner />;
  const edit = (patch: Partial<Ad>) => { save.reset(); setDraft({ ...ad, ...patch }); };
  return <div className="space-y-4">
    <Card className="p-5">
      <h1 className="font-heading text-2xl font-bold">Ads</h1>
      <p className="mt-1 text-sm text-muted">Free users see this banner on Home after visiting Categories or Profile. A new login starts with the Premium offer.</p>
    </Card>
    <div className="grid items-start gap-4 xl:grid-cols-2">
      <Card className="p-5">
        <form className="space-y-4" onSubmit={e => { e.preventDefault(); save.mutate(ad); }}>
          <fieldset disabled={save.isPending} className="space-y-4">
            <label className="check-field"><input type="checkbox" checked={ad.enabled} onChange={e => edit({ enabled: e.target.checked })} /> Show ad in app</label>
            <label className="block text-sm font-semibold">Title<Input maxLength={60} required={ad.enabled} value={ad.title} onChange={e => edit({ title: e.target.value })} /></label>
            <label className="block text-sm font-semibold">Text<Textarea rows={3} maxLength={120} required={ad.enabled} value={ad.text} onChange={e => edit({ text: e.target.value })} /></label>
            <label className="block text-sm font-semibold">Button text<Input maxLength={18} required={ad.enabled} value={ad.button} onChange={e => edit({ button: e.target.value })} /></label>
            <label className="block text-sm font-semibold">Button link<Input type={ad.enabled ? 'url' : 'text'} placeholder="https://example.com" required={ad.enabled} value={ad.link} onChange={e => edit({ link: e.target.value })} /></label>
            <ErrorBox message={save.isError ? errorMessage(save.error) : ''} />
            <div className="flex items-center justify-between gap-3">
              <span role="status" className="text-sm text-muted">{save.isSuccess ? 'Ad saved' : draft ? 'Unsaved changes' : ad.enabled ? 'Enabled' : 'Hidden'}</span>
              <Button type="submit" disabled={!draft}>{save.isPending ? 'Saving…' : 'Save ad'}</Button>
            </div>
          </fieldset>
        </form>
      </Card>
      <Card className="space-y-4 p-5">
        <h2 className="font-heading text-lg font-bold">Home banner preview</h2>
        <div className="flex h-[86px] w-full max-w-[350px] items-center gap-2 rounded-[22px] bg-primary px-3.5">
          <div className="min-w-0 flex-1"><div className="truncate text-[17px] font-extrabold text-cream">{ad.title || 'Your title'}</div>
          <div className="line-clamp-2 break-words text-[13px] leading-4 text-gold">{ad.text || 'Your message'}</div></div>
          <span className="max-w-[36%] truncate rounded-full bg-gold px-4 py-2 font-bold text-ink">{ad.button || 'Open'}</span>
        </div>
        <p className="text-xs text-muted">Keep the title to one line and the message to two. When hidden, the banner leaves no empty space.</p>
      </Card>
    </div>
  </div>;
}
