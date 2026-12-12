// guards pages by login and role
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

type Props = {
  role?: 'admin' | 'test_taker';
};

export function ProtectedRoute({ role }: Props) {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="p-8 text-center text-slate-600">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!role) {
    return <Outlet />;
  }

  const isAdmin = user.role === 'owner' || user.role === 'admin';

  if (role === 'admin' && !isAdmin) {
    return <Navigate to={user.workspaceId ? '/taker' : '/account'} replace />;
  }

  if (role === 'test_taker' && user.role !== 'test_taker') {
    return <Navigate to={user.workspaceId ? '/admin' : '/account'} replace />;
  }

  return <Outlet />;
}
