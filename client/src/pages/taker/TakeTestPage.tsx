// taking a test
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { getAttempt, recordEvent, saveAnswer, submitAttempt } from '../../api/attempts.api';
import { recordProctorEvent, type ProctorEventType } from '../../api/proctoring.api';
import { useCamera } from '../../hooks/useCamera';
import { FullscreenGuard } from '../../components/proctor/FullscreenGuard';
import { ViolationBanner } from '../../components/proctor/ViolationBanner';
import { FaceMonitor } from '../../components/proctor/FaceMonitor';
import type { AttemptData, SavedAnswer } from '../../types';
import { useAutosave } from '../../hooks/useAutosave';
import { TimerBar } from '../../components/test/TimerBar';
import { QuestionNavigator } from '../../components/test/QuestionNavigator';
import { QuestionCard } from '../../components/test/QuestionCard';
import { ErrorMessage } from '../../components/ui/ErrorMessage';

const emptyAnswer: SavedAnswer = { selectedOptionIds: [], textAnswer: null };

export function TakeTestPage() {
  const { attemptId = '' } = useParams();
  const navigate = useNavigate();
  const [attempt, setAttempt] = useState<AttemptData | null>(null);
  const [answers, setAnswers] = useState<Record<string, SavedAnswer>>({});
  const answersRef = useRef(answers);
  answersRef.current = answers;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flagged, setFlagged] = useState<Set<string>>(new Set());
  const [serverSeconds, setServerSeconds] = useState(0);
  const [syncKey, setSyncKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tabWarning, setTabWarning] = useState(0);
  const [violationCount, setViolationCount] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submittedRef = useRef(false);
  const { stream } = useCamera(attempt?.test.proctoringLevel === 'full');

  // load the attempt and its saved answers
  useEffect(() => {
    getAttempt(attemptId)
      .then((data) => {
        setAttempt(data);
        setAnswers(data.answers);
        setServerSeconds(data.secondsLeft);
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load the test'))
      .finally(() => setLoading(false));
  }, [attemptId]);

  const { status: saveStatus, schedule, flush } = useAutosave(async (questionId) => {
    const answer = answersRef.current[questionId] ?? emptyAnswer;
    const result = await saveAnswer(attemptId, questionId, answer);
    setServerSeconds(result.secondsLeft);
    setSyncKey((value) => value + 1);
  });

  // records one proctor violation
  async function recordViolation(type: ProctorEventType) {
    try {
      const result = await recordProctorEvent(attemptId, type);
      setViolationCount(result.violationCount);
      if (result.autoSubmitted && !submittedRef.current) {
        submittedRef.current = true;
        navigate(`/taker/attempts/${attemptId}/result`);
      }
    } catch {
      // ignore
    }
  }

  // record tab or window switches
  useEffect(() => {
    if (!attempt) return;

    let last = 0;
    function record() {
      const now = Date.now();
      if (now - last < 2000) return;
      last = now;
      recordEvent(attemptId)
        .then((data) => {
          setTabWarning(data.tabSwitchCount);
          setViolationCount(data.violationCount);
          if (data.autoSubmitted && !submittedRef.current) {
            submittedRef.current = true;
            navigate(`/taker/attempts/${attemptId}/result`);
          }
        })
        .catch(() => {});
    }
    function onVisibility() {
      if (document.hidden) record();
    }

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('blur', record);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('blur', record);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt, attemptId]);

  // block cheating actions while proctored
  useEffect(() => {
    if (!attempt || attempt.test.proctoringLevel === 'off') return;

    function block(event: Event) {
      event.preventDefault();
    }
    function onCopyPaste(event: Event) {
      event.preventDefault();
      recordViolation('copy_paste');
    }
    function onKeyDown(event: KeyboardEvent) {
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && (key === 'p' || key === 's')) {
        event.preventDefault();
        recordViolation('copy_paste');
      }
    }

    document.addEventListener('contextmenu', block);
    document.addEventListener('copy', onCopyPaste);
    document.addEventListener('cut', onCopyPaste);
    document.addEventListener('keydown', onKeyDown);
    if (attempt.test.blockPaste) {
      document.addEventListener('paste', onCopyPaste);
    }

    return () => {
      document.removeEventListener('contextmenu', block);
      document.removeEventListener('copy', onCopyPaste);
      document.removeEventListener('cut', onCopyPaste);
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('paste', onCopyPaste);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  // close the confirm box with escape
  useEffect(() => {
    if (!confirmOpen) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') setConfirmOpen(false);
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [confirmOpen]);

  async function handleSubmit() {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);

    try {
      await flush();
      await submitAttempt(attemptId);
      navigate(`/taker/attempts/${attemptId}/result`);
    } catch (err) {
      submittedRef.current = false;
      setSubmitting(false);
      setError(err instanceof Error ? err.message : 'Submit failed');
    }
  }

  if (loading) {
    return <p className="p-8 text-center text-slate-600">Loading...</p>;
  }

  if (!attempt) {
    return (
      <div className="mx-auto max-w-md px-6 py-16 text-center">
        <ErrorMessage message={error || 'Attempt not found'} />
        <Link className="mt-4 inline-block text-primary" to={`/taker/attempts/${attemptId}/result`}>
          View result
        </Link>
      </div>
    );
  }

  const question = attempt.questions[currentIndex];
  const answer = answers[question.id] ?? emptyAnswer;
  const answeredIds = new Set(
    attempt.questions
      .filter((item) => {
        const saved = answers[item.id];
        if (!saved) return false;
        return saved.selectedOptionIds.length > 0 || Boolean(saved.textAnswer?.trim());
      })
      .map((item) => item.id)
  );
  const unansweredCount = attempt.questions.length - answeredIds.size;
  const totalSeconds = attempt.test.durationMinutes * 60;

  return (
    <div className="min-h-screen bg-slate-50">
      <FullscreenGuard
        active={attempt.test.proctoringLevel !== 'off'}
        onExit={() => recordViolation('fullscreen_exit')}
      />

      <header className="sticky top-0 z-10 border-b border-slate-200/60 bg-white/85 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="truncate font-semibold text-slate-900">{attempt.test.title}</p>
            <p className="text-xs text-slate-500">
              {saveStatus === 'saving' && 'Saving...'}
              {saveStatus === 'saved' && 'Saved'}
              {saveStatus === 'error' && 'Not saved, retrying...'}
            </p>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <TimerBar
              secondsLeft={serverSeconds}
              totalSeconds={totalSeconds}
              syncKey={syncKey}
              onTimeUp={handleSubmit}
            />
            <button
              className="min-h-11 rounded-xl bg-primary px-4 text-sm font-medium text-white transition hover:bg-blue-800 sm:min-h-10"
              onClick={() => setConfirmOpen(true)}
            >
              Submit
            </button>
          </div>
        </div>

        {tabWarning > 0 && (
          <p className="mx-auto mt-2 max-w-5xl rounded-lg bg-orange-50 px-3 py-1.5 text-xs text-orange-700">
            Leaving the test page is recorded. Warnings: {tabWarning}
          </p>
        )}
        <div className="mx-auto max-w-5xl">
          <ViolationBanner count={violationCount} max={attempt.test.maxViolations} />
        </div>

        <div className="mx-auto mt-2 h-1 max-w-5xl overflow-hidden rounded-full bg-slate-200">
          <div
            className="h-full rounded-full bg-primary transition-all"
            style={{ width: `${(answeredIds.size / attempt.questions.length) * 100}%` }}
          />
        </div>
      </header>
      <main className="mx-auto grid max-w-5xl gap-6 px-4 py-6 lg:grid-cols-[1fr_260px]">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <QuestionCard
            question={question}
            index={currentIndex}
            total={attempt.questions.length}
            selectedIds={answer.selectedOptionIds}
            textAnswer={answer.textAnswer ?? ''}
            onOptionsChange={(ids) => {
              setAnswers((current) => ({
                ...current,
                [question.id]: {
                  selectedOptionIds: ids,
                  textAnswer: current[question.id]?.textAnswer ?? null,
                },
              }));
              schedule(question.id, 0);
            }}
            onTextChange={(text) => {
              setAnswers((current) => ({
                ...current,
                [question.id]: {
                  selectedOptionIds: current[question.id]?.selectedOptionIds ?? [],
                  textAnswer: text,
                },
              }));
              schedule(question.id, 2000);
            }}
          />

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
            <button
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
              onClick={() => setCurrentIndex((index) => index - 1)}
              disabled={currentIndex === 0}
            >
              Previous
            </button>
            <button
              className={`inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 text-sm font-medium transition ${
                flagged.has(question.id)
                  ? 'border-amber-300 bg-amber-50 text-amber-700'
                  : 'border-slate-300 text-slate-600 hover:bg-slate-50'
              }`}
              onClick={() =>
                setFlagged((current) => {
                  const next = new Set(current);
                  if (next.has(question.id)) next.delete(question.id);
                  else next.add(question.id);
                  return next;
                })
              }
            >
              {flagged.has(question.id) ? 'Unflag' : 'Flag for review'}
            </button>
            <button
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-medium text-white transition hover:bg-blue-800 disabled:opacity-40"
              onClick={() => setCurrentIndex((index) => index + 1)}
              disabled={currentIndex === attempt.questions.length - 1}
            >
              Next
            </button>
          </div>
        </section>

        <aside className="rounded-xl border border-slate-200 bg-white p-4">
          <QuestionNavigator
            questions={attempt.questions}
            currentIndex={currentIndex}
            answeredIds={answeredIds}
            flaggedIds={flagged}
            onJump={setCurrentIndex}
          />

          {attempt.test.proctoringLevel === 'full' && (
            <div className="mt-4 border-t border-slate-200 pt-4">
              <p className="mb-2 text-sm font-medium text-slate-700">Camera</p>
              <FaceMonitor
                stream={stream}
                attemptId={attemptId}
                snapshotIntervalSeconds={attempt.test.snapshotIntervalSeconds}
                onViolation={recordViolation}
              />
            </div>
          )}
        </aside>
      </main>

      {confirmOpen && (
        <div
          className="fixed inset-0 z-20 flex items-center justify-center bg-black/40 px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-title"
        >
          <div className="w-full max-w-sm rounded-xl bg-white p-6">
            <h2 id="submit-title" className="text-lg font-semibold">Submit test?</h2>
            <p className="mt-2 text-sm text-slate-600">
              {unansweredCount === 0
                ? 'All questions are answered.'
                : `You have ${unansweredCount} unanswered question${unansweredCount === 1 ? '' : 's'}.`}{' '}
              You cannot change your answers after submitting.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
                onClick={() => setConfirmOpen(false)}
                disabled={submitting}
                autoFocus
              >
                Cancel
              </button>
              <button
                className="rounded-lg bg-primary px-4 py-2 text-sm text-white disabled:opacity-50"
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? 'Submitting...' : 'Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
