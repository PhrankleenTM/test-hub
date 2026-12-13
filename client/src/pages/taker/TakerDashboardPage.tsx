// taker home
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Logo } from '../../components/layout/Logo';
import { VerifyBanner } from '../../components/layout/VerifyBanner';
import { WorkspaceSwitcher } from '../../components/layout/WorkspaceSwitcher';
import { CloseIcon, MenuIcon } from '../../components/ui/icons';
import { naira } from '../../utils/money';
import { useAuth } from '../../context/AuthContext';
import { listTakerTests } from '../../api/attempts.api';
import type { TakerTest } from '../../types';
import { ErrorMessage } from '../../components/ui/ErrorMessage';

const statusLabels: Record<string, string> = {
  in_progress: 'In progress',
  submitted: 'Submitted',
  graded: 'Graded',
};

// returns a reason when the test cannot be started
function unavailableReason(test: TakerTest) {
  const now = Date.now();
  if (test.availableFrom && now < new Date(test.availableFrom).getTime()) {
    return 'Not available yet';
  }
  if (test.availableUntil && now > new Date(test.availableUntil).getTime()) {
    return 'Ended';
  }
  if (test.status === 'closed') {
    return 'Ended';
  }
  return '';
}

export function TakerDashboardPage() {
  const { user, workspace, logout, paymentsEnabled } = useAuth();
  const [tests, setTests] = useState<TakerTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setLoading(true);
    listTakerTests()
      .then(setTests)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load tests'))
      .finally(() => setLoading(false));
  }, [workspace?.id]);

  // apply the workspace colour
  useEffect(() => {
    if (workspace?.primaryColor) {
      document.documentElement.style.setProperty('--color-primary', workspace.primaryColor);
    }
    return () => {
      document.documentElement.style.removeProperty('--color-primary');
    };
  }, [workspace]);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-20 border-b border-slate-200/60 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <Logo to="/taker" />

          <div className="hidden items-center gap-2 text-sm sm:flex">
            <Link className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100" to="/taker/progress">
              My progress
            </Link>
            <WorkspaceSwitcher compact />
            <button className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100" onClick={logout}>
              Log out
            </button>
          </div>

          <button
            className="rounded-lg border border-slate-300 p-2 text-slate-600 sm:hidden"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((value) => !value)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>

        {menuOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-2 sm:hidden">
            <div className="px-1 py-2">
              <WorkspaceSwitcher />
            </div>
            <Link
              className="block rounded-lg px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-100"
              to="/taker/progress"
              onClick={() => setMenuOpen(false)}
            >
              My progress
            </Link>
            <button
              className="block w-full rounded-lg px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-100"
              onClick={logout}
            >
              Log out
            </button>
          </div>
        )}
      </header>

      <main className="mx-auto max-w-5xl px-6 py-10">
        <h1 className="text-2xl font-semibold tracking-tight">My tests</h1>
        <p className="text-slate-500">Signed in as {user?.fullName}</p>
        <VerifyBanner />

        <div className="mt-8">
        {loading && <p className="text-slate-500">Loading tests...</p>}
        {error && <ErrorMessage message={error} />}

        {!loading && !error && tests.length === 0 && (
          <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
            No tests yet. Your test setter has not published any.
          </p>
        )}

        <ul className="grid gap-4 sm:grid-cols-2">
          {tests.map((test) => {
            const reason = unavailableReason(test);
            const attemptsLeft = test.attemptsUsed < test.maxAttempts;
            const target = test.inProgressAttemptId
              ? `/taker/attempts/${test.inProgressAttemptId}`
              : !reason && attemptsLeft
                ? `/taker/tests/${test.id}`
                : null;
            const statusText = test.inProgressAttemptId
              ? 'Continue test'
              : statusLabels[test.myStatus ?? ''] ?? 'Not started';

            return (
              <li
                key={test.id}
                className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="min-w-0 truncate font-semibold text-slate-900">{test.title}</h2>
                  <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                    {statusText}
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap gap-1.5 text-xs text-slate-600">
                  <span className="rounded-full bg-slate-100 px-2.5 py-1">
                    {test.durationMinutes} min
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1">
                    {test.questionCount} questions
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-1">
                    {test.totalMarks} marks
                  </span>
                  {paymentsEnabled && test.priceKobo > 0 && (
                    <span className="rounded-full bg-orange-50 px-2.5 py-1 text-orange-700">
                      {naira(test.priceKobo)}
                    </span>
                  )}
                </div>

                <p className="mt-3 text-sm text-slate-500">
                  Attempts: {test.attemptsUsed} of {test.maxAttempts}
                </p>

                <div className="mt-4 flex-1" />

                {target ? (
                  <Link
                    className="inline-flex min-h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-white transition hover:bg-blue-800"
                    to={target}
                  >
                    {test.inProgressAttemptId ? 'Continue test' : 'Open test'}
                  </Link>
                ) : (
                  <span className="rounded-xl bg-slate-100 px-4 py-2.5 text-center text-sm text-slate-500">
                    {reason || 'No attempts left'}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        </div>
      </main>
    </div>
  );
}
