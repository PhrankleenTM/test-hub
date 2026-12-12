// pick the active workspace
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function WorkspaceSwitcher() {
  const { memberships, workspace, switchWorkspace } = useAuth();
  const navigate = useNavigate();

  if (memberships.length === 0) {
    return null;
  }

  async function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    const workspaceId = event.target.value;
    if (!workspaceId || workspaceId === workspace?.id) return;

    const membership = memberships.find((item) => item.workspace.id === workspaceId);
    await switchWorkspace(workspaceId);
    navigate(membership?.role === 'test_taker' ? '/taker' : '/admin');
  }

  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-slate-500">
        Workspace
      </span>
      <select
        className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
        value={workspace?.id ?? ''}
        onChange={handleChange}
      >
        {memberships.map((membership) => (
          <option key={membership.workspace.id} value={membership.workspace.id}>
            {membership.workspace.name}
            {membership.role === 'test_taker' ? ' (taker)' : ''}
          </option>
        ))}
      </select>
    </label>
  );
}
