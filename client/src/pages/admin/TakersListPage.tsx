// all takers in the workspace
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listTakers } from '../../api/results.api';
import type { TakerRow } from '../../types';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';

export function TakersListPage() {
  const [takers, setTakers] = useState<TakerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    listTakers()
      .then(setTakers)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load takers'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <Link className="text-sm text-slate-500 hover:underline" to="/admin">
        Back to dashboard
      </Link>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Test takers</h1>
      <p className="text-slate-500">Everyone who signed up in your workspace.</p>

      {loading && <Spinner label="Loading takers..." />}
      {error && <div className="mt-6"><ErrorMessage message={error} /></div>}

      {!loading && !error && takers.length === 0 && (
        <div className="mt-6">
          <EmptyState title="No takers yet" description="Share your workspace link to get sign ups." />
        </div>
      )}

      {takers.length > 0 && (
        <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">Email</th>
                  <th className="px-5 py-3">Candidate ID</th>
                  <th className="px-5 py-3">Joined</th>
                  <th className="px-5 py-3">Attempts</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {takers.map((taker) => (
                  <tr key={taker.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3 font-medium text-slate-900">{taker.fullName}</td>
                    <td className="px-5 py-3 text-slate-600">{taker.email}</td>
                    <td className="px-5 py-3 text-slate-600">{taker.candidateId || '-'}</td>
                    <td className="px-5 py-3 text-slate-500">
                      {new Date(taker.joinedAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3">{taker.attemptCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
