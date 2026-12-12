// requires fullscreen during the test
import { useEffect, useRef } from 'react';
import { useFullscreen } from '../../hooks/useFullscreen';

type Props = {
  active: boolean;
  onExit: () => void;
};

export function FullscreenGuard({ active, onExit }: Props) {
  const { isFullscreen, supported, enter } = useFullscreen();
  const onExitRef = useRef(onExit);
  onExitRef.current = onExit;

  // report leaving fullscreen
  useEffect(() => {
    if (!active || !supported) return;
    function onChange() {
      if (!document.fullscreenElement) onExitRef.current();
    }
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [active, supported]);

  if (!active || !supported || isFullscreen) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/80 px-6">
      <div className="max-w-sm rounded-2xl bg-white p-6 text-center">
        <h2 className="text-lg font-semibold">Fullscreen is required</h2>
        <p className="mt-2 text-sm text-slate-600">Return to fullscreen to continue your test.</p>
        <button
          className="mt-4 rounded-xl bg-primary px-5 py-2 text-sm font-medium text-white hover:bg-blue-800"
          onClick={enter}
        >
          Return to fullscreen
        </button>
      </div>
    </div>
  );
}
