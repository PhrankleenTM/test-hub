// checks a certificate number
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { verifyCertificate } from '../../api/certificates.api';
import type { CertificateCheck } from '../../types';
import { Logo } from '../../components/layout/Logo';
import { Spinner } from '../../components/ui/Spinner';

export function VerifyCertificatePage() {
  const { certificateNumber = '' } = useParams();
  const navigate = useNavigate();
  const [number, setNumber] = useState(certificateNumber);
  const [result, setResult] = useState<CertificateCheck | null>(null);
  const [loading, setLoading] = useState(Boolean(certificateNumber));

  useEffect(() => {
    setNumber(certificateNumber);
    if (!certificateNumber) {
      setResult(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    verifyCertificate(certificateNumber)
      .then(setResult)
      .catch(() => setResult({ valid: false }))
      .finally(() => setLoading(false));
  }, [certificateNumber]);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    if (number.trim()) navigate(`/verify/${encodeURIComponent(number.trim())}`);
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="px-6 py-5">
        <Logo />
      </header>

      <main className="mx-auto max-w-md px-6 py-12">
        <h1 className="text-2xl font-semibold tracking-tight">Verify a certificate</h1>
        <p className="mt-1 text-slate-500">Enter the certificate number to check it is real.</p>

        <form className="mt-5 flex gap-2" onSubmit={handleSearch}>
          <input
            className="flex-1 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
            placeholder="TH-2026-ABC123"
            value={number}
            onChange={(event) => setNumber(event.target.value)}
          />
          <button className="rounded-xl bg-primary px-5 py-2.5 text-sm font-medium text-white hover:bg-blue-800">
            Check
          </button>
        </form>

        <div className="mt-6">
          {loading ? (
            <Spinner label="Checking..." />
          ) : result?.valid ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <p className="text-sm font-medium text-green-700">Valid certificate</p>
              <p className="mt-3 text-lg font-semibold">{result.name}</p>
              <p className="text-slate-500">{result.testTitle}</p>
              <dl className="mt-4 space-y-1 text-sm">
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Workspace</dt>
                  <dd className="text-right text-slate-800">{result.workspaceName}</dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Issued</dt>
                  <dd className="text-right text-slate-800">
                    {result.issuedAt ? new Date(result.issuedAt).toLocaleDateString() : '-'}
                  </dd>
                </div>
                <div className="flex justify-between gap-4">
                  <dt className="text-slate-500">Outcome</dt>
                  <dd className="text-right text-slate-800">
                    {result.passed ? 'Passed' : 'Not passed'} ({result.percentage}%)
                  </dd>
                </div>
              </dl>
            </div>
          ) : result ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
              No certificate matches that number.
            </div>
          ) : null}
        </div>
      </main>
    </div>
  );
}
