import ResourcePage from '../components/ResourcePage';

export default function Pages() {
  return (
    <ResourcePage
      title="Policy Pages"
      endpoint="/pages"
      columns={[
        { key: 'slug', label: 'Slug' },
        { key: 'title', label: 'Title' },
      ]}
      fields={[
        { key: 'slug', label: 'Slug', required: true, placeholder: 'privacy' },
        { key: 'title', label: 'Title', required: true },
        { key: 'body', label: 'Body', type: 'textarea' },
      ]}
    />
  );
}
