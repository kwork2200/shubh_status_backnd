import ResourcePage from '../components/ResourcePage';

export default function Plans() {
  return (
    <ResourcePage
      title="Plans"
      endpoint="/plans"
      columns={[
        { key: 'name', label: 'Name', render: (i) => i.name?.en || '' },
        { key: 'period', label: 'Period' },
        { key: 'price', label: 'Price' },
        { key: 'currency', label: 'Currency' },
        { key: 'trialDays', label: 'Trial Days' },
        { key: 'active', label: 'Active', render: (i) => (i.active ? 'Yes' : 'No') },
      ]}
      fields={[
        { key: 'name', label: 'Name', type: 'localized', required: true },
        { key: 'period', label: 'Period', type: 'select', required: true, options: [{ value: 'monthly', label: 'Monthly' }, { value: 'yearly', label: 'Yearly' }] },
        { key: 'price', label: 'Price (INR)', type: 'number', required: true },
        { key: 'currency', label: 'Currency' },
        { key: 'trialDays', label: 'Trial Days', type: 'number' },
        { key: 'benefits', label: 'Benefits', type: 'localizedArray' },
        { key: 'razorpayPlanId', label: 'Razorpay Plan ID' },
        { key: 'active', label: 'Active', type: 'boolean' },
      ]}
    />
  );
}
