import { useId, useRef, useEffect, ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { X } from 'lucide-react';

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`bg-card border border-border rounded-card shadow-[0_5px_20px_rgba(104,26,53,0.05)] ${className}`}>{children}</div>;
}

export function Button({ children, className = '', variant = 'primary', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger' | 'ghost' }) {
  const styles = {
    primary: 'bg-primary text-white hover:bg-deep',
    secondary: 'bg-peach text-link hover:bg-gold/40',
    danger: 'bg-danger text-white hover:opacity-90',
    ghost: 'bg-transparent text-muted hover:bg-cream',
  }[variant];
  return <button className={`admin-button rounded-xl px-4 py-2 text-sm font-bold transition disabled:opacity-50 ${styles} ${className}`} {...props}>{children}</button>;
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`admin-field ${props.className || ''}`} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`admin-field ${props.className || ''}`} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`admin-field ${props.className || ''}`} />;
}

export function Label({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <label className={`mb-2 block text-sm font-bold leading-5 text-muted ${className}`}>{children}</label>;
}

export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = ref.current;
    if (!open || !dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, [open]);

  if (!open) return null;
  return (
    <dialog ref={ref} aria-labelledby={titleId} onCancel={onClose}
      className={`admin-dialog rounded-card bg-card text-ink shadow-xl backdrop:bg-deep/50 ${wide ? 'max-w-3xl' : 'max-w-lg'}`}>
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-card px-5 py-4 sm:px-7">
        <h3 id={titleId} className="font-heading text-xl font-extrabold">{title}</h3>
        <button type="button" aria-label="Close" onClick={onClose} className="rounded-full p-2 text-muted hover:bg-cream"><X size={20} /></button>
      </div>
      <div className="px-5 pt-5 sm:px-7 sm:pt-6">{children}</div>
    </dialog>
  );
}

export function Spinner() {
  return <div className="flex items-center justify-center py-10 text-muted">Loading...</div>;
}

export function Empty({ text = 'No data found' }: { text?: string }) {
  return <div className="py-10 text-center text-muted">{text}</div>;
}

export function ErrorBox({ message }: { message?: string }) {
  if (!message) return null;
  return <div role="alert" className="rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">{message}</div>;
}

export function LInput({ label, value, onChange }: { label: string; value: Record<string, string> | string; onChange: (v: Record<string, string>) => void }) {
  return (
    <div>
      <Label>{label}</Label>
      <Input value={typeof value === 'string' ? value : value.en || ''} onChange={(e) => onChange({ ...(typeof value === 'string' ? {} : value), en: e.target.value })} />
    </div>
  );
}

export function Confirm({ open, onClose, onConfirm, title = 'Confirm delete?', error, busy }: { open: boolean; onClose: () => void; onConfirm: () => void; title?: string; error?: string; busy?: boolean }) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      {error && <p role="alert" className="mb-4 text-sm text-danger">{error}</p>}
      <div className="dialog-actions">
        <Button variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button>
        <Button variant="danger" disabled={busy} onClick={onConfirm}>{busy ? 'Deleting…' : 'Delete'}</Button>
      </div>
    </Modal>
  );
}
