// taker login page
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { login } from '../../api/auth.api';
import { useAuth } from '../../context/AuthContext';
import { useWorkspaceBranding } from '../../hooks/useWorkspaceBranding';
import { sessionHome } from '../../utils/sessionHome';

export function TakerLoginPage() {
  const { slug = '' } = useParams();
  const { workspace: brand } = useWorkspaceBranding(slug);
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
      const data = await login({ email, password, workspaceSlug: slug });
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
      title="Log in to take tests"
      subtitle="Use the account you created in this workspace."
      brand={brand}
      footer={
        <>
          New here?{' '}
          <Link className="font-medium text-primary hover:underline" to={`/w/${slug}/signup`}>
            Sign up
          </Link>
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
