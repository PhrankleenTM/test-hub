// taker signup page
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { signupTaker } from '../../api/auth.api';
import { useAuth } from '../../context/AuthContext';

export function TakerSignupPage() {
  const { slug = '' } = useParams();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [candidateId, setCandidateId] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { setSession } = useAuth();
  const navigate = useNavigate();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setBusy(true);

    try {
      const data = await signupTaker({
        workspaceSlug: slug,
        fullName,
        email,
        password,
        candidateId: candidateId || undefined,
      });
      setSession(data.user, data.workspace);
      navigate('/taker');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Signup failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <h1 className="text-2xl font-bold">Sign up to take tests</h1>
      <p className="mt-1 text-slate-600">Create your account in this workspace.</p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
        {error && <ErrorMessage message={error} />}
        <Input label="Full name" value={fullName} onChange={setFullName} required />
        <Input label="Email" type="email" value={email} onChange={setEmail} required />
        <Input label="Password" type="password" value={password} onChange={setPassword} required />
        <Input
          label="Candidate ID / Matric number (optional)"
          value={candidateId}
          onChange={setCandidateId}
        />
        <Button type="submit" disabled={busy}>
          {busy ? 'Creating...' : 'Create account'}
        </Button>
      </form>

      <p className="mt-4 text-sm text-slate-600">
        Already have an account?{' '}
        <Link className="text-primary" to={`/w/${slug}/login`}>
          Log in
        </Link>
      </p>
    </div>
  );
}
