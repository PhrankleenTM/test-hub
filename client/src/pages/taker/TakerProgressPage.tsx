// my progress across tests
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { getProgress } from '../../api/analytics.api';
import type { ProgressItem } from '../../types';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';

export function TakerProgressPage() {
  const [items, setItems] = useState<ProgressItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getProgress()
      .then(setItems)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load progress'))
      .finally(() => setLoading(false));
  }, []);

  const chartData = items.map((item, index) => ({
    name: `#${index + 1}`,
    percentage: item.percentage,
    test: item.testTitle,
  }));

  return (
    <div className="mx-auto max-w-3xl px-6 py-10">
      <Link className="text-sm text-slate-500 hover:underline" to="/taker">
        Back to my tests
      </Link>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">My progress</h1>
      <p className="text-slate-500">Your percentage across finished tests.</p>

      {loading && <Spinner label="Loading progress..." />}
      {error && <div className="mt-6"><ErrorMessage message={error} /></div>}

      {!loading && !error && items.length === 0 && (
        <div className="mt-6">
          <EmptyState title="No results yet" description="Finish a test to see your progress." />
        </div>
      )}

      {items.length > 0 && (
        <>
          <Card className="mt-6">
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="progressFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#1d4ed8" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#1d4ed8" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <Tooltip
                    formatter={(value) => [`${value}%`, 'Score']}
                    contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0', fontSize: 12 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="percentage"
                    stroke="#1d4ed8"
                    strokeWidth={2}
                    fill="url(#progressFill)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="mt-6">
            <h2 className="font-semibold">History</h2>
            <ul className="mt-3 divide-y divide-slate-100">
              {[...items].reverse().map((item) => (
                <li key={item.attemptId} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="font-medium text-slate-800">{item.testTitle}</p>
                    <p className="text-xs text-slate-500">
                      {new Date(item.startedAt).toLocaleDateString()} . {item.status}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-slate-700">
                    {item.percentage}% ({item.totalScore}/{item.totalMarks})
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
