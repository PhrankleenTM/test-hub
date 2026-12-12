// tracks and requests fullscreen
import { useEffect, useState } from 'react';

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const supported = typeof document.documentElement.requestFullscreen === 'function';

  useEffect(() => {
    function onChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  async function enter() {
    if (!supported || document.fullscreenElement) return;
    try {
      await document.documentElement.requestFullscreen();
    } catch {
      // the browser may refuse
    }
  }

  return { isFullscreen, supported, enter };
}
