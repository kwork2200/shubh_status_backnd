import ResourcePage from '../components/ResourcePage';

export default function Pages() {
  return (
    <ResourcePage
      title="Policy Pages"
      headerExtra={<span className="max-w-xs text-xs text-muted">Privacy, refund and terms shown in the app. Replace sample text with your approved policy.</span>}
      endpoint="/pages"
      columns={[
        { key: 'slug', label: 'Slug' },
        { key: 'title', label: 'Title' },
      ]}
      fields={[
        { key: 'slug', label: 'Slug', required: true, placeholder: 'privacy', readOnlyOnEdit: true },
        { key: 'title', label: 'Title', required: true },
        { key: 'body', label: 'Body', type: 'textarea' },
      ]}
      toPayload={(form, item) => item ? { title: form.title, body: form.body } : { slug: String(form.slug).trim().toLowerCase(), title: form.title, body: form.body }}
    />
  );
}
