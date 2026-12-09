// taker home
import { useAuth } from '../../context/AuthContext';

export function TakerDashboardPage() {
  const { user, workspace, logout } = useAuth();

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">My tests</h1>
          <p className="text-slate-600">
            {user?.fullName} at {workspace?.name}
          </p>
        </div>
        <button className="text-sm text-slate-600 underline" onClick={logout}>
          Log out
        </button>
      </div>

      <p className="mt-8 text-slate-500">Published tests will appear here in a later phase.</p>
    </div>
  );
}
