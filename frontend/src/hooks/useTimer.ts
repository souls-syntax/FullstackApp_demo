import { useEffect, useRef } from 'react';

/**
 * Countdown timer hook. Not currently used (ExamPage implements its own timer).
 *
 * @param timeLeft - current seconds remaining (from state)
 * @param onTick - called every second with new value
 * @param onExpire - called when timer reaches 0
 * @param running - whether timer should be active
 */
export function useTimer(
  timeLeft: number,
  onTick?: (next: number) => void,
  onExpire?: () => void,
  running = true,
): void {
  const ref = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    if (!running) { if (ref.current) clearInterval(ref.current); return; }
    ref.current = setInterval(() => {
      if (timeLeft <= 1) {
        if (ref.current) clearInterval(ref.current);
        onExpire?.();
      } else {
        onTick?.(timeLeft - 1);
      }
    }, 1000);
    return () => { if (ref.current) clearInterval(ref.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, running]);
}
