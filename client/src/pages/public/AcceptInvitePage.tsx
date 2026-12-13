// accepts a team invitation
import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { AuthLayout } from '../../components/layout/AuthLayout';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { acceptInvite } from '../../api/team.api';
import { useAuth } from '../../context/AuthContext';

export function AcceptInvitePage() {
  const { token = '' } = useParams();
  const navigate = useNavigate();
  const { setSession } = useAuth();
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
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
      const data = await acceptInvite({ token, fullName, password });
      setSession({
        user: data.user,
        workspace: data.workspace,
        memberships: [
          { workspace: data.workspace, role: data.role, candidateId: data.user.candidateId },
        ],
        paymentsEnabled: data.paymentsEnabled,
      });
      navigate('/admin');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not accept the invitation');
    } finally {
      setBusy(false);
    }
  }

  return (
    <AuthLayout
      title="Join the team"
      subtitle="Create your admin account for this workspace."
    >
      <form className="space-y-4" onSubmit={handleSubmit}>
        {error && <ErrorMessage message={error} />}
        <Input label="Full name" value={fullName} onChange={setFullName} required />
        <Input
          label="Password"
          type="password"
          value={password}
          onChange={setPassword}
          hint="At least 8 characters. Use your existing password if you already have an account here."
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
          {busy ? 'Joining...' : 'Join workspace'}
        </Button>
      </form>
    </AuthLayout>
  );
}
