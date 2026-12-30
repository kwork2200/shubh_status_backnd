import { Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './auth';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import UserDetail from './pages/UserDetail';
import Categories from './pages/Categories';
import Greetings from './pages/Greetings';
import Plans from './pages/Plans';
import Subscriptions from './pages/Subscriptions';
import Payments from './pages/Payments';
import Campaigns from './pages/Campaigns';
import Pages from './pages/Pages';
import Settings from './pages/Settings';
import Admins from './pages/Admins';
import Ads from './pages/Ads';
import Topics from './pages/Topics';

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1, refetchOnWindowFocus: false } } });

function Protected() {
  const { token } = useAuth();
  return token ? <Layout /> : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route element={<Protected />}>
            <Route path="/" element={<Dashboard />} />
            <Route path="/users" element={<Users />} />
            <Route path="/users/:id" element={<UserDetail />} />
            <Route path="/categories" element={<Categories />} />
            <Route path="/greetings" element={<Greetings />} />
            <Route path="/plans" element={<Plans />} />
            <Route path="/subscriptions" element={<Subscriptions />} />
            <Route path="/payments" element={<Payments />} />
            <Route path="/campaigns" element={<Campaigns />} />
            <Route path="/ads" element={<Ads />} />
            <Route path="/pages" element={<Pages />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/admins" element={<Admins />} />
            <Route path="/topics" element={<Topics />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </QueryClientProvider>
  );
}
