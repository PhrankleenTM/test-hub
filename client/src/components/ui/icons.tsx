// small inline icons
import type { ReactNode } from 'react';

type IconProps = { className?: string };

function svg(className: string, children: ReactNode) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export function CheckIcon({ className = 'h-5 w-5' }: IconProps) {
  return svg(className, <path d="M20 6 9 17l-5-5" />);
}

export function ClockIcon({ className = 'h-5 w-5' }: IconProps) {
  return svg(
    className,
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </>
  );
}

export function ShieldIcon({ className = 'h-5 w-5' }: IconProps) {
  return svg(
    className,
    <>
      <path d="M12 3 5 6v5c0 4.5 3 8 7 10 4-2 7-5.5 7-10V6l-7-3Z" />
      <path d="m9 12 2 2 4-4" />
    </>
  );
}

export function ChartIcon({ className = 'h-5 w-5' }: IconProps) {
  return svg(
    className,
    <>
      <path d="M4 20V4" />
      <path d="M4 20h16" />
      <path d="M8 16v-5" />
      <path d="M13 16V7" />
      <path d="M18 16v-3" />
    </>
  );
}

export function SparklesIcon({ className = 'h-5 w-5' }: IconProps) {
  return svg(
    className,
    <>
      <path d="M12 3v4M12 17v4M3 12h4M17 12h4" />
      <path d="m6.5 6.5 2.5 2.5M15 15l2.5 2.5M17.5 6.5 15 9M9 15l-2.5 2.5" />
    </>
  );
}

export function UsersIcon({ className = 'h-5 w-5' }: IconProps) {
  return svg(
    className,
    <>
      <circle cx="9" cy="8" r="3" />
      <path d="M3 20c0-3 2.5-5 6-5s6 2 6 5" />
      <path d="M16 5a3 3 0 0 1 0 6" />
      <path d="M18 15c2 .5 3 2 3 5" />
    </>
  );
}

export function CameraIcon({ className = 'h-5 w-5' }: IconProps) {
  return svg(
    className,
    <>
      <path d="M4 8h3l2-3h6l2 3h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  );
}

export function BuildingIcon({ className = 'h-5 w-5' }: IconProps) {
  return svg(
    className,
    <>
      <path d="M4 21V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v16" />
      <path d="M15 10h4a1 1 0 0 1 1 1v10" />
      <path d="M8 8h3M8 12h3M8 16h3" />
      <path d="M2 21h20" />
    </>
  );
}

export function ArrowRightIcon({ className = 'h-4 w-4' }: IconProps) {
  return svg(
    className,
    <>
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </>
  );
}

export function MenuIcon({ className = 'h-5 w-5' }: IconProps) {
  return svg(
    className,
    <>
      <path d="M4 7h16" />
      <path d="M4 12h16" />
      <path d="M4 17h16" />
    </>
  );
}

export function CloseIcon({ className = 'h-5 w-5' }: IconProps) {
  return svg(
    className,
    <>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </>
  );
}

export function ChevronDownIcon({ className = 'h-4 w-4' }: IconProps) {
  return svg(className, <path d="m6 9 6 6 6-6" />);
}

export function LockIcon({ className = 'h-5 w-5' }: IconProps) {
  return svg(
    className,
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
      <path d="M12 15v2" />
    </>
  );
}

export function UnlockIcon({ className = 'h-5 w-5' }: IconProps) {
  return svg(
    className,
    <>
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 7.5-2" />
      <path d="M12 15v2" />
    </>
  );
}
