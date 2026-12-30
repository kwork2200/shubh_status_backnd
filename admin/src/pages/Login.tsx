import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../auth';
import { Button, Card, ErrorBox, Input, Label } from '../components/ui';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-deep p-4">
      <Card className="w-full max-w-md p-8">
        <div className="mb-6 text-center">
          <div className="font-heading text-3xl font-extrabold text-primary">Shubh Status</div>
          <div className="text-sm text-muted">Admin Panel Login</div>
        </div>
        <form onSubmit={submit} className="space-y-5">
          <ErrorBox message={error} />
          <div><Label>Email</Label><Input autoComplete="username" placeholder="name@example.com" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
          <div><Label>Password</Label><Input autoComplete="current-password" placeholder="Enter your password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
          <Button className="w-full" disabled={loading}>{loading ? 'Logging in...' : 'Login'}</Button>
        </form>
      </Card>
    </div>
  );
}
