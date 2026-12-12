// warning about recorded violations
export function ViolationBanner({ count, max }: { count: number; max: number }) {
  if (count === 0) return null;

  return (
    <div className="mt-2 rounded-xl bg-orange-50 px-4 py-2 text-sm text-orange-800">
      Warning {count}
      {max > 0 ? ` of ${max}` : ''}. Leaving the test page and other actions are recorded and shown
      to your test setter.
    </div>
  );
}
