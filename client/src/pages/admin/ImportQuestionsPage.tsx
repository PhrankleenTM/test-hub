// bulk import questions into a test
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ErrorMessage } from '../../components/ui/ErrorMessage';
import { confirmImport, downloadTemplate, previewImport } from '../../api/import.api';
import type { ImportPreview } from '../../types';

export function ImportQuestionsPage() {
  const { testId = '' } = useParams();
  const navigate = useNavigate();
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<ImportPreview | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [importing, setImporting] = useState(false);

  async function handlePreview() {
    if (!file) return;
    setBusy(true);
    setError('');
    setPreview(null);
    try {
      setPreview(await previewImport(file));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not read the file');
    } finally {
      setBusy(false);
    }
  }

  async function handleImport() {
    if (!preview) return;
    setImporting(true);
    setError('');
    try {
      await confirmImport({
        target: 'test',
        testId,
        rows: preview.rows.map((row) => row.raw),
      });
      navigate(`/admin/tests/${testId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed');
      setImporting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">

      <main className="mx-auto max-w-4xl px-6 py-8">
        <Link className="text-sm text-slate-500 hover:underline" to={`/admin/tests/${testId}`}>
          Back to test
        </Link>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight">Import questions</h1>
        <p className="text-slate-500">
          Upload a CSV or XLSX file. Nothing is saved until you confirm.
        </p>

        <Card className="mt-6">
          <h2 className="font-semibold">1. Download the template</h2>
          <p className="mt-1 text-sm text-slate-500">
            Columns: type, question, marks, option_a to option_e, correct, accepted_answers,
            explanation.
          </p>
          <div className="mt-3 flex gap-2">
            <Button variant="secondary" onClick={() => downloadTemplate('csv')}>
              CSV template
            </Button>
            <Button variant="secondary" onClick={() => downloadTemplate('xlsx')}>
              XLSX template
            </Button>
          </div>
        </Card>

        <Card className="mt-6">
          <h2 className="font-semibold">2. Upload your file</h2>
          <input
            className="mt-3 block w-full text-sm text-slate-600 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-blue-800"
            type="file"
            accept=".csv,.xlsx,.xls"
            onChange={(event) => {
              setFile(event.target.files?.[0] ?? null);
              setPreview(null);
            }}
          />
          <Button className="mt-3" onClick={handlePreview} disabled={!file || busy}>
            {busy ? 'Reading...' : 'Preview'}
          </Button>
          <p className="mt-2 text-xs text-slate-500">Max 2 MB and 500 rows.</p>
        </Card>

        {error && <div className="mt-4"><ErrorMessage message={error} /></div>}

        {preview && (
          <Card className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">3. Check and import</h2>
              <p className="text-sm text-slate-500">
                {preview.validCount} of {preview.total} rows are valid
              </p>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
                  <tr>
                    <th className="py-2 pr-4">Row</th>
                    <th className="py-2 pr-4">Type</th>
                    <th className="py-2 pr-4">Question</th>
                    <th className="py-2 pr-4">Marks</th>
                    <th className="py-2">Errors</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {preview.rows.map((row) => (
                    <tr key={row.rowNumber} className={row.errors.length > 0 ? 'bg-red-50' : ''}>
                      <td className="py-2 pr-4">{row.rowNumber}</td>
                      <td className="py-2 pr-4">
                        {row.question?.type ?? String(row.raw.type ?? '-')}
                      </td>
                      <td className="max-w-xs truncate py-2 pr-4">
                        {row.question?.questionText ?? String(row.raw.question ?? '-')}
                      </td>
                      <td className="py-2 pr-4">{row.question?.marks ?? '-'}</td>
                      <td className="py-2 text-red-600">{row.errors.join(', ')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Button className="mt-4" onClick={handleImport} disabled={importing || preview.validCount === 0}>
              {importing ? 'Importing...' : `Import ${preview.validCount} valid rows`}
            </Button>
          </Card>
        )}
      </main>
    </div>
  );
}
