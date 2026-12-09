// primary button
import type { ButtonHTMLAttributes } from 'react';

export function Button({ children, ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      className="w-full rounded-lg bg-primary px-4 py-2 font-medium text-white hover:bg-blue-800 disabled:opacity-50"
      {...props}
    >
      {children}
    </button>
  );
}
