// countdown timer
import { useEffect, useRef, useState } from 'react';
import { formatTime } from '../../utils/formatTime';

type Props = {
  secondsLeft: number;
  totalSeconds: number;
  syncKey: number;
  onTimeUp: () => void;
};

export function TimerBar({ secondsLeft, totalSeconds, syncKey, onTimeUp }: Props) {
  const [remaining, setRemaining] = useState(secondsLeft);
  const fired = useRef(false);
  const onTimeUpRef = useRef(onTimeUp);
  onTimeUpRef.current = onTimeUp;

  // resync when the server sends a new value
  useEffect(() => {
    setRemaining(secondsLeft);
    if (secondsLeft > 0) fired.current = false;
  }, [secondsLeft, syncKey]);

  // count down every second
  useEffect(() => {
    const interval = setInterval(() => {
      setRemaining((value) => Math.max(0, value - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  // call onTimeUp once
  useEffect(() => {
    if (remaining === 0 && !fired.current) {
      fired.current = true;
      onTimeUpRef.current();
    }
  }, [remaining]);

  const percent =
    totalSeconds > 0 ? Math.max(0, Math.min(100, (remaining / totalSeconds) * 100)) : 0;
  const urgent = remaining <= 60;
  const warning = !urgent && remaining <= 300;

  return (
    <div
      className={`flex items-center gap-2 rounded-full border px-3 py-1.5 ${
        urgent
          ? 'border-red-200 bg-red-50'
          : warning
            ? 'border-orange-200 bg-orange-50'
            : 'border-slate-200 bg-white'
      }`}
      aria-label={`Time left ${formatTime(remaining)}`}
    >
      <span
        className={`h-2 w-2 rounded-full ${
          urgent ? 'bg-red-600' : warning ? 'bg-orange-500' : 'bg-green-500'
        }`}
      />
      <span
        className={`text-sm font-semibold tabular-nums ${
          urgent ? 'text-red-700' : warning ? 'text-orange-700' : 'text-slate-800'
        }`}
      >
        {formatTime(remaining)}
      </span>
      <div className="hidden h-1 w-16 overflow-hidden rounded-full bg-slate-200 sm:block">
        <div
          className={`h-full transition-all ${
            urgent ? 'bg-red-600' : warning ? 'bg-orange-500' : 'bg-primary'
          }`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
