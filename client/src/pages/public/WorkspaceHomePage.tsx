// public workspace page
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Logo } from '../../components/layout/Logo';
import { Spinner } from '../../components/ui/Spinner';
import { getWorkspace } from '../../api/auth.api';
import type { WorkspaceLookup } from '../../types';

export function WorkspaceHomePage() {
  const { slug = '' } = useParams();
  const [workspace, setWorkspace] = useState<WorkspaceLookup | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    getWorkspace(slug)
      .then((data) => {
        if (!cancelled) setWorkspace(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Workspace not found');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="px-6 py-5"><Logo /></header>
        <Spinner label="Loading workspace..." />
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="px-6 py-5"><Logo /></header>
        <div className="mx-auto max-w-md px-6 py-24 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">Workspace not found</h1>
          <p className="mt-2 text-slate-500">Check the link and try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="px-6 py-5"><Logo /></header>
      <main className="mx-auto max-w-md px-6 py-16 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-xl font-bold text-white shadow-sm">
          {workspace.name.charAt(0).toUpperCase()}
        </div>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight">{workspace.name}</h1>
        <p className="mt-2 text-slate-500">Welcome. Log in or sign up to take tests.</p>

        <div className="mt-8 flex justify-center gap-3">
          <Link
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
            to={`/w/${workspace.slug}/signup`}
          >
            Sign up
          </Link>
          <Link
            className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
            to={`/w/${workspace.slug}/login`}
          >
            Log in
          </Link>
        </div>
      </main>
    </div>
  );
}
