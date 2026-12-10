// ask for a password reset link
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { forgotPassword } from '../../api/auth.api';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [slug, setSlug] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);
    try {
      const result = await forgotPassword({ email, workspaceSlug: slug || undefined });
      setMessage(result.message);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Forgot password"
      subtitle="We will email you a link to set a new password."
      footer={
        <Link className="font-medium text-primary hover:underline" to="/admin/login">
          Back to log in
        </Link>
      }
    >
      {message ? (
        <p className="text-sm text-slate-700">{message}</p>
      ) : (
        <form className="space-y-4" onSubmit={handleSubmit}>
          {error && <ErrorMessage message={error} />}
          <Input label="Email" type="email" value={email} onChange={setEmail} required />
          <Input
            label="Workspace slug"
            value={slug}
            onChange={setSlug}
            hint="Only needed for test takers"
          />
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? 'Sending...' : 'Send reset link'}
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
