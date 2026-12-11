// pick questions from the bank
import { useEffect, useState } from 'react';
import { addFromBank, listBankQuestions } from '../../api/bank.api';
import type { BankQuestion } from '../../types';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';

type Props = {
  testId: string;
  onAdded: () => void;
};

export function AddFromBank({ testId, onAdded }: Props) {
  const [open, setOpen] = useState(false);
  const [questions, setQuestions] = useState<BankQuestion[]>([]);
  const [selected, setSelected] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    listBankQuestions()
      .then(setQuestions)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load the bank'));
  }, [open]);

  function toggle(questionId: string) {
    setSelected((current) =>
      current.includes(questionId)
        ? current.filter((id) => id !== questionId)
        : [...current, questionId]
    );
  }

  async function handleAdd() {
    setBusy(true);
    setError('');
    try {
      await addFromBank(testId, selected);
      setSelected([]);
      setOpen(false);
      onAdded();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not add the questions');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-4">
      <Button variant="secondary" onClick={() => setOpen((value) => !value)}>
        {open ? 'Close bank' : 'Add from bank'}
      </Button>

      {open && (
        <div className="mt-3 rounded-xl border border-slate-200 p-4">
          {error && <ErrorMessage message={error} />}
          {questions.length === 0 ? (
            <p className="text-sm text-slate-500">The bank is empty.</p>
          ) : (
            <ul className="max-h-64 space-y-2 overflow-y-auto">
              {questions.map((question) => (
                <li key={question.id}>
                  <label className="flex items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={selected.includes(question.id)}
                      onChange={() => toggle(question.id)}
                    />
                    <span>
                      <span className="text-xs uppercase text-slate-500">
                        {question.type.replace('_', ' ')} . {question.marks} mark
                        {question.marks === 1 ? '' : 's'}
                      </span>
                      <br />
                      {question.questionText}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
          <Button className="mt-3" onClick={handleAdd} disabled={busy || selected.length === 0}>
            Add selected ({selected.length})
          </Button>
        </div>
      )}
    </div>
  );
}
