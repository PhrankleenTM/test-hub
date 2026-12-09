// admin home
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';

export function AdminDashboardPage() {
  const { user, workspace, logout } = useAuth();
  const [copied, setCopied] = useState(false);
  const link = `${window.location.origin}/w/${workspace?.slug}`;

  async function copyLink() {
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Admin dashboard</h1>
          <p className="text-slate-600">Welcome, {user?.fullName}</p>
        </div>
        <button className="text-sm text-slate-600 underline" onClick={logout}>
          Log out
        </button>
      </div>

      <section className="mt-8 rounded-xl border border-slate-200 p-6">
        <h2 className="font-semibold">Your workspace link</h2>
        <p className="mt-1 text-sm text-slate-600">Share this link with your test takers.</p>
        <div className="mt-3 flex gap-2">
          <code className="flex-1 overflow-x-auto rounded-lg bg-slate-100 px-3 py-2 text-sm">
            {link}
          </code>
          <button
            className="rounded-lg bg-primary px-4 py-2 text-sm text-white hover:bg-blue-800"
            onClick={copyLink}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </section>

      <p className="mt-8 text-slate-500">Tests will appear here in the next phase.</p>
    </div>
  );
}
