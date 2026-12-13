// preview a test like a taker
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getTest } from '../../api/tests.api';
import type { TestDetail } from '../../types';
import { QuestionCard } from '../../components/test/QuestionCard';
import { QuestionNavigator } from '../../components/test/QuestionNavigator';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';

export function PreviewTestPage() {
  const { testId = '' } = useParams();
  const [test, setTest] = useState<TestDetail | null>(null);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<
    Record<string, { selectedOptionIds: string[]; textAnswer: string }>
  >({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    getTest(testId)
      .then(setTest)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load the test'))
      .finally(() => setLoading(false));
  }, [testId]);

  if (loading) return <Spinner label="Loading preview..." />;

  if (!test) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <ErrorMessage message={error || 'Test not found'} />
        <Link className="mt-6 inline-block text-primary" to="/admin">
          Back to dashboard
        </Link>
      </div>
    );
  }

  if (test.questions.length === 0) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <p className="text-slate-600">Add questions to preview this test.</p>
        <Link className="mt-4 inline-block text-primary" to={`/admin/tests/${testId}`}>
          Back to test
        </Link>
      </div>
    );
  }

  const question = test.questions[index];
  const answer = answers[question.id] ?? { selectedOptionIds: [], textAnswer: '' };
  const answeredIds = new Set(
    test.questions
      .filter((item) => {
        const saved = answers[item.id];
        return saved && (saved.selectedOptionIds.length > 0 || saved.textAnswer.trim());
      })
      .map((item) => item.id)
  );

  return (
    <div className="mx-auto max-w-5xl px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link className="text-sm text-slate-500 hover:underline" to={`/admin/tests/${testId}`}>
            Back to test
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Preview: {test.title}</h1>
        </div>
        <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-700">
          Preview, nothing is saved
        </span>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_260px]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <QuestionCard
            question={question}
            index={index}
            total={test.questions.length}
            selectedIds={answer.selectedOptionIds}
            textAnswer={answer.textAnswer}
            onOptionsChange={(ids) =>
              setAnswers((current) => ({
                ...current,
                [question.id]: {
                  selectedOptionIds: ids,
                  textAnswer: current[question.id]?.textAnswer ?? '',
                },
              }))
            }
            onTextChange={(text) =>
              setAnswers((current) => ({
                ...current,
                [question.id]: {
                  selectedOptionIds: current[question.id]?.selectedOptionIds ?? [],
                  textAnswer: text,
                },
              }))
            }
          />

          <div className="mt-8 flex items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <button
              className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              onClick={() => setIndex((value) => value - 1)}
              disabled={index === 0}
            >
              Previous
            </button>
            <button
              className="inline-flex min-h-11 items-center rounded-xl bg-primary px-5 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-40"
              onClick={() => setIndex((value) => value + 1)}
              disabled={index === test.questions.length - 1}
            >
              Next
            </button>
          </div>
        </section>

        <aside className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <QuestionNavigator
            questions={test.questions}
            currentIndex={index}
            answeredIds={answeredIds}
            flaggedIds={new Set()}
            onJump={setIndex}
          />
        </aside>
      </div>
    </div>
  );
}
