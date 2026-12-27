import { useCallback, useEffect, useRef, useState } from 'react';

export function useTimer(initialSeconds = 300) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [running, setRunning] = useState(false);
  const onExpireRef = useRef(null);

  const start = useCallback((durationSeconds, onExpire) => {
    setSecondsLeft(durationSeconds);
    onExpireRef.current = onExpire || null;
    setRunning(true);
  }, []);

  const stop = useCallback(() => {
    setRunning(false);
  }, []);

  const reset = useCallback((durationSeconds = initialSeconds) => {
    setRunning(false);
    setSecondsLeft(durationSeconds);
  }, [initialSeconds]);

  useEffect(() => {
    if (!running) return undefined;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          setRunning(false);
          onExpireRef.current?.();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  return { secondsLeft, running, start, stop, reset };
}
