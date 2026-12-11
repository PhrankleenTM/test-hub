// top bar for admin pages
import { Link } from 'react-router-dom';
import { Logo } from './Logo';
import { useAuth } from '../../context/AuthContext';

export function AdminHeader() {
  const { user, logout } = useAuth();
  const isOwner = user?.role === 'owner';

  return (
    <header className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-6 py-4">
        <Logo to="/admin" />
        <div className="flex flex-wrap items-center gap-1 text-sm">
          <Link
            className="rounded-lg px-3 py-2 font-medium text-slate-600 hover:bg-slate-100"
            to="/admin"
          >
            Dashboard
          </Link>
          <Link
            className="rounded-lg px-3 py-2 font-medium text-slate-600 hover:bg-slate-100"
            to="/admin/bank"
          >
            Question bank
          </Link>
          <Link
            className="rounded-lg px-3 py-2 font-medium text-slate-600 hover:bg-slate-100"
            to="/admin/takers"
          >
            Test takers
          </Link>
          <Link
            className="rounded-lg px-3 py-2 font-medium text-slate-600 hover:bg-slate-100"
            to="/admin/team"
          >
            Team
          </Link>
          {isOwner && (
            <Link
              className="rounded-lg px-3 py-2 font-medium text-slate-600 hover:bg-slate-100"
              to="/admin/branding"
            >
              Branding
            </Link>
          )}
          <button className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100" onClick={logout}>
            Log out
          </button>
        </div>
      </div>
    </header>
  );
}
