// analytics for the workspace or one test
import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getOverview, getTestAnalytics } from '../../api/analytics.api';
import { listTests } from '../../api/tests.api';
import type { AnalyticsOverview, Test, TestAnalytics } from '../../types';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';
import { formatTime } from '../../utils/formatTime';

export function AnalyticsPage() {
  const { testId } = useParams();
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [tests, setTests] = useState<Test[]>([]);
  const [selected, setSelected] = useState(testId ?? '');
  const [testAnalytics, setTestAnalytics] = useState<TestAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [testLoading, setTestLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([getOverview(), listTests()])
      .then(([overviewData, testList]) => {
        setOverview(overviewData);
        setTests(testList);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load analytics'))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!selected) {
      setTestAnalytics(null);
      return;
    }
    setTestLoading(true);
    getTestAnalytics(selected)
      .then(setTestAnalytics)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load test analytics'))
      .finally(() => setTestLoading(false));
  }, [selected]);

  if (loading) return <Spinner label="Loading analytics..." />;

  if (!overview) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <ErrorMessage message={error || 'Analytics not available'} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Analytics</h1>
      <p className="text-slate-500">How your workspace is doing.</p>

      {error && <div className="mt-4"><ErrorMessage message={error} /></div>}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm text-slate-500">Test takers</p>
          <p className="mt-1 text-3xl font-semibold">{overview.takers}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Attempts</p>
          <p className="mt-1 text-3xl font-semibold">{overview.attempts}</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Average score</p>
          <p className="mt-1 text-3xl font-semibold">{overview.averageScore}%</p>
        </Card>
        <Card className="p-5">
          <p className="text-sm text-slate-500">Pass rate</p>
          <p className="mt-1 text-3xl font-semibold">{overview.passRate}%</p>
        </Card>
      </div>

      <Card className="mt-6">
        <h2 className="font-semibold">Attempts per day (last 30 days)</h2>
        <div className="mt-4 h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={overview.attemptsPerDay}>
              <defs>
                <linearGradient id="attemptsFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="day"
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(value: string) => value.slice(5)}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fontSize: 11, fill: '#64748b' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
              />
              <Area
                type="monotone"
                dataKey="count"
                stroke="#1d4ed8"
                strokeWidth={2}
                fill="url(#attemptsFill)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Test analytics</h2>
        <select
          className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm"
          value={selected}
          onChange={(event) => setSelected(event.target.value)}
        >
          <option value="">Choose a test</option>
          {tests.map((test) => (
            <option key={test.id} value={test.id}>
              {test.title}
            </option>
          ))}
        </select>
      </div>

      {testLoading && <Spinner label="Loading test analytics..." />}

      {!testLoading && !selected && (
        <div className="mt-4">
          <EmptyState
            title="Pick a test"
            description="Choose a test above to see its score distribution and question stats."
          />
        </div>
      )}

      {!testLoading && testAnalytics && (
        <>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-5">
              <p className="text-sm text-slate-500">Average</p>
              <p className="mt-1 text-2xl font-semibold">{testAnalytics.summary.average}%</p>
            </Card>
            <Card className="p-5">
              <p className="text-sm text-slate-500">Highest / lowest</p>
              <p className="mt-1 text-2xl font-semibold">
                {testAnalytics.summary.highest}% / {testAnalytics.summary.lowest}%
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-sm text-slate-500">Median</p>
              <p className="mt-1 text-2xl font-semibold">{testAnalytics.summary.median}%</p>
            </Card>
            <Card className="p-5">
              <p className="text-sm text-slate-500">Pass rate</p>
              <p className="mt-1 text-2xl font-semibold">{testAnalytics.summary.passRate}%</p>
            </Card>
            <Card className="p-5">
              <p className="text-sm text-slate-500">Average time</p>
              <p className="mt-1 text-2xl font-semibold">
                {formatTime(testAnalytics.summary.averageTimeSeconds)}
              </p>
            </Card>
            <Card className="p-5">
              <p className="text-sm text-slate-500">Completion</p>
              <p className="mt-1 text-2xl font-semibold">{testAnalytics.summary.completionRate}%</p>
            </Card>
            <Card className="p-5">
              <p className="text-sm text-slate-500">Attempts</p>
              <p className="mt-1 text-2xl font-semibold">{testAnalytics.summary.attemptCount}</p>
            </Card>
          </div>

          <Card className="mt-6">
            <h3 className="font-semibold">Score distribution</h3>
            <div className="mt-4 h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={testAnalytics.distribution}>
                  <defs>
                    <linearGradient id="scoreFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#2563eb" />
                      <stop offset="100%" stopColor="#93c5fd" />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="band" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }} />
                  <Bar dataKey="count" fill="url(#scoreFill)" radius={[8, 8, 0, 0]} maxBarSize={42} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="mt-6">
            <h3 className="font-semibold">Question stats (hardest first)</h3>
            {testAnalytics.questions.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">No questions yet.</p>
            ) : (
              <ul className="mt-3 space-y-3">
                {testAnalytics.questions.map((question) => (
                  <li key={question.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <p className="line-clamp-2 font-medium text-slate-800">{question.questionText}</p>
                      <span className="text-sm text-slate-500">{question.percentCorrect}% correct</span>
                    </div>
                    <p className="mt-1 text-xs text-slate-500">
                      {question.type.replace('_', ' ')} . {question.marks} marks . answered{' '}
                      {question.answered} . correct {question.correct} . skipped {question.skipped}
                    </p>
                    {question.options.length > 0 && (
                      <div className="mt-2 flex flex-wrap gap-2 text-xs">
                        {question.options.map((option) => (
                          <span key={option.id} className="rounded-full bg-slate-100 px-2 py-1 text-slate-600">
                            {option.text}: {option.picked}
                          </span>
                        ))}
                      </div>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
