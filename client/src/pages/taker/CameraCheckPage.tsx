// camera check before a full proctored test
import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { useCamera } from '../../hooks/useCamera';
import { CameraPreview } from '../../components/proctor/CameraPreview';
import { startAttempt } from '../../api/attempts.api';
import { ErrorMessage } from '../../components/ui/ErrorMessage';

export function CameraCheckPage() {
  const { testId = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const presetCode = (location.state as { accessCode?: string } | null)?.accessCode ?? '';
  const [accessCode, setAccessCode] = useState(presetCode);
  const { stream, error } = useCamera(true);
  const [consent, setConsent] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState('');

  async function handleStart() {
    setStarting(true);
    setStartError('');
    try {
      const data = await startAttempt(testId, accessCode || undefined);
      navigate(`/taker/attempts/${data.attemptId}`);
    } catch (err) {
      setStartError(err instanceof Error ? err.message : 'Could not start the test');
      setStarting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md px-6 py-12">
      <Link className="text-sm text-slate-500 hover:underline" to={`/taker/tests/${testId}`}>
        Back to instructions
      </Link>
      <h1 className="mt-1 text-2xl font-semibold tracking-tight">Camera check</h1>
      <p className="mt-2 text-slate-500">
        This test uses camera proctoring. Allow your camera and keep your face visible during the
        test.
      </p>

      <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <CameraPreview stream={stream} className="h-56 w-full" />
        {error && <div className="mt-3"><ErrorMessage message={error} /></div>}

        <label className="mt-4 block">
          <span className="mb-1 block text-sm font-medium text-slate-700">
            Access code (only if your test has one)
          </span>
          <input
            className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            value={accessCode}
            onChange={(event) => setAccessCode(event.target.value)}
          />
        </label>

        <label className="mt-4 flex items-start gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            className="mt-0.5"
            checked={consent}
            onChange={(event) => setConsent(event.target.checked)}
          />
          I agree that photos are taken during this test.
        </label>

        {startError && <div className="mt-3"><ErrorMessage message={startError} /></div>}

        <button
          className="mt-5 w-full rounded-xl bg-primary px-4 py-2.5 font-medium text-white hover:bg-blue-800 disabled:opacity-50"
          disabled={!stream || !consent || starting}
          onClick={handleStart}
        >
          {starting ? 'Starting...' : 'Start test'}
        </button>

        <p className="mt-3 text-xs text-slate-500">
          Photos are only used to review this attempt and are deleted after the retention period.
        </p>
      </div>
    </div>
  );
}
