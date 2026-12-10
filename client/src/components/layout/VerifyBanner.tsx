// asks the user to verify their email
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function VerifyBanner() {
  const { user } = useAuth();

  if (!user || user.emailVerified) {
    return null;
  }

  return (
    <div className="mt-6 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-orange-800">
      Your email is not verified yet. Some actions are blocked until you verify it.{' '}
      <Link className="font-medium underline" to="/verify-email">
        Verify now
      </Link>
    </div>
  );
}
