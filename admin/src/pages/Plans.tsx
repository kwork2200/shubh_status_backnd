import ResourcePage from '../components/ResourcePage';

export default function Plans() {
  return (
    <ResourcePage
      title="Plans"
      endpoint="/plans"
      columns={[
        { key: 'name', label: 'Name', render: (i) => i.name?.en || '' },
        { key: 'period', label: 'Period' },
        { key: 'revenueCatProductId', label: 'RevenueCat product' },
        { key: 'price', label: 'Price' },
        { key: 'currency', label: 'Currency' },
        { key: 'trialDays', label: 'Trial Days' },
        { key: 'active', label: 'Active', render: (i) => (i.active ? 'Yes' : 'No') },
      ]}
      fields={[
        { key: 'name', label: 'Name', type: 'localized', required: true },
        { key: 'period', label: 'Period', type: 'select', required: true, options: [{ value: 'monthly', label: 'Monthly' }, { value: 'yearly', label: 'Yearly' }, { value: 'lifetime', label: 'Lifetime' }] },
        { key: 'price', label: 'Reference price (store price appears in app)', type: 'number', required: true },
        { key: 'currency', label: 'Currency' },
        { key: 'trialDays', label: 'Trial Days', type: 'number' },
        { key: 'benefits', label: 'Benefits', type: 'localizedArray' },
        { key: 'razorpayPlanId', label: 'Razorpay Plan ID' },
        { key: 'revenueCatProductId', label: 'RevenueCat product ID (exact store product ID)' },
        { key: 'active', label: 'Active', type: 'boolean' },
      ]}
    />
  );
}
