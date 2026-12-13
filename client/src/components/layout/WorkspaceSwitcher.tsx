// pick the active workspace
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { CheckIcon, ChevronDownIcon } from '../ui/icons';

type Props = { compact?: boolean };

export function WorkspaceSwitcher({ compact = false }: Props) {
  const { memberships, workspace, switchWorkspace } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busyId, setBusyId] = useState('');
  const boxRef = useRef<HTMLDivElement>(null);

  // close on outside click or escape
  useEffect(() => {
    if (!open) return;

    function onMouseDown(event: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }

    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  if (memberships.length === 0) {
    return null;
  }

  const active = memberships.find((item) => item.workspace.id === workspace?.id) ?? memberships[0];

  async function choose(workspaceId: string) {
    if (workspaceId === workspace?.id) {
      setOpen(false);
      return;
    }

    setBusyId(workspaceId);
    const membership = memberships.find((item) => item.workspace.id === workspaceId);
    try {
      await switchWorkspace(workspaceId);
      setOpen(false);
      navigate(membership?.role === 'test_taker' ? '/taker' : '/admin');
    } finally {
      setBusyId('');
    }
  }

  function avatar(name: string, logoUrl: string | null | undefined, size = 'h-8 w-8') {
    if (logoUrl) {
      return <img src={logoUrl} alt="" className={`${size} shrink-0 rounded-lg object-cover`} />;
    }
    return (
      <span
        className={`${size} flex shrink-0 items-center justify-center rounded-lg bg-primary text-xs font-semibold text-white`}
      >
        {name.charAt(0).toUpperCase()}
      </span>
    );
  }

  return (
    <div ref={boxRef} className={`relative ${compact ? 'w-52' : 'w-full'}`}>
      <button
        type="button"
        className="flex w-full items-center gap-2 rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-left text-sm transition hover:border-slate-400"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        {avatar(active.workspace.name, active.workspace.logoUrl)}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium text-slate-800">
            {active.workspace.name}
          </span>
          <span className="block text-xs capitalize text-slate-500">
            {active.role.replace('_', ' ')}
          </span>
        </span>
        <ChevronDownIcon
          className={`h-4 w-4 shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          className="absolute left-0 right-0 z-40 mt-2 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
          role="listbox"
        >
          <ul className="max-h-72 overflow-y-auto p-1.5">
            {memberships.map((membership) => (
              <li key={membership.workspace.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={membership.workspace.id === active.workspace.id}
                  className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left text-sm hover:bg-slate-100 disabled:opacity-50"
                  disabled={busyId === membership.workspace.id}
                  onClick={() => choose(membership.workspace.id)}
                >
                  {avatar(membership.workspace.name, membership.workspace.logoUrl)}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-slate-800">{membership.workspace.name}</span>
                    <span className="block text-xs capitalize text-slate-500">
                      {membership.role.replace('_', ' ')}
                    </span>
                  </span>
                  {membership.workspace.id === active.workspace.id && (
                    <CheckIcon className="h-4 w-4 shrink-0 text-primary" />
                  )}
                </button>
              </li>
            ))}
          </ul>
          <div className="border-t border-slate-100 p-1.5">
            <Link
              className="block rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-100"
              to="/account"
              onClick={() => setOpen(false)}
            >
              Manage workspaces
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
