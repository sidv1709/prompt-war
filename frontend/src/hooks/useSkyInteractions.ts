import { useCallback, useEffect, useRef, useState } from "react";

interface SkySize {
  width: number;
  height: number;
}

interface UseSkyInteractionsOptions {
  initialSize: SkySize;
  insideSelector: string;
}

export function useSkyInteractions({
  initialSize,
  insideSelector,
}: UseSkyInteractionsOptions) {
  const skyRef = useRef<HTMLDivElement | null>(null);
  const [skySize, setSkySize] = useState<SkySize>(initialSize);

  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [tappedId, setTappedId] = useState<string | null>(null);

  const isKeyboardNavRef = useRef(false);
  const lastPointerTypeRef = useRef("mouse");
  const tapTimerRef = useRef<number | null>(null);

  const clearTapTimer = useCallback(() => {
    if (tapTimerRef.current !== null) {
      window.clearTimeout(tapTimerRef.current);
      tapTimerRef.current = null;
    }
  }, []);

  const dismissTooltips = useCallback(() => {
    clearTapTimer();
    setHoveredId(null);
    setFocusedId(null);
    setTappedId(null);
  }, [clearTapTimer]);

  const showTempTapTooltip = useCallback(
    (id: string) => {
      clearTapTimer();
      setTappedId(id);
      tapTimerRef.current = window.setTimeout(() => {
        setTappedId((prev) => (prev === id ? null : prev));
        tapTimerRef.current = null;
      }, 2800);
    },
    [clearTapTimer]
  );

  // Measure open sky container without triggering redundant state updates
  useEffect(() => {
    const el = skyRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 100 && rect.height > 100) {
        const nextW = Math.round(rect.width);
        const nextH = Math.round(rect.height);
        setSkySize((prev) =>
          prev.width === nextW && prev.height === nextH
            ? prev
            : { width: nextW, height: nextH }
        );
      }
    };

    updateSize();

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener("resize", updateSize);
    return () => window.removeEventListener("resize", updateSize);
  }, []);

  // Track keyboard vs pointer modality and Escape dismissal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === "Tab" ||
        e.key === "ArrowUp" ||
        e.key === "ArrowDown" ||
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight"
      ) {
        isKeyboardNavRef.current = true;
      }
      if (e.key === "Escape") {
        dismissTooltips();
      }
    };
    const onPointerDown = () => {
      isKeyboardNavRef.current = false;
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("pointerdown", onPointerDown, true);
    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("pointerdown", onPointerDown, true);
      clearTapTimer();
    };
  }, [clearTapTimer, dismissTooltips]);

  // Dismiss active tooltip on outside pointer clicks/taps
  useEffect(() => {
    if (!hoveredId && !focusedId && !tappedId) return;

    const onOutsidePointer = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || !target.closest(insideSelector)) {
        dismissTooltips();
      }
    };

    window.addEventListener("pointerdown", onOutsidePointer, true);
    return () => {
      window.removeEventListener("pointerdown", onOutsidePointer, true);
    };
  }, [hoveredId, focusedId, tappedId, insideSelector, dismissTooltips]);

  return {
    skyRef,
    skySize,
    hoveredId,
    setHoveredId,
    focusedId,
    setFocusedId,
    tappedId,
    activeTooltipId: hoveredId ?? focusedId ?? tappedId,
    isKeyboardNavRef,
    lastPointerTypeRef,
    dismissTooltips,
    showTempTapTooltip,
  };
}
