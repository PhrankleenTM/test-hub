// taker login page
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { login } from '../../api/auth.api';
import { useAuth } from '../../context/AuthContext';

export function TakerLoginPage() {
  const { slug = '' } = useParams();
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
      setSession(data.user, data.workspace);
      navigate('/taker');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <h1 className="text-2xl font-bold">Log in to take tests</h1>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        {error && <ErrorMessage message={error} />}
        <Input label="Email" type="email" value={email} onChange={setEmail} required />
        <Input label="Password" type="password" value={password} onChange={setPassword} required />
        <Button type="submit" disabled={busy}>
          {busy ? 'Logging in...' : 'Log in'}
        </Button>
      </form>

      <p className="mt-4 text-sm text-slate-600">
        New here?{' '}
        <Link className="text-primary" to={`/w/${slug}/signup`}>
          Sign up
        </Link>
      </p>
    </div>
  );
}
