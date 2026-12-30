import { useEffect, useState } from 'react';
import { assetUrl } from '../api/client';
import { Button, Input, Label } from './ui';

export default function CampaignImage({ url, file, onChange }: {
  url: string; file: File | null; onChange: (url: string, file: File | null) => void;
}) {
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    setError('');
    const objectUrl = file ? URL.createObjectURL(file) : '';
    const timer = setTimeout(() => {
      const src = objectUrl || assetUrl(url.trim());
      if (src && !objectUrl && !/^(https?:\/\/|\/uploads\/)/i.test(src)) {
        setError('Enter a direct image URL or upload a file.');
        setPreview('');
      } else setPreview(src);
    }, file ? 0 : 350);
    return () => {
      clearTimeout(timer);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url, file]);

  return (
    <section className="rounded-xl border border-border p-4 md:col-span-2">
      <div className="grid gap-4 md:grid-cols-2">
        <div>
          <Label>Image URL</Label>
          <Input aria-label="Image URL" type="url" placeholder="https://…/image.jpg" value={url}
            onChange={e => onChange(e.target.value, null)} />
          <p className="mt-1 text-xs text-muted">Direct public image, up to 1 MB for Android push.</p>
        </div>
        <div>
          <Label>Or upload an image</Label>
          <Input aria-label="Upload notification image" type="file"
            className={file ? 'hidden' : ''} accept="image/jpeg,image/png,image/webp" onChange={e => {
              const selected = e.target.files?.[0];
              if (!selected) return;
              if (selected.size > 5 * 1024 * 1024 || !['image/jpeg', 'image/png', 'image/webp'].includes(selected.type)) {
                e.target.value = '';
                setError('Choose a JPG, PNG or WebP up to 5 MB.');
                return;
              }
              onChange('', selected);
              e.target.value = '';
            }} />
          {file && <Button type="button" variant="secondary" onClick={() => onChange('', null)}>Choose another file</Button>}
          <p className="mt-1 break-all text-xs text-muted">{file?.name || 'JPG, PNG or WebP up to 5 MB. Optimized automatically.'}</p>
        </div>
      </div>
      {error && <p role="alert" className="mt-2 text-sm text-danger">{error}</p>}
      {(url || file) && <div className="mt-3 flex items-center justify-between gap-3">
        {preview && <img className="h-24 max-w-[65%] rounded-xl object-contain" src={preview}
          referrerPolicy="no-referrer" alt="Notification preview"
          onError={() => setError('Preview failed. Try a direct image URL or upload the file.')} />}
        <Button type="button" variant="ghost" onClick={() => onChange('', null)}>Remove image</Button>
      </div>}
    </section>
  );
}
