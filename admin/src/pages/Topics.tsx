import ResourcePage from '../components/ResourcePage';

export default function Topics() {
  return (
    <ResourcePage
      title="Notification Topics"
      endpoint="/notification-topics"
      columns={[
        { key: 'key', label: 'Key' },
        { key: 'name', label: 'Name', render: (i) => i.name?.en || '' },
        { key: 'order', label: 'Order' },
        { key: 'active', label: 'Active', render: (i) => (i.active ? 'Yes' : 'No') },
      ]}
      fields={[
        { key: 'key', label: 'Key', required: true, placeholder: 'festivals', readOnlyOnEdit: true },
        { key: 'name', label: 'Name', type: 'localized', required: true },
        { key: 'order', label: 'Order', type: 'number' },
        { key: 'active', label: 'Active', type: 'boolean' },
      ]}
      toPayload={(form, item) => item ? { name: form.name, order: form.order, active: form.active } : { key: String(form.key).trim().toLowerCase().replace(/\s+/g, '-'), name: form.name, order: form.order, active: form.active }}
    />
  );
}
