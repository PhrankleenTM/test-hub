// admin proctoring review
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getProctoring, setProctorStatus } from '../../api/proctoring.api';
import type { ProctoringReview } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';

const statusTones = {
  none: 'slate',
  clean: 'green',
  warnings: 'orange',
  flagged: 'red',
  cleared: 'green',
} as const;

export function ProctoringReviewPage() {
  const { attemptId = '' } = useParams();
  const [data, setData] = useState<ProctoringReview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setData(await getProctoring(attemptId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load proctoring data');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId]);

  async function handleStatus(status: 'cleared' | 'flagged') {
    setSaving(true);
    setError('');
    try {
      await setProctorStatus(attemptId, status, note || undefined);
      setNote('');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the status');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <Spinner label="Loading proctoring..." />;

  if (!data) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <ErrorMessage message={error || 'Attempt not found'} />
        <Link className="mt-6 inline-block text-primary" to="/admin">
          Back to dashboard
        </Link>
      </div>
    );
  }

  const { attempt } = data;

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <Link className="text-sm text-slate-500 hover:underline" to="/admin">
        Back to dashboard
      </Link>

      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{attempt.fullName}</h1>
          <p className="text-slate-500">
            {attempt.testTitle} . {attempt.email}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {attempt.autoSubmitted && <Badge tone="red">auto submitted</Badge>}
          <Badge tone={statusTones[attempt.proctorStatus as keyof typeof statusTones] ?? 'slate'}>
            {attempt.proctorStatus}
          </Badge>
        </div>
      </div>

      {error && <div className="mt-4"><ErrorMessage message={error} /></div>}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card className="p-5">
          <p className="text-sm text-slate-500">Violations</p>
          <p className="mt-1 text-3xl font-semibold">{attempt.violationCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Tab switches</p>
          <p className="mt-1 text-3xl font-semibold">{attempt.tabSwitchCount}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Snapshots</p>
          <p className="mt-1 text-3xl font-semibold">{data.snapshots.length}</p>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Card>
            <h2 className="font-semibold">Baseline photo</h2>
            {attempt.baselineUrl ? (
              <img
                src={attempt.baselineUrl}
                alt="Baseline"
                className="mt-3 h-48 w-full rounded-xl object-cover"
              />
            ) : (
              <p className="mt-2 text-sm text-slate-500">No baseline photo.</p>
            )}
          </Card>

          <Card>
            <h2 className="font-semibold">Counts by type</h2>
            {Object.keys(data.counts).length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No events.</p>
            ) : (
              <ul className="mt-3 flex flex-wrap gap-2 text-sm">
                {Object.entries(data.counts).map(([type, count]) => (
                  <li key={type} className="rounded-full bg-slate-100 px-3 py-1 text-slate-700">
                    {type.replace(/_/g, ' ')}: {count}
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <h2 className="font-semibold">Timeline</h2>
            {data.events.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No events.</p>
            ) : (
              <ol className="mt-3 space-y-2 text-sm">
                {data.events.map((event, index) => (
                  <li key={index} className="flex justify-between gap-3 border-b border-slate-100 pb-2">
                    <span className="text-slate-700">
                      {event.type.replace(/_/g, ' ')}
                      {event.details ? ` (${event.details})` : ''}
                    </span>
                    <span className="shrink-0 text-slate-400">
                      {new Date(event.createdAt).toLocaleTimeString()}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="font-semibold">Decision</h2>
            <p className="mt-1 text-sm text-slate-500">
              Proctoring flags suspicious behaviour for review. It does not prove cheating.
            </p>
            <label className="mt-3 block">
              <span className="mb-1 block text-sm font-medium text-slate-700">Note</span>
              <textarea
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                rows={3}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>
            <div className="mt-3 flex gap-2">
              <Button variant="success" disabled={saving} onClick={() => handleStatus('cleared')}>
                Mark cleared
              </Button>
              <Button variant="danger" disabled={saving} onClick={() => handleStatus('flagged')}>
                Mark flagged
              </Button>
            </div>
            {attempt.proctorNote && (
              <p className="mt-3 text-sm text-slate-600">Saved note: {attempt.proctorNote}</p>
            )}
          </Card>

          <Card>
            <h2 className="font-semibold">Snapshots</h2>
            {data.snapshots.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No snapshots.</p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {data.snapshots.map((snapshot) => (
                  <a
                    key={snapshot.id}
                    href={snapshot.url ?? '#'}
                    target="_blank"
                    rel="noreferrer"
                    className={`block overflow-hidden rounded-lg border ${
                      snapshot.flagged ? 'border-red-400' : 'border-slate-200'
                    }`}
                  >
                    {snapshot.url && (
                      <img src={snapshot.url} alt="" className="h-20 w-full object-cover" />
                    )}
                    <span className="block px-2 py-1 text-xs text-slate-500">
                      {snapshot.flagged ? snapshot.reason || 'flagged' : 'routine'}
                    </span>
                  </a>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
