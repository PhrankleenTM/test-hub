// add or edit a question
import { useState, type FormEvent } from 'react';
import type { OptionInput, Question, QuestionInput, QuestionType } from '../../types';
import { addQuestion, updateQuestion } from '../../api/questions.api';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { ImageUpload } from '../ui/ImageUpload';

type Props = {
  testId?: string;
  initial?: Question;
  onSaved: (question: Question) => void;
  saveOverride?: (input: QuestionInput) => Promise<Question>;
};

const typeLabels: { value: QuestionType; label: string }[] = [
  { value: 'single_choice', label: 'Single choice' },
  { value: 'multiple_choice', label: 'Multiple choice' },
  { value: 'true_false', label: 'True / False' },
  { value: 'short_answer', label: 'Short answer' },
  { value: 'theory', label: 'Theory' },
];

function emptyOption(): OptionInput {
  return { optionText: '', isCorrect: false, imageUrl: null };
}

export function QuestionForm({ testId, initial, onSaved, saveOverride }: Props) {
  const [type, setType] = useState<QuestionType>(initial?.type ?? 'single_choice');
  const [questionText, setQuestionText] = useState(initial?.questionText ?? '');
  const [marks, setMarks] = useState(String(initial?.marks ?? 1));
  const [modelAnswer, setModelAnswer] = useState(initial?.modelAnswer ?? '');
  const [explanation, setExplanation] = useState(initial?.explanation ?? '');
  const [imageUrl, setImageUrl] = useState<string | null>(initial?.imageUrl ?? null);
  const [acceptedAnswers, setAcceptedAnswers] = useState(initial?.acceptedAnswers.join('; ') ?? '');
  const [options, setOptions] = useState<OptionInput[]>(
    initial && initial.options.length > 0
      ? initial.options.map((option) => ({
          optionText: option.optionText,
          isCorrect: option.isCorrect,
          imageUrl: option.imageUrl,
        }))
      : [emptyOption(), emptyOption()]
  );
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const objective = type === 'single_choice' || type === 'multiple_choice' || type === 'true_false';

  function handleTypeChange(nextType: QuestionType) {
    setType(nextType);

    if (nextType === 'theory' || nextType === 'short_answer') return;

    if (nextType === 'true_false') {
      setOptions([
        { optionText: 'True', isCorrect: false, imageUrl: null },
        { optionText: 'False', isCorrect: false, imageUrl: null },
      ]);
      return;
    }

    setOptions((current) => (current.length >= 2 ? current : [...current, emptyOption(), emptyOption()]));
  }

  function updateOption(index: number, patch: Partial<OptionInput>) {
    setOptions((current) =>
      current.map((option, i) => (i === index ? { ...option, ...patch } : option))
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
      imageUrl,
      acceptedAnswers:
        type === 'short_answer'
          ? acceptedAnswers
              .split(';')
              .map((value) => value.trim())
              .filter(Boolean)
          : [],
      options: objective ? options : [],
    };

    try {
      const saved = saveOverride
        ? await saveOverride(input)
        : initial
          ? await updateQuestion(initial.id, input)
          : await addQuestion(testId ?? '', input);
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {error && <ErrorMessage message={error} />}

      <label className="block">
        <span className="mb-1 block text-sm font-medium text-slate-700">Question type</span>
        <select
          className="w-full rounded-xl border border-slate-300 px-3 py-2"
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
          className="w-full rounded-xl border border-slate-300 px-3 py-2"
          rows={3}
          value={questionText}
          onChange={(event) => setQuestionText(event.target.value)}
          required
        />
      </label>

      <ImageUpload label="Question image (optional)" value={imageUrl} onChange={setImageUrl} />

      <div className="max-w-xs">
        <Input label="Marks" type="number" value={marks} onChange={setMarks} />
      </div>

      {objective && (
        <section>
          <p className="mb-2 text-sm font-medium text-slate-700">
            Options and correct answer{type === 'multiple_choice' ? 's' : ''}
          </p>
          <div className="space-y-3">
            {options.map((option, index) => (
              <div key={index} className="rounded-xl border border-slate-200 p-3">
                <div className="flex items-center gap-2">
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
                    onChange={(event) => updateOption(index, { optionText: event.target.value })}
                  />
                  {type !== 'true_false' && options.length > 2 && (
                    <button
                      type="button"
                      className="text-sm text-red-600"
                      onClick={() => setOptions((current) => current.filter((_, i) => i !== index))}
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="mt-2 pl-6">
                  <ImageUpload
                    label="Option image (optional)"
                    value={option.imageUrl ?? null}
                    onChange={(url) => updateOption(index, { imageUrl: url })}
                  />
                </div>
              </div>
            ))}
          </div>

          {type !== 'true_false' && (
            <button
              type="button"
              className="mt-3 text-sm text-primary hover:underline"
              onClick={() => setOptions((current) => [...current, emptyOption()])}
            >
              Add option
            </button>
          )}
        </section>
      )}

      {type === 'short_answer' && (
        <Input
          label="Accepted answers"
          value={acceptedAnswers}
          onChange={setAcceptedAnswers}
          hint="Separate each accepted answer with a ; (case and extra spaces are ignored)"
        />
      )}

      {type === 'theory' && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Model answer / marking guide (admin only)
          </span>
          <textarea
            className="w-full rounded-xl border border-slate-300 px-3 py-2"
            rows={3}
            value={modelAnswer}
            onChange={(event) => setModelAnswer(event.target.value)}
          />
        </label>
      )}

      {type !== 'theory' && (
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Explanation (shown after results are released)
          </span>
          <textarea
            className="w-full rounded-xl border border-slate-300 px-3 py-2"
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
