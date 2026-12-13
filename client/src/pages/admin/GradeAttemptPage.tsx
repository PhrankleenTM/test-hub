// grade theory answers for one attempt
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getAttemptForGrading, gradeAttempt } from '../../api/results.api';
import { suggestMarks } from '../../api/ai.api';
import type { GradingAttempt, GradingQuestion } from '../../types';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';

const typeLabels = {
  single_choice: 'Single choice',
  multiple_choice: 'Multiple choice',
  true_false: 'True / False',
  short_answer: 'Short answer',
  theory: 'Theory',
} as const;

export function GradeAttemptPage() {
  const { attemptId = '' } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<GradingAttempt | null>(null);
  const [marks, setMarks] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [suggestingId, setSuggestingId] = useState('');

  useEffect(() => {
    getAttemptForGrading(attemptId)
      .then((result) => {
        setData(result);
        const nextMarks: Record<string, string> = {};
        const nextFeedback: Record<string, string> = {};
        for (const question of result.questions) {
          nextMarks[question.id] =
            question.awardedMarks === null ? '' : String(question.awardedMarks);
          nextFeedback[question.id] = question.feedback ?? '';
        }
        setMarks(nextMarks);
        setFeedback(nextFeedback);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load the attempt'))
      .finally(() => setLoading(false));
  }, [attemptId]);

  async function handleSave() {
    if (!data) return;
    setError('');

    const theoryQuestions = data.questions.filter((question) => question.type === 'theory');
    const grades = [];
    for (const question of theoryQuestions) {
      const value = marks[question.id];
      if (value === undefined || value === '') continue;
      const number = Number(value);
      if (Number.isNaN(number) || number < 0 || number > question.marks) {
        setError(`Marks for one theory question must be between 0 and ${question.marks}`);
        return;
      }
      grades.push({
        questionId: question.id,
        awardedMarks: number,
        feedback: feedback[question.id] || null,
      });
    }

    if (grades.length === 0) {
      setError('Enter marks for at least one theory question');
      return;
    }

    setSaving(true);
    try {
      const result = await gradeAttempt(attemptId, grades);
      if (result.pendingTheory === 0) {
        navigate(`/admin/tests/${data.attempt.testId}/results`);
      } else {
        setData({
          ...data,
          attempt: { ...data.attempt, status: result.status, theoryScore: result.theoryScore, totalScore: result.totalScore },
        });
        setError(`${result.pendingTheory} theory question(s) still need marks`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the marks');
    } finally {
      setSaving(false);
    }
  }

  async function handleSuggest(question: GradingQuestion) {
    if (!question.answerId) return;
    setSuggestingId(question.id);
    setError('');
    try {
      const result = await suggestMarks(question.answerId);
      setMarks((current) => ({ ...current, [question.id]: String(result.suggestedMarks) }));
      setFeedback((current) => ({ ...current, [question.id]: result.feedback }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI suggestion failed');
    } finally {
      setSuggestingId('');
    }
  }

  if (loading) {
    return <Spinner label="Loading attempt..." />;
  }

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

  const { attempt, questions } = data;
  const theoryQuestions = questions.filter((question) => question.type === 'theory');

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <Link className="text-sm text-slate-500 hover:underline" to={`/admin/tests/${attempt.testId}/results`}>
        Back to results
      </Link>

      <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">{attempt.fullName}</h1>
          <p className="text-slate-500">
            {attempt.testTitle}
            {attempt.candidateId ? ` . ${attempt.candidateId}` : ''}
          </p>
        </div>
        <Badge tone={attempt.status === 'graded' ? 'green' : 'blue'}>{attempt.status}</Badge>
      </div>

      <Card className="mt-6 p-5">
        <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <div>
            <p className="text-slate-500">Objective</p>
            <p className="text-lg font-semibold">{attempt.objectiveScore}</p>
          </div>
          <div>
            <p className="text-slate-500">Theory</p>
            <p className="text-lg font-semibold">{attempt.theoryScore}</p>
          </div>
          <div>
            <p className="text-slate-500">Total</p>
            <p className="text-lg font-semibold">
              {attempt.totalScore} / {attempt.totalMarks}
            </p>
          </div>
          <div>
            <p className="text-slate-500">Tab switches</p>
            <p className="text-lg font-semibold">{attempt.tabSwitchCount}</p>
          </div>
        </div>
      </Card>

      {error && <div className="mt-4"><ErrorMessage message={error} /></div>}

      <div className="mt-6 space-y-4">
        {questions.map((question, index) => (
          <Card key={question.id} className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                {index + 1}. {typeLabels[question.type]}
              </p>
              <p className="text-sm text-slate-500">
                {question.awardedMarks ?? 0} / {question.marks} marks
              </p>
            </div>
            <p className="mt-2 whitespace-pre-wrap font-medium text-slate-900">{question.questionText}</p>
            {question.imageUrl && (
              <img
                src={question.imageUrl}
                alt="Question illustration"
                className="mt-3 max-h-48 rounded-xl border border-slate-200 object-contain"
              />
            )}

            {question.type === 'theory' ? (
              <div className="mt-4 space-y-4">
                <div>
                  <p className="text-sm font-medium text-slate-600">Taker answer</p>
                  <p className="mt-1 whitespace-pre-wrap rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
                    {question.textAnswer || 'No answer'}
                  </p>
                </div>
                {question.modelAnswer && (
                  <div>
                    <p className="text-sm font-medium text-slate-600">Model answer / guide</p>
                    <p className="mt-1 whitespace-pre-wrap rounded-xl bg-blue-50 p-3 text-sm text-slate-700">
                      {question.modelAnswer}
                    </p>
                  </div>
                )}
                <div className="grid gap-3 sm:grid-cols-[120px_1fr]">
                  <label className="block">
                    <span className="mb-1 block text-sm font-medium text-slate-700">Marks</span>
                    <input
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                      type="number"
                      min={0}
                      max={question.marks}
                      step="0.5"
                      value={marks[question.id] ?? ''}
                      onChange={(event) =>
                        setMarks((current) => ({ ...current, [question.id]: event.target.value }))
                      }
                    />
                  </label>
                  <label className="block">
                    <span className="mb-1 block text-sm font-medium text-slate-700">Feedback</span>
                    <input
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
                      value={feedback[question.id] ?? ''}
                      onChange={(event) =>
                        setFeedback((current) => ({ ...current, [question.id]: event.target.value }))
                      }
                    />
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={!question.answerId || suggestingId === question.id}
                    onClick={() => handleSuggest(question)}
                  >
                    {suggestingId === question.id ? 'Asking AI...' : 'Suggest marks with AI'}
                  </Button>
                  <span className="text-xs text-slate-500">
                    AI only pre-fills. Review before saving.
                  </span>
                </div>
              </div>
            ) : (
              <ul className="mt-3 space-y-1.5 text-sm">
                {question.options.map((option) => {
                  const selected = question.selectedOptionIds.includes(option.id);
                  const tone = option.isCorrect
                    ? 'border-green-300 bg-green-50 text-green-800'
                    : selected
                      ? 'border-red-300 bg-red-50 text-red-800'
                      : 'border-slate-200 text-slate-600';
                  return (
                    <li key={option.id} className={`rounded-lg border px-3 py-2 ${tone}`}>
                      {option.optionText}
                      {option.imageUrl && (
                        <img
                          src={option.imageUrl}
                          alt=""
                          className="mt-1 max-h-24 rounded-lg border border-slate-200 object-contain"
                        />
                      )}
                      {option.isCorrect && <span className="ml-2 text-xs">(correct)</span>}
                      {selected && <span className="ml-2 text-xs">(chosen)</span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        ))}
      </div>

      {theoryQuestions.length > 0 && (
        <div className="mt-6 flex justify-end">
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save marks'}
          </Button>
        </div>
      )}
    </div>
  );
}
