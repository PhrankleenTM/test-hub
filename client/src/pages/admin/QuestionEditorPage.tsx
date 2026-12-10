// add or edit a question page
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getQuestion } from '../../api/questions.api';
import type { Question } from '../../types';
import { QuestionForm } from '../../components/admin/QuestionForm';
import { AdminHeader } from '../../components/layout/AdminHeader';
import { Card } from '../../components/ui/Card';
import { ErrorMessage } from '../../components/ui/ErrorMessage';

export function QuestionEditorPage() {
  const { testId = '', questionId } = useParams();
  const navigate = useNavigate();
  const [question, setQuestion] = useState<Question | null>(null);
  const [loading, setLoading] = useState(Boolean(questionId));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!questionId) return;

    setLoading(true);
    getQuestion(questionId)
      .then(setQuestion)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load the question'))
      .finally(() => setLoading(false));
  }, [questionId]);

  function handleSaved(saved: Question) {
    navigate(`/admin/tests/${saved.testId}`);
  }

  if (loading) {
    return <p className="p-8 text-center text-slate-600">Loading...</p>;
  }

  if (error) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <ErrorMessage message={error} />
        <Link className="mt-6 inline-block text-primary" to="/admin">
          Back to dashboard
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader />
      <main className="mx-auto max-w-2xl px-6 py-8">
        <Link
          className="text-sm text-slate-500 hover:underline"
          to={question ? `/admin/tests/${question.testId}` : `/admin/tests/${testId}`}
        >
          Back to test
        </Link>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">
          {question ? 'Edit question' : 'Add question'}
        </h1>

        <Card className="mt-6">
          <QuestionForm
            testId={question?.testId ?? testId}
            initial={question ?? undefined}
            onSaved={handleSaved}
          />
        </Card>
      </main>
    </div>
  );
}
