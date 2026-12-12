// taker signup page
import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { signupTaker } from '../../api/auth.api';
import { useAuth } from '../../context/AuthContext';
import { useWorkspaceBranding } from '../../hooks/useWorkspaceBranding';
import { sessionHome } from '../../utils/sessionHome';

export function TakerSignupPage() {
  const { slug = '' } = useParams();
  const { workspace: brand } = useWorkspaceBranding(slug);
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
      title="Sign up to take tests"
      subtitle="Create your account in this workspace."
      brand={brand}
      footer={
        <>
          Already have an account?{' '}
          <Link className="font-medium text-primary hover:underline" to={`/w/${slug}/login`}>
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
          label="Candidate ID / Matric number"
          value={candidateId}
          onChange={setCandidateId}
          hint="Optional"
        />
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? 'Creating...' : 'Create account'}
        </Button>
      </form>
    </AuthLayout>
  );
}
