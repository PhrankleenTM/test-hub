// uploads one image
import { useState } from 'react';
import { getUploadSignature } from '../../api/uploads.api';

type Props = {
  label: string;
  value: string | null;
  onChange: (url: string | null) => void;
};

export function ImageUpload({ label, value, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError('');
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Use a JPG, PNG or WebP image');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('The image must be under 2 MB');
      return;
    }

    setBusy(true);
    try {
      const sign = await getUploadSignature();
      const form = new FormData();
      form.append('file', file);
      form.append('api_key', sign.apiKey);
      form.append('timestamp', String(sign.timestamp));
      form.append('folder', sign.folder);
      form.append('signature', sign.signature);

      const response = await fetch(sign.uploadUrl, { method: 'POST', body: form });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error?.message || 'Upload failed');
      }
      onChange(data.secure_url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
      event.target.value = '';
    }
  }

  return (
    <div>
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {value ? (
        <div className="flex items-center gap-2">
          <img src={value} alt="Uploaded" className="h-12 w-12 rounded-lg border object-cover" />
          <button
            type="button"
            className="text-sm text-red-600 hover:underline"
            onClick={() => onChange(null)}
          >
            Remove
          </button>
        </div>
      ) : (
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={busy}
          className="block w-full text-sm text-slate-500 file:mr-3 file:cursor-pointer file:rounded-lg file:border-0 file:bg-primary file:px-3 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-blue-800 disabled:opacity-50"
          onChange={handleFile}
        />
      )}
      {busy && <p className="text-xs text-slate-500">Uploading...</p>}
      {error && <p className="text-xs text-red-600">{error}</p>}
    </div>
  );
}
