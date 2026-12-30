import ResourcePage from '../components/ResourcePage';
import { getList } from '../api/client';

export default function Categories() {
  return (
    <ResourcePage
      title="Categories"
      endpoint="/categories"
      columns={[
        { key: 'name', label: 'Name', render: (i) => i.name?.en || '' },
        { key: 'parentId', label: 'Level', render: (i) => (i.parentId ? 'Sub-category' : 'Group') },
        { key: 'showInInterests', label: 'Interests', render: (i) => (i.showInInterests ? 'Yes' : 'No') },
        { key: 'order', label: 'Order' },
        { key: 'active', label: 'Active', render: (i) => (i.active ? 'Yes' : 'No') },
      ]}
      fields={[
        { key: 'name', label: 'Name', type: 'localized', required: true },
        {
          key: 'parentId', label: 'Parent', type: 'select',
          options: async () => {
            const res = await getList('/categories', { limit: 100 });
            return res.items.map((c: any) => ({ value: c.id, label: c.name?.en || c.name || c.id }));
          },
        },
        { key: 'imageUrl', label: 'Image URL' },
        { key: 'showInInterests', label: 'Show in Interests', type: 'boolean' },
        { key: 'order', label: 'Order', type: 'number' },
        { key: 'active', label: 'Active', type: 'boolean' },
      ]}
      fromItem={(item) => ({ ...item, parentId: item.parentId ? String(item.parentId?._id || item.parentId) : '' })}
      toPayload={(form) => ({ ...form, parentId: form.parentId || null })}
    />
  );
}
