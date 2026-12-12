// development mail inbox
import { useEffect, useState } from 'react';
import { Logo } from '../../components/layout/Logo';
import { Spinner } from '../../components/ui/Spinner';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import {
  getMail,
  listMail,
  type MailMessage,
  type MailSummary,
} from '../../api/devMail.api';

export function DevMailPage() {
  const [mails, setMails] = useState<MailSummary[]>([]);
  const [selected, setSelected] = useState<MailMessage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    listMail()
      .then(setMails)
      .catch((err) => setError(err instanceof Error ? err.message : 'Could not load mail'))
      .finally(() => setLoading(false));
  }, []);

  async function open(mailId: string) {
    setError('');
    try {
      setSelected(await getMail(mailId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read the mail');
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
        <Logo />
        <span className="text-xs font-medium uppercase tracking-wide text-orange-600">
          Development only
        </span>
      </header>

      <main className="mx-auto grid max-w-5xl gap-6 px-6 py-8 md:grid-cols-[320px_1fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <h1 className="font-semibold">Dev inbox</h1>
          {loading && <Spinner label="Loading mail..." />}
          {error && <ErrorMessage message={error} />}
          {!loading && mails.length === 0 && (
            <p className="mt-2 text-sm text-slate-500">No mail yet.</p>
          )}
          <ul className="mt-3 divide-y divide-slate-100">
            {mails.map((mail) => (
              <li key={mail.id}>
                <button
                  className={`w-full py-3 text-left hover:text-primary ${
                    selected?.id === mail.id ? 'text-primary' : ''
                  }`}
                  onClick={() => open(mail.id)}
                >
                  <p className="truncate text-sm font-medium">{mail.subject}</p>
                  <p className="truncate text-xs text-slate-500">{mail.recipient}</p>
                  <p className="text-xs text-slate-400">
                    {new Date(mail.createdAt).toLocaleString()}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          {selected ? (
            <>
              <h2 className="font-semibold">{selected.subject}</h2>
              <p className="text-sm text-slate-500">To {selected.recipient}</p>
              <div className="mt-4" dangerouslySetInnerHTML={{ __html: selected.html }} />
            </>
          ) : (
            <p className="text-slate-500">Choose an email to read it.</p>
          )}
        </section>
      </main>
    </div>
  );
}
