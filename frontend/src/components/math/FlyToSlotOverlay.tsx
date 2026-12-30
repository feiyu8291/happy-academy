import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

export interface FlySlotState<T> {
  payload: T;
  x: number;
  y: number;
  landed: boolean;
}

/**
 * Shared fly-into-target-slot animation hook used by compare, puzzle, period, and arithmetic fill games.
 */
export function useFlyToSlot<T>() {
  const [flyState, setFlyState] = useState<FlySlotState<T> | null>(null);
  const timerRef = useRef<number | null>(null);

  const resetFly = useCallback(() => {
    if (timerRef.current) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    setFlyState(null);
  }, []);

  useEffect(() => resetFly, [resetFly]);

  const triggerFly = useCallback(
    (
      payload: T,
      sourceEl: Element | null,
      targetEl: Element | null,
      durationMs = 850,
      onLanded?: () => void
    ) => {
      if (!sourceEl || !targetEl) {
        onLanded?.();
        return;
      }
      resetFly();
      const srcRect = sourceEl.getBoundingClientRect();
      const dstRect = targetEl.getBoundingClientRect();
      const fromX = srcRect.left + srcRect.width / 2;
      const fromY = srcRect.top + srcRect.height / 2;
      const toX = dstRect.left + dstRect.width / 2;
      const toY = dstRect.top + dstRect.height / 2;

      setFlyState({ payload, x: fromX, y: fromY, landed: false });
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          setFlyState((prev) => (prev ? { ...prev, x: toX, y: toY, landed: true } : null));
        });
      });
      timerRef.current = window.setTimeout(() => {
        setFlyState(null);
        timerRef.current = null;
        onLanded?.();
      }, durationMs);
    },
    [resetFly]
  );

  return { flyState, triggerFly, resetFly };
}

export function FlyToSlotOverlay<T>({
  flyState,
  durationMs = 850,
  landedScale = 1.15,
  children,
}: {
  flyState: FlySlotState<T> | null;
  durationMs?: number;
  landedScale?: number;
  children: (payload: T, landed: boolean) => ReactNode;
}) {
  if (!flyState) return null;
  return (
    <div
      className="fixed z-50 pointer-events-none ease-in-out transition-all"
      style={{
        left: flyState.x,
        top: flyState.y,
        transitionDuration: `${durationMs}ms`,
        transform: `translate(-50%, -50%) scale(${flyState.landed ? landedScale : 1})`,
      }}
    >
      {children(flyState.payload, flyState.landed)}
    </div>
  );
}
