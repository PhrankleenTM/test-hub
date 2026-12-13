// sidebar shell for admin pages
import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Logo } from './Logo';
import { WorkspaceSwitcher } from './WorkspaceSwitcher';

const navItems: {
  to: string;
  label: string;
  end?: boolean;
  ownerOnly?: boolean;
  paymentsOnly?: boolean;
}[] = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/analytics', label: 'Analytics' },
  { to: '/admin/bank', label: 'Question bank' },
  { to: '/admin/takers', label: 'Test takers' },
  { to: '/admin/team', label: 'Team' },
  { to: '/admin/billing', label: 'Billing', ownerOnly: true, paymentsOnly: true },
  { to: '/admin/earnings', label: 'Earnings', ownerOnly: true, paymentsOnly: true },
  { to: '/admin/branding', label: 'Branding', ownerOnly: true },
];

export function AdminLayout() {
  const { user, logout, paymentsEnabled } = useAuth();
  const [open, setOpen] = useState(false);
  const isOwner = user?.role === 'owner';

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `block rounded-xl px-3 py-2 text-sm font-medium ${
      isActive ? 'bg-blue-50 text-primary' : 'text-slate-600 hover:bg-slate-100'
    }`;

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {open && (
        <div
          className="fixed inset-0 z-20 bg-black/30 lg:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-30 w-64 transform border-r border-slate-200 bg-white transition-transform lg:static lg:translate-x-0 ${
          open ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-full flex-col">
          <div className="border-b border-slate-200 px-5 py-4">
            <Logo to="/admin" />
          </div>

          <div className="px-4 py-4">
            <WorkspaceSwitcher />
          </div>

          <nav className="flex-1 space-y-1 px-3">
            {navItems
              .filter((item) => !item.ownerOnly || isOwner)
              .filter((item) => !item.paymentsOnly || paymentsEnabled)
              .map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={linkClass}>
                  {item.label}
                </NavLink>
              ))}
          </nav>

          <div className="space-y-1 border-t border-slate-200 p-3">
            <Link className={linkClass({ isActive: false })} to="/account">
              Account
            </Link>
            <button
              className="block w-full rounded-xl px-3 py-2 text-left text-sm font-medium text-slate-600 hover:bg-slate-100"
              onClick={logout}
            >
              Log out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-3 lg:hidden">
          <button
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            onClick={() => setOpen(true)}
          >
            Menu
          </button>
          <span className="font-semibold">TestHub</span>
        </header>

        <main className="min-w-0 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
