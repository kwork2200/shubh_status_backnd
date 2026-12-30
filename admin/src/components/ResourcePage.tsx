import { ReactNode, useEffect, useState } from 'react';
import { create, errorMessage, getList, remove, update } from '../api/client';
import { Button, Card, Confirm, Empty, ErrorBox, Input, Label, LInput, Modal, Select, Spinner, Textarea } from './ui';
import { Plus, Search, Pencil, Trash2 } from 'lucide-react';

export type Field = {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'select' | 'localized' | 'localizedArray' | 'textarea' | 'boolean' | 'date' | 'password';
  options?: { value: string; label: string }[] | (() => Promise<{ value: string; label: string }[]>);
  required?: boolean;
  placeholder?: string;
  readOnlyOnEdit?: boolean;
};

export type Column = { key: string; label: string; render?: (item: any) => any };

type Props = {
  title: string;
  endpoint: string;
  columns: Column[];
  fields: Field[];
  initial?: Record<string, any>;
  fromItem?: (item: any) => Record<string, any>;
  toPayload?: (form: Record<string, any>, item: any) => Record<string, any>;
  search?: boolean;
  headerExtra?: ReactNode;
};

function defaultForm(fields: Field[], initial?: Record<string, any>) {
  const form: Record<string, any> = { ...(initial || {}) };
  for (const field of fields) {
    if (form[field.key] === undefined) {
      if (field.type === 'localized' || field.type === 'localizedArray') form[field.key] = field.type === 'localized' ? { en: '' } : { en: [] };
      else if (field.type === 'boolean') form[field.key] = false;
      else if (field.type === 'number') form[field.key] = 0;
      else form[field.key] = '';
    }
  }
  return form;
}

export default function ResourcePage({ title, endpoint, columns, fields, initial, fromItem, toPayload, search = true, headerExtra }: Props) {
  const [items, setItems] = useState<any[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [deleteItem, setDeleteItem] = useState<any>(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);
  const [optionsMap, setOptionsMap] = useState<Record<string, { value: string; label: string }[]>>({});

  const load = async (p = page, q = query) => {
    setLoading(true);
    setError('');
    try {
      const res = await getList(endpoint, { page: p, limit: 20, search: q || undefined });
      setItems(res.items);
      setPage(res.page);
      setTotal(res.total);
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(1, ''); }, [endpoint]);

  useEffect(() => {
    fields.forEach((field) => {
      if (field.type === 'select' && typeof field.options === 'function' && !optionsMap[field.key]) {
        field.options().then((opts) => setOptionsMap((m) => ({ ...m, [field.key]: opts }))).catch(() => {});
      }
    });
  }, [fields, optionsMap]);

  const totalPages = Math.max(1, Math.ceil(total / 20));

  const openCreate = () => {
    setEditing(null);
    setForm(defaultForm(fields, initial));
    setModalOpen(true);
  };

  const openEdit = (item: any) => {
    setEditing(item);
    setForm(defaultForm(fields, fromItem ? fromItem(item) : item));
    setModalOpen(true);
  };

  const submit = async () => {
    setError('');
    try {
      const payload = toPayload ? toPayload(form, editing) : form;
      if (editing) await update(`${endpoint}/${editing.id}`, payload);
      else await create(endpoint, payload);
      setModalOpen(false);
      await load(page, query);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const doDelete = async () => {
    if (!deleteItem || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await remove(`${endpoint}/${deleteItem.id}`);
      setDeleteItem(null);
      await load(page, query);
    } catch (e) {
      const message = errorMessage(e);
      setDeleteError(endpoint === '/categories' && message === 'Delete child categories first'
        ? 'This group contains sub-categories. Move them to another parent or delete them first.'
        : message);
    } finally {
      setDeleting(false);
    }
  };

  const setField = (key: string, value: any) => setForm((f) => ({ ...f, [key]: value }));

  const fieldOptions = (field: Field) => {
    if (Array.isArray(field.options)) return field.options;
    return optionsMap[field.key] || [];
  };

  return (
    <div className="space-y-4">
      <Card className="p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h1 className="font-heading text-2xl font-bold text-ink">{title}</h1>
          <div className="flex items-center gap-2">
            {search && (
              <div className="relative">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
                <Input className="pl-9" placeholder="Search" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load(1, query)} />
              </div>
            )}
            {headerExtra}
            <Button onClick={openCreate}><Plus size={16} className="mr-1 inline" />Add</Button>
          </div>
        </div>
      </Card>

      <ErrorBox message={error} />
      <Card className="overflow-hidden">
        {loading ? <Spinner /> : items.length === 0 ? <Empty /> : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead className="bg-cream text-left text-muted">
                <tr>{columns.map((c) => <th key={c.key} className="px-4 py-3 font-semibold">{c.label}</th>)}<th className="px-4 py-3 text-right">Actions</th></tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id || item._id} className="border-t border-border">
                    {columns.map((c) => <td key={c.key} className="px-4 py-3">{c.render ? c.render(item) : String(item[c.key] ?? '')}</td>)}
                    <td className="px-4 py-3 text-right">
                      <button aria-label="Edit" className="rounded-lg p-2 text-link hover:bg-cream" onClick={() => openEdit(item)}><Pencil size={16} /></button>
                      <button aria-label="Delete" className="rounded-lg p-2 text-danger hover:bg-cream" onClick={() => setDeleteItem(item)}><Trash2 size={16} /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between border-t border-border px-4 py-3 text-sm text-muted">
          <div>Page {page} of {totalPages} • {total} total</div>
          <div className="flex gap-2">
            <Button variant="secondary" disabled={page <= 1} onClick={() => load(page - 1, query)}>Prev</Button>
            <Button variant="secondary" disabled={page >= totalPages} onClick={() => load(page + 1, query)}>Next</Button>
          </div>
        </div>
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={`${editing ? 'Edit' : 'Add'} ${title === 'Categories' ? 'Category' : title.replace(/s$/, '')}`} wide>
        {error && <div className="mb-4"><ErrorBox message={error} /></div>}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {fields.map((field) => (
            <div key={field.key} className={field.type === 'textarea' || field.type === 'localizedArray' ? 'md:col-span-2' : field.type === 'boolean' ? 'self-end' : ''}>
              {field.type !== 'boolean' && field.type !== 'localized' && field.type !== 'localizedArray' && <Label>{field.label}{field.required ? ' *' : ''}</Label>}
              {field.type === 'localized' ? (
                <LInput label={field.required ? field.label + ' *' : field.label} value={form[field.key] || { en: '' }} onChange={(v) => setField(field.key, v)} />
              ) : field.type === 'localizedArray' ? (
                <div>
                  <Label>{field.label} — one per line</Label>
                  <Textarea rows={4} value={(form[field.key]?.en || []).join('\n')} onChange={(e) => setField(field.key, { ...form[field.key], en: e.target.value.split('\n') })} />
                </div>
              ) : field.type === 'textarea' ? (
                <Textarea rows={5} value={form[field.key] || ''} onChange={(e) => setField(field.key, e.target.value)} />
              ) : field.type === 'select' ? (
                <Select value={form[field.key] || ''} onChange={(e) => setField(field.key, e.target.value)}>
                  <option value="">Select</option>
                  {fieldOptions(field).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Select>
              ) : field.type === 'boolean' ? (
                <label className="check-field"><input type="checkbox" checked={Boolean(form[field.key])} onChange={(e) => setField(field.key, e.target.checked)} /> {field.label}</label>
              ) : field.type === 'date' ? (
                <Input type="datetime-local" value={form[field.key] ? String(form[field.key]).slice(0, 16) : ''} onChange={(e) => setField(field.key, e.target.value ? new Date(e.target.value).toISOString() : '')} />
              ) : (
                <><Input type={field.type === 'number' ? 'number' : field.type === 'password' ? 'password' : 'text'} value={form[field.key] ?? ''} readOnly={Boolean(editing && field.readOnlyOnEdit)} onChange={(e) => setField(field.key, field.type === 'number' ? Number(e.target.value) : e.target.value)} placeholder={field.placeholder} />{editing && field.readOnlyOnEdit && <p className="mt-1 text-xs text-muted">Permanent key: edit the name, order or status below.</p>}</>
              )}
            </div>
          ))}
        </div>
        <div className="dialog-actions">
          <Button variant="secondary" onClick={() => setModalOpen(false)}>Cancel</Button>
          <Button onClick={submit}>{editing ? 'Save' : 'Create'}</Button>
        </div>
      </Modal>

      <Confirm open={Boolean(deleteItem)} error={deleteError} busy={deleting}
        title={deleteItem?.name?.en ? `Delete “${deleteItem.name.en}”?` : undefined}
        onClose={() => { if (!deleting) { setDeleteItem(null); setDeleteError(''); } }} onConfirm={doDelete} />
    </div>
  );
}
