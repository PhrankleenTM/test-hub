// countdown timer bar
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
  const colour =
    remaining <= 60 ? 'bg-red-600' : remaining <= 300 ? 'bg-orange-500' : 'bg-primary';

  return (
    <div className="w-40 sm:w-56">
      <div className="flex items-center justify-between text-xs font-medium">
        <span className="text-slate-500">Time left</span>
        <span
          className={
            remaining <= 60
              ? 'text-red-600'
              : remaining <= 300
                ? 'text-orange-600'
                : 'text-slate-800'
          }
        >
          {formatTime(remaining)}
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
        <div className={`h-full ${colour} transition-all`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
