// test settings form
import { useState, type FormEvent } from 'react';
import type { Test, TestDetail } from '../../types';
import { updateTest } from '../../api/tests.api';
import { Input } from '../ui/Input';
import { Button } from '../ui/Button';
import { ErrorMessage } from '../ui/ErrorMessage';
import { useAuth } from '../../context/AuthContext';

type Props = {
  test: TestDetail;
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
  const { paymentsEnabled } = useAuth();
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
  const [randomCount, setRandomCount] = useState(
    test.randomQuestionCount === null ? '' : String(test.randomQuestionCount)
  );
  const [negativeEnabled, setNegativeEnabled] = useState(test.negativeMarkingEnabled);
  const [negativeFraction, setNegativeFraction] = useState(String(test.negativeMarkFraction));
  const [partialCredit, setPartialCredit] = useState(test.partialCreditMultiple);
  const [accessCode, setAccessCode] = useState(test.accessCode ?? '');
  const [priceNaira, setPriceNaira] = useState(String(test.priceKobo / 100));
  const [proctoringLevel, setProctoringLevel] = useState(test.proctoringLevel);
  const [maxViolations, setMaxViolations] = useState(String(test.maxViolations));
  const [snapshotInterval, setSnapshotInterval] = useState(String(test.snapshotIntervalSeconds));
  const [blockPaste, setBlockPaste] = useState(test.blockPaste);
  const [aiMarking, setAiMarking] = useState(test.aiMarkingEnabled);
  const [issueCertificate, setIssueCertificate] = useState(test.issueCertificate);
  const [certificateTitle, setCertificateTitle] = useState(test.certificateTitle ?? '');
  const [availableFrom, setAvailableFrom] = useState(toLocalInput(test.availableFrom));
  const [availableUntil, setAvailableUntil] = useState(toLocalInput(test.availableUntil));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const marksVary = new Set(test.questions.map((question) => question.marks)).size > 1;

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
        randomQuestionCount: randomCount === '' ? null : Number(randomCount),
        negativeMarkingEnabled: negativeEnabled,
        negativeMarkFraction: Number(negativeFraction),
        partialCreditMultiple: partialCredit,
        accessCode: accessCode.trim() || null,
        priceKobo: Math.round((Number(priceNaira) || 0) * 100),
        proctoringLevel,
        maxViolations: Number(maxViolations),
        snapshotIntervalSeconds: Number(snapshotInterval),
        blockPaste,
        aiMarkingEnabled: aiMarking,
        issueCertificate,
        certificateTitle: certificateTitle.trim() || null,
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
      <Input
        label="Instructions shown before starting"
        value={instructions}
        onChange={setInstructions}
      />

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

      <fieldset className="rounded-xl border border-slate-200 p-4">
        <legend className="px-1 text-sm font-medium text-slate-700">Question pool and marking</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Random question count (optional)"
            type="number"
            value={randomCount}
            onChange={setRandomCount}
            disabled={locked}
            hint="Each taker gets this many random questions"
          />
          <div className="flex items-end pb-1">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={partialCredit}
                disabled={locked}
                onChange={(event) => setPartialCredit(event.target.checked)}
              />
              Partial credit for multiple choice
            </label>
          </div>
        </div>

        {marksVary && randomCount !== '' && (
          <p className="mt-3 rounded-lg bg-orange-50 px-3 py-2 text-sm text-orange-700">
            Warning: your questions have different marks, so random tests may be worth different
            totals.
          </p>
        )}

        <div className="mt-3 flex flex-wrap items-end gap-4">
          <label className="flex items-center gap-2 pb-2 text-sm">
            <input
              type="checkbox"
              checked={negativeEnabled}
              disabled={locked}
              onChange={(event) => setNegativeEnabled(event.target.checked)}
            />
            Negative marking
          </label>
          <div className="max-w-[180px]">
            <Input
              label="Penalty fraction"
              type="number"
              value={negativeFraction}
              onChange={setNegativeFraction}
              disabled={locked || !negativeEnabled}
              hint="0.25 loses a quarter of the marks"
            />
          </div>
        </div>
      </fieldset>

      <Input
        label="Access code (optional)"
        value={accessCode}
        onChange={setAccessCode}
        hint="Takers must type this before starting"
      />

      {paymentsEnabled && (
        <Input
          label="Price in Naira (0 means free)"
          type="number"
          value={priceNaira}
          onChange={setPriceNaira}
          hint="Paid tests need a plan that allows them"
        />
      )}

      <fieldset className="rounded-xl border border-slate-200 p-4">
        <legend className="px-1 text-sm font-medium text-slate-700">Proctoring</legend>

        <label className="block max-w-xs">
          <span className="mb-1.5 block text-sm font-medium text-slate-700">Level</span>
          <select
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            value={proctoringLevel}
            disabled={locked}
            onChange={(event) =>
              setProctoringLevel(event.target.value as 'off' | 'basic' | 'full')
            }
          >
            <option value="off">Off</option>
            <option value="basic">Basic (browser checks)</option>
            <option value="full">Full (camera)</option>
          </select>
        </label>

        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <Input
            label="Max violations (0 = never submit)"
            type="number"
            value={maxViolations}
            onChange={setMaxViolations}
            disabled={locked}
          />
          <Input
            label="Snapshot every (seconds)"
            type="number"
            value={snapshotInterval}
            onChange={setSnapshotInterval}
            disabled={locked || proctoringLevel !== 'full'}
          />
        </div>

        <label className="mt-3 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={blockPaste}
            disabled={locked}
            onChange={(event) => setBlockPaste(event.target.checked)}
          />
          Block paste
        </label>
        <p className="mt-2 text-xs text-slate-500">Full proctoring needs a plan that allows it.</p>
      </fieldset>

      <fieldset className="rounded-xl border border-slate-200 p-4">
        <legend className="px-1 text-sm font-medium text-slate-700">Results extras</legend>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={aiMarking}
            disabled={locked}
            onChange={(event) => setAiMarking(event.target.checked)}
          />
          AI assisted theory marking
        </label>

        <label className="mt-3 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={issueCertificate}
            disabled={locked}
            onChange={(event) => setIssueCertificate(event.target.checked)}
          />
          Issue certificates to passing takers
        </label>

        {issueCertificate && (
          <div className="mt-3 max-w-sm">
            <Input
              label="Certificate title (optional)"
              value={certificateTitle}
              onChange={setCertificateTitle}
              disabled={locked}
            />
          </div>
        )}

        <p className="mt-2 text-xs text-slate-500">These need a plan that allows them.</p>
      </fieldset>

      {locked && (
        <p className="text-sm text-slate-500">
          Questions, duration and marking are locked because this test is {test.status}.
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
