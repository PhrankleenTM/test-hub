// admin question list
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Question, TestDetail } from '../../types';
import { deleteQuestion, moveQuestion } from '../../api/questions.api';
import { saveToBank } from '../../api/bank.api';
import { ErrorMessage } from '../ui/ErrorMessage';

type Props = {
  test: TestDetail;
  onChanged: () => void;
};

const typeLabels: Record<Question['type'], string> = {
  single_choice: 'Single choice',
  multiple_choice: 'Multiple choice',
  true_false: 'True / False',
  short_answer: 'Short answer',
  theory: 'Theory',
};

export function AdminQuestionList({ test, onChanged }: Props) {
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');

  const canEdit = test.status === 'draft';

  async function handleMove(questionId: string, direction: 'up' | 'down') {
    setError('');
    setBusyId(questionId);
    try {
      await moveQuestion(questionId, direction);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Move failed');
    } finally {
      setBusyId('');
    }
  }

  async function handleDelete(questionId: string) {
    if (!window.confirm('Delete this question?')) return;
    setError('');
    setBusyId(questionId);
    try {
      await deleteQuestion(questionId);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusyId('');
    }
  }

  async function handleSaveToBank(questionId: string) {
    setError('');
    setNotice('');
    setBusyId(questionId);
    try {
      await saveToBank(questionId);
      setNotice('Copied to the question bank');
      setTimeout(() => setNotice(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save to the bank');
    } finally {
      setBusyId('');
    }
  }

  return (
    <section>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">Questions ({test.questions.length})</h2>
        {canEdit && (
          <Link
            className="rounded-lg bg-primary px-4 py-2 text-sm text-white hover:bg-blue-800"
            to={`/admin/tests/${test.id}/questions/new`}
          >
            Add question
          </Link>
        )}
      </div>

      {error && <div className="mt-3"><ErrorMessage message={error} /></div>}
      {notice && <p className="mt-3 text-sm text-green-700">{notice}</p>}

      {test.questions.length === 0 ? (
        <p className="mt-4 text-slate-500">No questions yet. Add your first question.</p>
      ) : (
        <ol className="mt-4 space-y-3">
          {test.questions.map((question, index) => (
            <li
              key={question.id}
              className="rounded-xl border border-slate-200 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium uppercase text-slate-500">
                    {index + 1}. {typeLabels[question.type]} . {question.marks} mark
                    {question.marks === 1 ? '' : 's'}
                  </p>
                  <p className="mt-1 line-clamp-2 text-slate-800">{question.questionText}</p>
                </div>

                <div className="flex shrink-0 flex-wrap gap-2 text-sm">
                  <button
                    className="rounded border border-slate-300 px-2 py-1 disabled:opacity-40"
                    disabled={!canEdit || index === 0 || busyId === question.id}
                    onClick={() => handleMove(question.id, 'up')}
                  >
                    Up
                  </button>
                  <button
                    className="rounded border border-slate-300 px-2 py-1 disabled:opacity-40"
                    disabled={!canEdit || index === test.questions.length - 1 || busyId === question.id}
                    onClick={() => handleMove(question.id, 'down')}
                  >
                    Down
                  </button>
                  <button
                    className="rounded border border-slate-300 px-2 py-1 disabled:opacity-40"
                    disabled={busyId === question.id}
                    onClick={() => handleSaveToBank(question.id)}
                  >
                    To bank
                  </button>
                  {canEdit && (
                    <>
                      <Link
                        className="rounded border border-slate-300 px-2 py-1"
                        to={`/admin/questions/${question.id}/edit`}
                      >
                        Edit
                      </Link>
                      <button
                        className="rounded border border-red-300 px-2 py-1 text-red-600 disabled:opacity-40"
                        disabled={busyId === question.id}
                        onClick={() => handleDelete(question.id)}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
