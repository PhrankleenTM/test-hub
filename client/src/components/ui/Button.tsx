// button with a few styles
import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'success' | 'accent' | 'danger' | 'ghost';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
};

const variantStyles: Record<Variant, string> = {
  primary: 'bg-primary text-white shadow-sm hover:bg-blue-800 hover:shadow-md',
  secondary: 'border border-slate-300 bg-white text-slate-700 hover:border-slate-400 hover:bg-slate-50',
  success: 'bg-green-700 text-white shadow-sm hover:bg-green-800 hover:shadow-md',
  accent: 'bg-accent text-white shadow-sm hover:bg-orange-700 hover:shadow-md',
  danger: 'border border-red-200 bg-red-50 text-red-700 hover:bg-red-100',
  ghost: 'text-slate-600 hover:bg-slate-100',
};

export function Button({ children, variant = 'primary', className = '', ...props }: Props) {
  return (
    <button
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:min-h-10 ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
