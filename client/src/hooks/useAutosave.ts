// saves answers with a delay for text answers
import { useEffect, useRef, useState } from 'react';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export function useAutosave(save: (questionId: string) => Promise<void>) {
  const [status, setStatus] = useState<SaveStatus>('idle');
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const pending = useRef<Set<string>>(new Set());

  // save one answer now
  async function saveNow(questionId: string) {
    pending.current.delete(questionId);
    setStatus('saving');
    try {
      await save(questionId);
      setStatus('saved');
    } catch {
      setStatus('error');
      // keep retrying until it saves
      pending.current.add(questionId);
      timers.current[questionId] = setTimeout(() => saveNow(questionId), 5000);
    }
  }

  // save after a delay (0 means now)
  function schedule(questionId: string, delay: number) {
    pending.current.add(questionId);
    clearTimeout(timers.current[questionId]);
    timers.current[questionId] = setTimeout(() => saveNow(questionId), delay);
  }

  // save everything still waiting
  async function flush() {
    for (const questionId of [...pending.current]) {
      clearTimeout(timers.current[questionId]);
      await saveNow(questionId);
    }
  }

  // clear timers on unmount
  useEffect(() => {
    const current = timers.current;
    return () => {
      Object.values(current).forEach(clearTimeout);
    };
  }, []);

  return { status, schedule, flush };
}
