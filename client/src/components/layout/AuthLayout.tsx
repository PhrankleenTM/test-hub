// centered layout for auth pages
import type { ReactNode } from 'react';
import type { WorkspaceLookup } from '../../types';
import { Logo } from './Logo';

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
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="px-6 py-5">
        {brand ? (
          <div className="inline-flex items-center gap-2">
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
      </header>
      <main className="flex flex-1 items-center justify-center px-6 py-10">
        <div className="w-full max-w-md">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">{title}</h1>
          {subtitle && <p className="mt-2 text-slate-500">{subtitle}</p>}
          <div className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
            {children}
          </div>
          {footer && <div className="mt-6 text-center text-sm text-slate-500">{footer}</div>}
        </div>
      </main>
      {brand && (
        <footer className="pb-6 text-center text-xs text-slate-400">Powered by TestHub</footer>
      )}
    </div>
  );
}
