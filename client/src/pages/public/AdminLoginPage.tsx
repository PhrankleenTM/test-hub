// admin login page
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { login } from '../../api/auth.api';
import { useAuth } from '../../context/AuthContext';
import { sessionHome } from '../../utils/sessionHome';

export function AdminLoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { setSession } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      const data = await login({ email, password });
      setSession(data);
      navigate(sessionHome(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to your workspace."
      footer={
        <>
          New here?{' '}
          <Link className="font-medium text-primary hover:underline" to="/admin/signup">
            Create a workspace
          </Link>
          {import.meta.env.DEV && (
            <>
              {' . '}
              <Link className="text-slate-400 hover:underline" to="/dev/mail">
                Dev inbox
              </Link>
            </>
          )}
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        {error && <ErrorMessage message={error} />}
        <Input label="Email" type="email" value={email} onChange={setEmail} required />
        <Input label="Password" type="password" value={password} onChange={setPassword} required />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Logging in...' : 'Log in'}
        </Button>
        <p className="text-center text-sm">
          <Link className="text-slate-500 hover:underline" to="/forgot-password">
            Forgot password?
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
