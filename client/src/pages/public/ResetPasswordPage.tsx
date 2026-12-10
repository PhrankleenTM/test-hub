// set a new password from an email link
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { resetPassword } from '../../api/auth.api';

export function ResetPasswordPage() {
  const { token = '' } = useParams();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');

    if (password !== confirm) {
      setError('Passwords do not match');
      return;
    }

    setBusy(true);
    try {
      await resetPassword({ token, password });
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reset the password');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout title="Set a new password" subtitle="Your old sessions will be logged out.">
      {done ? (
        <div className="space-y-4">
          <p className="text-sm text-green-700">Your password has been changed.</p>
          <Link className="font-medium text-primary hover:underline" to="/admin/login">
            Log in with your new password
          </Link>
        </div>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && <ErrorMessage message={error} />}
          <Input
            label="New password"
            type="password"
            value={password}
            onChange={setPassword}
            hint="At least 8 characters"
            required
          />
          <Input
            label="Confirm password"
            type="password"
            value={confirm}
            onChange={setConfirm}
            required
          />
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Saving...' : 'Save password'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
