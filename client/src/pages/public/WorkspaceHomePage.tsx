// public workspace page
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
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
    return <p className="p-8 text-center text-slate-600">Loading...</p>;
  }

  if (error || !workspace) {
    return (
      <div className="mx-auto max-w-md px-6 py-24 text-center">
        <h1 className="text-2xl font-bold">Workspace not found</h1>
        <p className="mt-2 text-slate-600">Check the link and try again.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="text-3xl font-bold">{workspace.name}</h1>
      <p className="mt-2 text-slate-600">Welcome. Log in or sign up to take tests.</p>

      <div className="mt-8 flex justify-center gap-3">
        <Link
          className="rounded-lg bg-primary px-5 py-2 text-white hover:bg-blue-800"
          to={`/w/${workspace.slug}/signup`}
        >
          Sign up
        </Link>
        <Link
          className="rounded-lg border border-slate-300 px-5 py-2 hover:bg-slate-50"
          to={`/w/${workspace.slug}/login`}
        >
          Log in
        </Link>
      </div>
    </div>
  );
}
