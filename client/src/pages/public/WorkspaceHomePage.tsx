// public workspace page
import { Link, useParams } from 'react-router-dom';
import { Logo } from '../../components/layout/Logo';
import { Spinner } from '../../components/ui/Spinner';
import { useWorkspaceBranding } from '../../hooks/useWorkspaceBranding';

export function WorkspaceHomePage() {
  const { slug = '' } = useParams();
  const { workspace, loading, error } = useWorkspaceBranding(slug);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="px-6 py-5">
          <Logo />
        </header>
        <Spinner label="Loading workspace..." />
      </div>
    );
  }

  if (error || !workspace) {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="px-6 py-5">
          <Logo />
        </header>
        <div className="mx-auto max-w-md px-6 py-24 text-center">
          <h1 className="text-2xl font-semibold tracking-tight">Workspace not found</h1>
          <p className="mt-2 text-slate-500">Check the link and try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="px-6 py-5">
        {workspace.logoUrl ? (
          <img src={workspace.logoUrl} alt="" className="h-9 w-9 rounded-lg object-cover" />
        ) : (
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
            {workspace.name.charAt(0).toUpperCase()}
          </div>
        )}
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col items-center justify-center px-6 pb-16 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">{workspace.name}</h1>
        <p className="mt-2 text-slate-500">
          {workspace.welcomeMessage || 'Welcome. Log in or sign up to take tests.'}
        </p>

        <div className="mt-8 flex justify-center gap-3">
          <Link
            className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white hover:opacity-90"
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

        {workspace.contactEmail && (
          <p className="mt-10 text-sm text-slate-500">
            Questions? Contact{' '}
            <a className="text-primary hover:underline" href={`mailto:${workspace.contactEmail}`}>
              {workspace.contactEmail}
            </a>
          </p>
        )}
      </main>

      <footer className="pb-6 text-center text-xs text-slate-400">Powered by TestHub</footer>
    </div>
  );
}
