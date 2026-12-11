// reusable question bank
import { useEffect, useMemo, useState } from 'react';
import { AdminHeader } from '../../components/layout/AdminHeader';
import { QuestionForm } from '../../components/admin/QuestionForm';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/EmptyState';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { Spinner } from '../../components/ui/Spinner';
import {
  createBankQuestion,
  deleteBankQuestion,
  listBankQuestions,
  updateBankQuestion,
} from '../../api/bank.api';
import type { BankQuestion, Question, QuestionInput } from '../../types';

// makes a bank question look like a test question for the shared form
function toQuestionLike(bank: BankQuestion): Question {
  return {
    id: bank.id,
    testId: '',
    type: bank.type,
    questionText: bank.questionText,
    marks: bank.marks,
    position: 0,
    modelAnswer: bank.modelAnswer,
    explanation: bank.explanation,
    imageUrl: bank.imageUrl,
    acceptedAnswers: bank.acceptedAnswers,
    options: bank.options,
  };
}

export function QuestionBankPage() {
  const [questions, setQuestions] = useState<BankQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [subject, setSubject] = useState('');
  const [tag, setTag] = useState('');
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<BankQuestion | null>(null);
  const [formSubject, setFormSubject] = useState('');
  const [formTags, setFormTags] = useState('');
  const [busyId, setBusyId] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      setQuestions(await listBankQuestions());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load the bank');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(
    () =>
      questions.filter((question) => {
        const matchesSearch = question.questionText
          .toLowerCase()
          .includes(search.toLowerCase());
        const matchesSubject = !subject || question.subject === subject;
        const matchesTag = !tag || question.tags.includes(tag);
        return matchesSearch && matchesSubject && matchesTag;
      }),
    [questions, search, subject, tag]
  );

  function startCreate() {
    setEditing(null);
    setCreating(true);
    setFormSubject('');
    setFormTags('');
    setNotice('');
  }

  function startEdit(question: BankQuestion) {
    setCreating(false);
    setEditing(question);
    setFormSubject(question.subject ?? '');
    setFormTags(question.tags.join(', '));
    setNotice('');
  }

  function closeForm() {
    setCreating(false);
    setEditing(null);
  }

  // saves through the shared question form
  async function saveQuestion(input: QuestionInput): Promise<Question> {
    const payload = {
      ...input,
      subject: formSubject.trim() || null,
      tags: formTags
        .split(',')
        .map((value) => value.trim())
        .filter(Boolean),
    };
    const saved = editing
      ? await updateBankQuestion(editing.id, payload)
      : await createBankQuestion(payload);
    return toQuestionLike(saved);
  }

  async function handleDelete(questionId: string) {
    if (!window.confirm('Delete this bank question?')) return;
    setBusyId(questionId);
    setError('');
    try {
      await deleteBankQuestion(questionId);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setBusyId('');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader />

      <main className="mx-auto max-w-5xl px-6 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">Question bank</h1>
            <p className="text-slate-500">Reusable questions for every test in your workspace.</p>
          </div>
          <Button onClick={startCreate}>Add question</Button>
        </div>

        {notice && <p className="mt-4 text-sm text-green-700">{notice}</p>}

        {!creating && !editing && (
          <div className="mt-6 flex flex-wrap gap-3">
            <input
              className="w-full max-w-xs rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              placeholder="Search questions"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
            <input
              className="w-full max-w-[180px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
              placeholder="Subject"
              value={subject}
              onChange={(event) => setSubject(event.target.value)}
            />
            <input
              className="w-full max-w-[180px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm"
              placeholder="Tag"
              value={tag}
              onChange={(event) => setTag(event.target.value)}
            />
          </div>
        )}

        {(creating || editing) && (
          <Card className="mt-6">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-lg font-semibold">
                {editing ? 'Edit bank question' : 'New bank question'}
              </h2>
              <button className="text-sm text-slate-500 hover:underline" onClick={closeForm}>
                Cancel
              </button>
            </div>

            <div className="mb-5 grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">Subject</span>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  value={formSubject}
                  onChange={(event) => setFormSubject(event.target.value)}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">
                  Tags (comma separated)
                </span>
                <input
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                  value={formTags}
                  onChange={(event) => setFormTags(event.target.value)}
                />
              </label>
            </div>

            <QuestionForm
              key={editing?.id ?? 'new'}
              initial={editing ? toQuestionLike(editing) : undefined}
              saveOverride={saveQuestion}
              onSaved={() => {
                closeForm();
                setNotice('Question saved');
                load();
              }}
            />
          </Card>
        )}

        {error && <div className="mt-6"><ErrorMessage message={error} /></div>}

        {loading ? (
          <Spinner label="Loading bank..." />
        ) : filtered.length === 0 ? (
          <div className="mt-6">
            <EmptyState
              title={questions.length === 0 ? 'The bank is empty' : 'No matching questions'}
              description={
                questions.length === 0
                  ? 'Save questions here to reuse them across tests.'
                  : 'Try a different search or filter.'
              }
            />
          </div>
        ) : (
          <ul className="mt-6 space-y-3">
            {filtered.map((question) => (
              <li key={question.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <Badge tone="blue">{question.type.replace('_', ' ')}</Badge>
                      <span>
                        {question.marks} mark{question.marks === 1 ? '' : 's'}
                      </span>
                      {question.subject && <span>. {question.subject}</span>}
                      {question.tags.map((item) => (
                        <span key={item} className="rounded-full bg-slate-100 px-2 py-0.5">
                          {item}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2 line-clamp-3 text-slate-800">{question.questionText}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {question.options.length} option{question.options.length === 1 ? '' : 's'}
                    </p>
                  </div>

                  <div className="flex shrink-0 gap-2">
                    <Button variant="secondary" onClick={() => startEdit(question)}>
                      Edit
                    </Button>
                    <Button
                      variant="danger"
                      disabled={busyId === question.id}
                      onClick={() => handleDelete(question.id)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
