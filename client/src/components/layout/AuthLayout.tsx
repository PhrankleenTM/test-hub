// centered layout for auth pages
import type { ReactNode } from 'react';
import type { WorkspaceLookup } from '../../types';
import { Logo } from './Logo';
import { CheckIcon } from '../ui/icons';

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  brand,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
  brand?: WorkspaceLookup | null;
}) {
  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-slate-900 p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="pointer-events-none absolute -right-20 top-10 h-72 w-72 rounded-full bg-primary/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-cyan-500/20 blur-3xl" />

        {brand ? (
          <div className="relative flex items-center gap-2">
            {brand.logoUrl ? (
              <img src={brand.logoUrl} alt="" className="h-9 w-9 rounded-lg object-cover" />
            ) : (
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-sm font-bold">
                {brand.name.charAt(0).toUpperCase()}
              </span>
            )}
            <span className="text-lg font-semibold tracking-tight">{brand.name}</span>
          </div>
        ) : (
          <div className="relative">
            <Logo light />
          </div>
        )}

        <div className="relative">
          <h2 className="text-3xl font-semibold tracking-tight">
            {brand ? brand.welcomeMessage || 'Welcome back.' : 'Assessments that feel calm.'}
          </h2>
          <p className="mt-3 max-w-sm text-slate-300">
            {brand
              ? 'Log in to take your tests. Your answers are saved as you go.'
              : 'Timed tests, clear results and one account for every workspace.'}
          </p>
          <ul className="mt-6 space-y-3 text-sm text-slate-300">
            <li className="flex items-center gap-2">
              <CheckIcon className="h-4 w-4 text-green-400" />
              Answers saved automatically
            </li>
            <li className="flex items-center gap-2">
              <CheckIcon className="h-4 w-4 text-green-400" />
              A timer the server controls
            </li>
            <li className="flex items-center gap-2">
              <CheckIcon className="h-4 w-4 text-green-400" />
              Results when they are released
            </li>
          </ul>
        </div>

        <p className="relative text-xs text-slate-400">Powered by TestHub</p>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden">
            {brand ? (
              <div className="flex items-center gap-2">
                {brand.logoUrl ? (
                  <img src={brand.logoUrl} alt="" className="h-8 w-8 rounded-lg object-cover" />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
                    {brand.name.charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="text-lg font-semibold tracking-tight">{brand.name}</span>
              </div>
            ) : (
              <Logo />
            )}
          </div>

          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-2 text-slate-500">{subtitle}</p>}
          <div className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
            {children}
          </div>
          {footer && <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>}
        </div>
      </main>
    </div>
  );
}
