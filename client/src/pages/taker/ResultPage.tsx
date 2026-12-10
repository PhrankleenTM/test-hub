// result after submitting
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getResult } from '../../api/attempts.api';
import type { AttemptResult } from '../../types';
import { ErrorMessage } from '../../components/ui/ErrorMessage';

export function ResultPage() {
  const { attemptId = '' } = useParams();
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getResult(attemptId)
      .then(setResult)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load the result'))
      .finally(() => setLoading(false));
  }, [attemptId]);

  if (loading) {
    return <p className="p-8 text-center text-slate-600">Loading...</p>;
  }

  if (error || !result) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <ErrorMessage message={error || 'Result not found'} />
        <Link className="mt-6 inline-block text-primary" to="/taker">
          Back to my tests
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-xl px-6 py-12">
      <h1 className="text-2xl font-bold">{result.testTitle}</h1>

      {!result.released ? (
        <div className="mt-6 rounded-xl border border-slate-200 p-6">
          <h2 className="text-lg font-semibold">Your submission has been received</h2>
          <p className="mt-2 text-slate-600">
            Your results will be shown here once they are released by the test setter.
          </p>
        </div>
      ) : (
        <div className="mt-6 rounded-xl border border-slate-200 p-6">
          <p className="text-sm text-slate-500">Your score</p>
          <p className="mt-1 text-4xl font-bold">
            {result.percentage}%
          </p>
          <p className="mt-1 text-slate-600">
            {result.totalScore} of {result.totalMarks} marks
          </p>

          <span
            className={`mt-4 inline-block rounded-full px-3 py-1 text-sm font-medium ${
              result.passed ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}
          >
            {result.passed ? 'Passed' : 'Failed'}
          </span>
          <span className="ml-2 text-sm text-slate-500">
            Pass mark: {result.passMarkPercent}%
          </span>

          <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-slate-500">Objective</p>
              <p className="font-medium">{result.objectiveScore}</p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3">
              <p className="text-slate-500">Theory</p>
              <p className="font-medium">{result.theoryScore}</p>
            </div>
          </div>

          {result.theoryPending && (
            <p className="mt-4 text-sm text-orange-700">
              Theory answers are still waiting to be graded, so your total may change.
            </p>
          )}
        </div>
      )}

      <Link className="mt-6 inline-block text-primary" to="/taker">
        Back to my tests
      </Link>
    </div>
  );
}
