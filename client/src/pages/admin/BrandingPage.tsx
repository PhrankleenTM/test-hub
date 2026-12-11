// workspace look and feel
import { useState, type FormEvent } from 'react';
import { AdminHeader } from '../../components/layout/AdminHeader';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { ImageUpload } from '../../components/ui/ImageUpload';
import { Input } from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { updateBranding } from '../../api/auth.api';

export function BrandingPage() {
  const { user, workspace, setSession } = useAuth();
  const [logoUrl, setLogoUrl] = useState<string | null>(workspace?.logoUrl ?? null);
  const [primaryColor, setPrimaryColor] = useState(workspace?.primaryColor ?? '#1d4ed8');
  const [welcomeMessage, setWelcomeMessage] = useState(workspace?.welcomeMessage ?? '');
  const [contactEmail, setContactEmail] = useState(workspace?.contactEmail ?? '');
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');
    setSaved(false);
    setSaving(true);

    try {
      const updated = await updateBranding({
        logoUrl,
        primaryColor,
        welcomeMessage: welcomeMessage || null,
        contactEmail: contactEmail || null,
      });
      if (user && workspace) {
        setSession(user, { ...workspace, ...updated });
      }
      document.documentElement.style.setProperty(
        '--color-primary',
        updated.primaryColor ?? primaryColor
      );
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the branding');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <AdminHeader />

      <main className="mx-auto max-w-4xl px-6 py-8">
        <h1 className="text-2xl font-semibold tracking-tight">Branding</h1>
        <p className="text-slate-500">Make your workspace look like yours.</p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_280px]">
          <Card>
            <form className="space-y-5" onSubmit={handleSubmit}>
              {error && <ErrorMessage message={error} />}
              {saved && <p className="text-sm text-green-700">Branding saved.</p>}

              <ImageUpload label="Workspace logo" value={logoUrl} onChange={setLogoUrl} />

              <div>
                <span className="mb-1.5 block text-sm font-medium text-slate-700">
                  Primary colour
                </span>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    className="h-10 w-14 rounded-lg border border-slate-300"
                    value={primaryColor}
                    onChange={(event) => setPrimaryColor(event.target.value)}
                  />
                  <input
                    className="w-32 rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    value={primaryColor}
                    onChange={(event) => setPrimaryColor(event.target.value)}
                  />
                </div>
              </div>

              <label className="block">
                <span className="mb-1.5 block text-sm font-medium text-slate-700">
                  Welcome message
                </span>
                <textarea
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  rows={3}
                  value={welcomeMessage}
                  onChange={(event) => setWelcomeMessage(event.target.value)}
                />
              </label>

              <Input
                label="Contact email (optional)"
                type="email"
                value={contactEmail}
                onChange={setContactEmail}
              />

              <Button type="submit" disabled={saving}>
                {saving ? 'Saving...' : 'Save branding'}
              </Button>
            </form>
          </Card>

          <Card>
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Preview</p>
            <div className="mt-4 rounded-xl border border-slate-200 p-5 text-center">
              {logoUrl ? (
                <img src={logoUrl} alt="" className="mx-auto h-12 w-12 rounded-lg object-cover" />
              ) : (
                <span
                  className="mx-auto flex h-12 w-12 items-center justify-center rounded-lg text-lg font-bold text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  {workspace?.name.charAt(0).toUpperCase()}
                </span>
              )}
              <p className="mt-3 font-semibold">{workspace?.name}</p>
              <p className="mt-1 text-sm text-slate-500">
                {welcomeMessage || 'Welcome message'}
              </p>
              <button
                type="button"
                className="mt-4 rounded-xl px-4 py-2 text-sm text-white"
                style={{ backgroundColor: primaryColor }}
              >
                Sign up
              </button>
            </div>
          </Card>
        </div>
      </main>
    </div>
  );
}
