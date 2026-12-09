// test settings form
import { useState, type FormEvent } from 'react';
import type { Test } from '../../types';
import { updateTest } from '../../api/tests.api';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';

type Props = {
  test: Test;
  onSaved: (test: Test) => void;
};

// turns an ISO date into a datetime-local value
function toLocalInput(value: string | null) {
  if (!value) return '';
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return local.toISOString().slice(0, 16);
}

export function TestSettingsForm({ test, onSaved }: Props) {
  const locked = test.status !== 'draft';
  const [title, setTitle] = useState(test.title);
  const [description, setDescription] = useState(test.description ?? '');
  const [instructions, setInstructions] = useState(test.instructions ?? '');
  const [duration, setDuration] = useState(String(test.durationMinutes));
  const [passMark, setPassMark] = useState(String(test.passMarkPercent));
  const [maxAttempts, setMaxAttempts] = useState(String(test.maxAttempts));
  const [shuffleQuestions, setShuffleQuestions] = useState(test.shuffleQuestions);
  const [shuffleOptions, setShuffleOptions] = useState(test.shuffleOptions);
  const [showResult, setShowResult] = useState(test.showResultImmediately);
  const [availableFrom, setAvailableFrom] = useState(toLocalInput(test.availableFrom));
  const [availableUntil, setAvailableUntil] = useState(toLocalInput(test.availableUntil));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSaving(true);

    try {
      const saved = await updateTest(test.id, {
        title,
        description,
        instructions,
        durationMinutes: Number(duration),
        passMarkPercent: Number(passMark),
        maxAttempts: Number(maxAttempts),
        shuffleQuestions,
        shuffleOptions,
        showResultImmediately: showResult,
        availableFrom: availableFrom ? new Date(availableFrom).toISOString() : null,
        availableUntil: availableUntil ? new Date(availableUntil).toISOString() : null,
      });
      onSaved(saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="space-y-4" onSubmit={handleSubmit}>
      {error && <ErrorMessage message={error} />}

      <Input label="Title" value={title} onChange={setTitle} required />
      <Input label="Description" value={description} onChange={setDescription} />
      <Input label="Instructions shown before starting" value={instructions} onChange={setInstructions} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Input
          label="Duration (minutes)"
          type="number"
          value={duration}
          onChange={setDuration}
          disabled={locked}
          required
        />
        <Input
          label="Pass mark (%)"
          type="number"
          value={passMark}
          onChange={setPassMark}
          disabled={locked}
        />
        <Input
          label="Max attempts"
          type="number"
          value={maxAttempts}
          onChange={setMaxAttempts}
          disabled={locked}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Available from (optional)"
          type="datetime-local"
          value={availableFrom}
          onChange={setAvailableFrom}
        />
        <Input
          label="Available until (optional)"
          type="datetime-local"
          value={availableUntil}
          onChange={setAvailableUntil}
        />
      </div>

      <div className="flex flex-wrap gap-4 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={shuffleQuestions}
            disabled={locked}
            onChange={(event) => setShuffleQuestions(event.target.checked)}
          />
          Shuffle questions
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={shuffleOptions}
            disabled={locked}
            onChange={(event) => setShuffleOptions(event.target.checked)}
          />
          Shuffle options
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={showResult}
            onChange={(event) => setShowResult(event.target.checked)}
          />
          Show result immediately
        </label>
      </div>

      {locked && (
        <p className="text-sm text-slate-500">
          Questions and duration are locked because this test is {test.status}.
        </p>
      )}

      <div className="max-w-xs">
        <Button type="submit" disabled={saving}>
          {saving ? 'Saving...' : 'Save settings'}
        </Button>
      </div>
    </form>
  );
}
