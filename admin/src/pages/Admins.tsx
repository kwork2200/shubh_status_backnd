import ResourcePage from '../components/ResourcePage';

export default function Admins() {
  return (
    <ResourcePage
      title="Admins"
      endpoint="/admins"
      columns={[
        { key: 'name', label: 'Name' },
        { key: 'email', label: 'Email' },
        { key: 'role', label: 'Role' },
        { key: 'active', label: 'Active', render: (i) => (i.active ? 'Yes' : 'No') },
      ]}
      fields={[
        { key: 'name', label: 'Name', required: true },
        { key: 'email', label: 'Email', required: true },
        { key: 'password', label: 'Password', type: 'password', placeholder: 'Leave blank to keep' },
        { key: 'role', label: 'Role', type: 'select', options: [{ value: 'super_admin', label: 'Super Admin' }, { value: 'editor', label: 'Editor' }] },
        { key: 'active', label: 'Active', type: 'boolean' },
      ]}
      toPayload={(form, item) => {
        const payload: any = { ...form };
        if (item && !payload.password) delete payload.password;
        return payload;
      }}
    />
  );
}
