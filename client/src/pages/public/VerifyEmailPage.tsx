// verify email with link or code
import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { useAuth } from '../../context/AuthContext';
import { resendVerification, verifyEmail } from '../../api/auth.api';

export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const { user, loading } = useAuth();
  const token = params.get('token') ?? '';
  const [code, setCode] = useState(params.get('code') ?? '');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const ran = useRef(false);

  async function submit(useToken: boolean) {
    setError('');
    setBusy(true);
    try {
      await verifyEmail(useToken ? { token } : { code });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed');
    } finally {
      setBusy(false);
    }
  }

  // verify automatically when the link has a token
  useEffect(() => {
    if (token && user && !ran.current) {
      ran.current = true;
      submit(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user]);

  // one second cooldown tick
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  async function resend() {
    setError('');
    try {
      await resendVerification();
      setSent(true);
      setCooldown(60);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend the email');
    }
  }

  const home = user?.role === 'test_taker' ? '/taker' : '/admin';

  return (
    <AuthLayout
      title="Verify your email"
      subtitle="We sent a 6 digit code and a link to your email."
      footer={
        user ? (
          <Link className="font-medium text-primary hover:underline" to={home}>
            Back to dashboard
          </Link>
        ) : undefined
      }
    >
      {done ? (
        <div className="space-y-4 text-center">
          <p className="font-medium text-green-700">Your email is verified.</p>
          <Link
            className="inline-block rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800"
            to={home}
          >
            Continue
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {error && <ErrorMessage message={error} />}

          {!loading && !user ? (
            <p className="text-sm text-slate-600">
              You need to be logged in to verify your email.{' '}
              <Link className="font-medium text-primary hover:underline" to="/admin/login">
                Log in
              </Link>
            </p>
          ) : (
            <>
              <Input label="6 digit code" value={code} onChange={setCode} placeholder="123456" />
              <Button
                className="w-full"
                onClick={() => submit(false)}
                disabled={busy || code.length !== 6}
              >
                {busy ? 'Checking...' : 'Verify email'}
              </Button>
              <p className="text-center text-sm text-slate-500">
                {cooldown > 0 ? (
                  `You can resend in ${cooldown}s`
                ) : (
                  <button className="font-medium text-primary hover:underline" onClick={resend}>
                    Resend email
                  </button>
                )}
                {sent && cooldown > 0 ? ' (email sent)' : ''}
              </p>
              {import.meta.env.DEV && (
                <p className="text-center text-xs text-slate-400">
                  <Link className="hover:underline" to="/dev/mail">
                    Open the dev inbox to read the code
                  </Link>
                </p>
              )}
            </>
          )}
        </div>
      )}
    </AuthLayout>
  );
}
