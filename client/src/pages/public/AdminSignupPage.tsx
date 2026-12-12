// admin signup page
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { signupAdmin } from '../../api/auth.api';
import { useAuth } from '../../context/AuthContext';
import { sessionHome } from '../../utils/sessionHome';

export function AdminSignupPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [workspaceName, setWorkspaceName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { setSession } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      const data = await signupAdmin({ fullName, email, password, workspaceName });
      setSession(data);
      navigate(sessionHome(data));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Create your workspace"
      subtitle="One account for you and your tests."
      footer={
        <>
          Already have an account?{' '}
          <Link className="font-medium text-primary hover:underline" to="/admin/login">
            Log in
          </Link>
        </>
      }
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        {error && <ErrorMessage message={error} />}
        <Input label="Full name" value={fullName} onChange={setFullName} required />
        <Input label="Email" type="email" value={email} onChange={setEmail} required />
        <Input
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          hint="At least 8 characters"
          required
        />
        <Input
          label="Workspace name"
          value={workspaceName}
          onChange={setWorkspaceName}
          placeholder="Greenfield College"
          required
        />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Creating...' : 'Create workspace'}
        </Button>
      </form>
    </AuthLayout>
  );
}
