// results table for one test
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getTestAttempts, releaseResults } from '../../api/results.api';
import type { TestAttemptsResponse } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';
import { downloadCsv } from '../../utils/csv';

const statusTones = { in_progress: 'orange', submitted: 'blue', graded: 'green' } as const;

export function TestResultsPage() {
  const { testId = '' } = useParams();
  const [data, setData] = useState<TestAttemptsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [releasing, setReleasing] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setData(await getTestAttempts(testId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load results');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [testId]);

  const attempts = useMemo(() => {
    if (!data) return [];
    return data.attempts.filter((attempt) => {
      const matchesSearch = `${attempt.fullName} ${attempt.email}`
        .toLowerCase()
        .includes(search.toLowerCase());
      const matchesStatus = status === 'all' || attempt.status === status;
      return matchesSearch && matchesStatus;
    });
  }, [data, search, status]);

  async function handleRelease() {
    if (!window.confirm('Release results to every taker of this test?')) return;
    setReleasing(true);
    setError('');
    try {
      await releaseResults(testId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not release results');
    } finally {
      setReleasing(false);
    }
  }

  function exportCsv() {
    const rows: (string | number | null)[][] = [
      [
        'Name',
        'Candidate ID',
        'Email',
        'Status',
        'Objective',
        'Theory',
        'Total',
        'Percentage',
        'Passed',
        'Submitted',
        'Tab switches',
      ],
      ...attempts.map((attempt) => [
        attempt.fullName,
        attempt.candidateId,
        attempt.email,
        attempt.status,
        attempt.objectiveScore,
        attempt.theoryScore,
        attempt.totalScore,
        attempt.percentage,
        attempt.passed ? 'Yes' : 'No',
        attempt.submittedAt ? new Date(attempt.submittedAt).toLocaleString() : '',
        attempt.tabSwitchCount,
      ]),
    ];
    downloadCsv(`results-${data?.test.title ?? 'test'}.csv`, rows);
  }

  if (loading) {
    return <Spinner label="Loading results..." />;
  }

  if (error && !data) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <ErrorMessage message={error} />
        <Link className="mt-6 inline-block text-primary" to="/admin">
          Back to dashboard
        </Link>
      </div>
    );
  }

  if (!data) return null;

  const finished = data.attempts.filter((attempt) => attempt.status !== 'in_progress');
  const average =
    finished.length > 0
      ? Math.round(
          (finished.reduce((sum, attempt) => sum + attempt.percentage, 0) / finished.length) * 10
        ) / 10
      : 0;
  const passed = finished.filter((attempt) => attempt.passed).length;

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <Link className="text-sm text-slate-500 hover:underline" to={`/admin/tests/${testId}`}>
        Back to test
      </Link>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{data.test.title}</h1>
          <p className="text-slate-500">Results and grading</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {!data.test.resultsReleased ? (
            <Button variant="secondary" disabled={releasing} onClick={handleRelease}>
              {releasing ? 'Releasing...' : 'Release results'}
            </Button>
          ) : (
            <Badge tone="green">Results released</Badge>
          )}
          <Button variant="secondary" onClick={exportCsv} disabled={attempts.length === 0}>
            Export CSV
          </Button>
        </div>
      </div>

      {error && <div className="mt-4"><ErrorMessage message={error} /></div>}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-slate-500">Attempts</p>
          <p className="mt-1 text-3xl font-semibold">{data.attempts.length}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Average score</p>
          <p className="mt-1 text-3xl font-semibold">{average}%</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Passed</p>
          <p className="mt-1 text-3xl font-semibold">
            {passed}
            <span className="text-base font-normal text-slate-400"> / {finished.length}</span>
          </p>
        </Card>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <input
          className="w-full max-w-xs rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
          placeholder="Search by name or email"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <select
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="all">All statuses</option>
          <option value="in_progress">In progress</option>
          <option value="submitted">Submitted</option>
          <option value="graded">Graded</option>
        </select>
      </div>

      <div className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {attempts.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No attempts found"
              description={
                data.attempts.length === 0
                  ? 'No one has taken this test yet.'
                  : 'Try a different search or status filter.'
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3">Taker</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Objective</th>
                  <th className="px-5 py-3">Theory</th>
                  <th className="px-5 py-3">Total</th>
                  <th className="px-5 py-3">%</th>
                  <th className="px-5 py-3">Result</th>
                  <th className="px-5 py-3">Submitted</th>
                  <th className="px-5 py-3">Tabs</th>
                  <th className="px-5 py-3">Proctoring</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attempts.map((attempt) => (
                  <tr key={attempt.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">{attempt.fullName}</p>
                      <p className="text-xs text-slate-500">
                        {attempt.email}
                        {attempt.candidateId ? ` . ${attempt.candidateId}` : ''}
                      </p>
                    </td>
                    <td className="px-5 py-3">
                      <Badge tone={statusTones[attempt.status]}>
                        {attempt.status.replace('_', ' ')}
                      </Badge>
                      {attempt.theoryCount > 0 && attempt.status !== 'in_progress' && (
                        <p className="mt-1 text-xs text-slate-500">
                          Theory {attempt.theoryGraded}/{attempt.theoryCount}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3">{attempt.objectiveScore}</td>
                    <td className="px-5 py-3">{attempt.theoryScore}</td>
                    <td className="px-5 py-3">
                      {attempt.totalScore} / {attempt.totalMarks}
                    </td>
                    <td className="px-5 py-3">{attempt.percentage}%</td>
                    <td className="px-5 py-3">
                      {attempt.status === 'in_progress' ? (
                        <span className="text-slate-400">-</span>
                      ) : attempt.passed ? (
                        <Badge tone="green">Pass</Badge>
                      ) : (
                        <Badge tone="red">Fail</Badge>
                      )}
                    </td>
                    <td className="px-5 py-3 text-slate-500">
                      {attempt.submittedAt ? new Date(attempt.submittedAt).toLocaleString() : '-'}
                    </td>
                    <td className="px-5 py-3">{attempt.tabSwitchCount}</td>
                    <td className="px-5 py-3">
                      {attempt.status === 'in_progress' ? (
                        <span className="text-slate-400">-</span>
                      ) : (
                        <div className="flex flex-col items-start gap-1">
                          <Badge
                            tone={
                              attempt.proctorStatus === 'flagged'
                                ? 'red'
                                : attempt.proctorStatus === 'cleared' || attempt.proctorStatus === 'clean'
                                  ? 'green'
                                  : attempt.proctorStatus === 'warnings'
                                    ? 'orange'
                                    : 'slate'
                            }
                          >
                            {attempt.proctorStatus}
                          </Badge>
                          <Link
                            className="text-xs text-primary hover:underline"
                            to={`/admin/attempts/${attempt.id}/proctoring`}
                          >
                            Review ({attempt.violationCount})
                          </Link>
                        </div>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      {attempt.status !== 'in_progress' && (
                        <Link
                          className="font-medium text-primary hover:underline"
                          to={`/admin/attempts/${attempt.id}`}
                        >
                          Grade
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
