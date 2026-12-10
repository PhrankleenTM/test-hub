// unknown page
import { Link } from 'react-router-dom';
import { Logo } from '../components/layout/Logo';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="px-6 py-5">
        <Logo />
      </header>
      <main className="mx-auto max-w-md px-6 py-24 text-center">
        <p className="text-sm font-semibold uppercase tracking-wide text-primary">404</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Page not found</h1>
        <p className="mt-2 text-slate-500">The page you are looking for does not exist.</p>
        <Link
          className="mt-8 inline-block rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
          to="/"
        >
          Go home
        </Link>
      </main>
    </div>
  );
}
