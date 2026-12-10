// product logo
import { Link } from 'react-router-dom';

export function Logo({ to = '/', light = false }: { to?: string; light?: boolean }) {
  return (
    <Link to={to} className="inline-flex items-center gap-2">
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-sm font-bold text-white">
        T
      </span>
      <span
        className={`text-lg font-semibold tracking-tight ${
          light ? 'text-white' : 'text-slate-900'
        }`}
      >
        TestHub
      </span>
    </Link>
  );
}
