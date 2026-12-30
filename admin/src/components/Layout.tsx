import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Megaphone, Users, FolderTree, Image, CreditCard, Bell, FileText,
  Settings as SettingsIcon, Shield, Tags, LogOut, Menu, X,
} from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../auth';
import { Button } from './ui';

const nav = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/users', label: 'Users', icon: Users },
  { to: '/categories', label: 'Categories', icon: FolderTree },
  { to: '/greetings', label: 'Greetings', icon: Image },
  { to: '/plans', label: 'Plans', icon: CreditCard },
  { to: '/subscriptions', label: 'Subscriptions', icon: CreditCard },
  { to: '/payments', label: 'Payments', icon: CreditCard, superOnly: true },
  { to: '/campaigns', label: 'Notifications', icon: Bell },
  { to: '/ads', label: 'Ads', icon: Megaphone },
  { to: '/pages', label: 'Pages', icon: FileText },
  { to: '/settings', label: 'Settings', icon: SettingsIcon, superOnly: true },
  { to: '/admins', label: 'Admins', icon: Shield, superOnly: true },
  { to: '/topics', label: 'Topics', icon: Tags },
];

export default function Layout() {
  const { admin, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const items = nav.filter((item) => !item.superOnly || admin?.role === 'super_admin');

  return (
    <div className="min-h-screen bg-cream font-body text-ink">
      <aside className={`fixed inset-y-0 left-0 z-40 w-64 overflow-y-auto bg-deep text-cream transition-transform ${open ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0`}>
        <div className="flex h-24 items-center justify-between px-6">
          <div>
            <div className="font-heading text-xl font-extrabold">Shubh Status</div>
            <div className="mt-1 text-xs font-semibold tracking-wide text-gold">Admin Panel</div>
          </div>
          <button className="md:hidden" onClick={() => setOpen(false)}><X size={18} /></button>
        </div>
        <nav className="space-y-1 px-3 pb-5">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setOpen(false)}
              className={({ isActive }) => `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${isActive ? 'bg-primary text-white' : 'text-cream/80 hover:bg-primary/60'}`}
            >
              <item.icon size={18} /> {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <div className="md:pl-64">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-card/90 px-4 backdrop-blur md:px-7">
          <button className="md:hidden" onClick={() => setOpen(true)}><Menu size={20} /></button>
          <div className="flex min-w-0 items-center gap-3">
            <span className="hidden h-9 w-9 items-center justify-center rounded-full bg-cream font-bold text-primary sm:flex">{admin?.name?.slice(0, 1).toUpperCase()}</span>
            <div className="min-w-0">
              <div className="truncate text-sm font-bold">{admin?.name}</div>
              <div className="text-xs font-medium capitalize text-muted">{admin?.role.replace('_', ' ')}</div>
            </div>
          </div>
          <Button variant="ghost" onClick={logout}><LogOut size={16} className="mr-2 inline" />Logout</Button>
        </header>
        <main className="mx-auto max-w-screen-2xl p-4 md:p-7">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
