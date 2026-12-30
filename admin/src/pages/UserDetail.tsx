import { useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, assetUrl, errorMessage, getOne } from '../api/client';
import { Button, Card, ErrorBox, Spinner } from '../components/ui';

export default function UserDetail() {
  const { id } = useParams();
  const qc = useQueryClient();
  const { data, isLoading, error } = useQuery({ queryKey: ['user', id], queryFn: () => getOne(`/users/${id}`) });
  const removePhoto = useMutation({
    mutationFn: async () => api.patch(`/users/${id}`, { photoUrl: null }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['user', id] }),
  });
  if (isLoading) return <Spinner />;
  if (error || !data) return <Card className="p-6 text-danger">User not found</Card>;
  const { user, posts = [], payments = [], devices = [] } = data;
  return (
    <div className="space-y-4">
      <ErrorBox message={removePhoto.isError ? errorMessage(removePhoto.error) : ''} />
      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-4">
            {user.photoUrl ? <img src={assetUrl(user.photoUrl)} className="h-16 w-16 rounded-full object-cover" alt="" /> : <div className="flex h-16 w-16 items-center justify-center rounded-full bg-peach font-heading text-xl">{user.name?.[0]}</div>}
            <div>
              <h1 className="font-heading text-2xl font-bold">{user.name}</h1>
              <div className="text-sm text-muted">{user.phone || user.email || '—'} • {Object.keys(user.linkedLogins || {}).join(' · ') || 'OTP'} • {user.status}</div>
              <div className="text-sm">Premium: {user.premium?.isPremium ? 'Yes' : 'No'} {user.premium?.expiresAt ? `until ${new Date(user.premium.expiresAt).toLocaleDateString()}` : ''}</div>
            </div>
          </div>
          {user.photoUrl && <Button variant="secondary" onClick={() => removePhoto.mutate()}>Remove Photo</Button>}
        </div>
      </Card>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="mb-3 font-heading text-lg font-bold">Photo on all greetings</h2>
          {(user.greetingPhotoUrl || user.photoUrl) && <img className="mb-2 h-16 w-16 rounded-full object-cover" alt="Greeting avatar" src={assetUrl(user.greetingPhotoUrl || user.photoUrl)} />}
          <p className="mb-4 text-sm">{user.greetingPhotoUrl ? 'Custom greeting photo' : 'Uses profile photo'}</p>
          {posts.length > 0 && <section className="mb-6">
            <h2 className="mb-3 font-heading text-lg font-bold">Previous photos (not used)</h2>
            {posts.map((post: any) => <div key={post._id} className="flex items-center gap-3 border-b border-border py-2">
              <img src={assetUrl(post.imageUrl)} alt="Greeting" className="h-16 w-14 rounded object-cover" />
              <img src={assetUrl(user.greetingPhotos[post._id])} alt="User photo" className="h-12 w-12 rounded-full object-cover" />
              <span>{post.title?.en || post.title?.hi || String(post._id)}</span>
            </div>)}
          </section>}
          <h2 className="mb-3 font-heading text-lg font-bold">Payments</h2>
          <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead className="text-left text-muted"><tr><th className="py-2">Amount</th><th>Status</th><th>Razorpay ID</th><th>Date</th></tr></thead><tbody>{payments.map((p: any) => <tr key={p.id} className="border-t border-border"><td className="py-2">₹{p.amount}</td><td>{p.status}</td><td>{p.razorpayPaymentId || '-'}</td><td>{p.createdAt ? new Date(p.createdAt).toLocaleDateString() : ''}</td></tr>)}</tbody></table></div>
        </Card>
        <Card className="p-4">
          <h2 className="mb-3 font-heading text-lg font-bold">Devices</h2>
          <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead className="text-left text-muted"><tr><th className="py-2">Platform</th><th>Version</th><th>Last Seen</th></tr></thead><tbody>{devices.map((d: any) => <tr key={d.id} className="border-t border-border"><td className="py-2">{d.platform}</td><td>{d.appVersion || '-'}</td><td>{d.lastSeenAt ? new Date(d.lastSeenAt).toLocaleString() : ''}</td></tr>)}</tbody></table></div>
        </Card>
      </div>
    </div>
  );
}
