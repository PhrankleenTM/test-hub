// white rounded panel
import type { ReactNode } from 'react';

export function Card({
  children,
  className = '',
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm ${className}`}>
      {children}
    </section>
  );
}
