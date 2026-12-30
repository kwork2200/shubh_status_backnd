import { useQuery } from '@tanstack/react-query';
import { getOne } from '../api/client';
import { Card, Spinner } from '../components/ui';
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';

export default function Dashboard() {
  const { data, isLoading, error } = useQuery({ queryKey: ['stats'], queryFn: () => getOne('/stats') });
  if (isLoading) return <Spinner />;
  if (error) return <Card className="p-6 text-danger">Failed to load stats</Card>;
  const stats = data || {};
  const cards = [
    ['Total Users', stats.totalUsers], ['New Today', stats.newToday], ['Active Premium', stats.activePremium], ['Trials', stats.trials],
    ['Revenue Month', `₹${stats.revenueMonth || 0}`], ['Shares', stats.shares], ['Downloads', stats.downloads],
  ];
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map(([label, value]) => (
          <Card key={String(label)} className="p-4">
            <div className="text-sm text-muted">{label}</div>
            <div className="mt-1 font-heading text-2xl font-bold text-primary">{value ?? 0}</div>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 font-heading text-lg font-bold">Signups (30 days)</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <LineChart data={stats.signups || []}>
                <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Line type="monotone" dataKey="count" stroke="#5B1424" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card className="p-4">
          <h2 className="mb-3 font-heading text-lg font-bold">Top Greetings</h2>
          <div className="h-64">
            <ResponsiveContainer>
              <BarChart data={(stats.topGreetings || []).map((g: any) => ({ name: g.title?.en || 'Greeting', shares: g.shares }))}>
                <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="shares" fill="#F5A623" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
}
