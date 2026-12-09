// add or edit a question
import { useState, type FormEvent } from 'react';
import type { OptionInput, Question, QuestionInput, QuestionType } from '../../types';
import { addQuestion, updateQuestion } from '../../api/questions.api';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';

type Props = {
  testId: string;
  initial?: Question;
  onSaved: (question: Question) => void;
};

const typeLabels: { value: QuestionType; label: string }[] = [
  { value: 'single_choice', label: 'Single choice' },
  { value: 'multiple_choice', label: 'Multiple choice' },
  { value: 'true_false', label: 'True / False' },
  { value: 'theory', label: 'Theory' },
];

const emptyOption: OptionInput = { optionText: '', isCorrect: false };

export function QuestionForm({ testId, initial, onSaved }: Props) {
  const [type, setType] = useState<QuestionType>(initial?.type ?? 'single_choice');
  const [questionText, setQuestionText] = useState(initial?.questionText ?? '');
  const [marks, setMarks] = useState(String(initial?.marks ?? 1));
  const [modelAnswer, setModelAnswer] = useState(initial?.modelAnswer ?? '');
  const [explanation, setExplanation] = useState(initial?.explanation ?? '');
  const [options, setOptions] = useState<OptionInput[]>(
    initial && initial.options.length > 0
      ? initial.options.map((option) => ({ optionText: option.optionText, isCorrect: option.isCorrect }))
      : [emptyOption, emptyOption]
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  function handleTypeChange(nextType: QuestionType) {
    setType(nextType);

    if (nextType === 'theory') return;

    if (nextType === 'true_false') {
      setOptions([
        { optionText: 'True', isCorrect: false },
        { optionText: 'False', isCorrect: false },
      ]);
      return;
    }

    setOptions((current) => {
      const cleaned = current.filter((option) => option.optionText !== 'True' && option.optionText !== 'False');
      const base = cleaned.length >= 2 ? cleaned : [...cleaned, emptyOption, emptyOption];
      return base.slice(0, Math.max(2, base.length));
    });
  }

  function updateOptionText(index: number, text: string) {
    setOptions((current) =>
      current.map((option, i) => (i === index ? { ...option, optionText: text } : option))
    );
  }

  function toggleCorrect(index: number) {
    setOptions((current) => {
      const singleAnswer = type !== 'multiple_choice';
      return current.map((option, i) => {
        if (i === index) {
          return { ...option, isCorrect: singleAnswer ? true : !option.isCorrect };
        }
        return singleAnswer ? { ...option, isCorrect: false } : option;
      });
    });
  }

  function addOption() {
    setOptions((current) => [...current, emptyOption]);
  }

  function removeOption(index: number) {
    setOptions((current) => current.filter((_, i) => i !== index));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSaving(true);

    const input: QuestionInput = {
      type,
      questionText,
      marks: Number(marks) || 1,
      modelAnswer: type === 'theory' ? modelAnswer || null : null,
      explanation: type === 'theory' ? null : explanation || null,
      options: type === 'theory' ? [] : options,
    };

    try {
      const saved = initial
        ? await updateQuestion(initial.id, input)
        : await addQuestion(testId, input);
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  const objective = type !== 'theory';

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {error && <ErrorMessage message={error} />}

      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">Question type</span>
        <select
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          value={type}
          onChange={(event) => handleTypeChange(event.target.value as QuestionType)}
        >
          {typeLabels.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">Question text</span>
        <textarea
          className="w-full rounded-lg border border-slate-300 px-3 py-2"
          rows={3}
          value={questionText}
          onChange={(event) => setQuestionText(event.target.value)}
          required
        />
      </label>

      <div className="max-w-xs">
        <Input label="Marks" type="number" value={marks} onChange={setMarks} />
      </div>

      {objective && (
        <section>
          <p className="mb-2 text-sm font-medium text-slate-700">
            Options and correct answer{type === 'multiple_choice' ? 's' : ''}
          </p>
          <div className="space-y-2">
            {options.map((option, index) => (
              <div key={index} className="flex items-center gap-2">
                <input
                  type={type === 'multiple_choice' ? 'checkbox' : 'radio'}
                  name="correct-option"
                  checked={option.isCorrect}
                  onChange={() => toggleCorrect(index)}
                  aria-label={`Mark option ${index + 1} correct`}
                />
                <input
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-2"
                  value={option.optionText}
                  placeholder={`Option ${index + 1}`}
                  disabled={type === 'true_false'}
                  onChange={(event) => updateOptionText(index, event.target.value)}
                />
                {type !== 'true_false' && options.length > 2 && (
                  <button
                    type="button"
                    className="text-sm text-red-600"
                    onClick={() => removeOption(index)}
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>

          {type !== 'true_false' && (
            <button
              type="button"
              className="mt-3 text-sm text-primary"
              onClick={addOption}
            >
              Add option
            </button>
          )}
        </section>
      )}

      {type === 'theory' && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Model answer / marking guide (admin only)
          </span>
          <textarea
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            rows={3}
            value={modelAnswer}
            onChange={(event) => setModelAnswer(event.target.value)}
          />
        </label>
      )}

      {objective && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Explanation (shown after results are released)
          </span>
          <textarea
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
            rows={2}
            value={explanation}
            onChange={(event) => setExplanation(event.target.value)}
          />
        </label>
      )}

      <div className="max-w-xs">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : initial ? 'Save question' : 'Add question'}
        </Button>
      </div>
    </form>
  );
}
