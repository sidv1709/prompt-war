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

  // Measure open sky container without forcing layout reflows on every ResizeObserver tick
  useEffect(() => {
    const el = skyRef.current;
    if (!el) return;

    let rafId: number | null = null;

    const applySize = (rawWidth: number, rawHeight: number) => {
      if (rawWidth > 100 && rawHeight > 100) {
        const nextW = Math.round(rawWidth);
        const nextH = Math.round(rawHeight);
        setSkySize((prev) =>
          prev.width === nextW && prev.height === nextH
            ? prev
            : { width: nextW, height: nextH }
        );
      }
    };

    const scheduleUpdate = (rawWidth: number, rawHeight: number) => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      rafId = window.requestAnimationFrame(() => {
        rafId = null;
        applySize(rawWidth, rawHeight);
      });
    };

    const initialRect = el.getBoundingClientRect();
    applySize(initialRect.width, initialRect.height);

    if (typeof ResizeObserver !== "undefined") {
      const observer = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (!entry) return;
        scheduleUpdate(entry.contentRect.width, entry.contentRect.height);
      });
      observer.observe(el);
      return () => {
        observer.disconnect();
        if (rafId !== null) {
          window.cancelAnimationFrame(rafId);
        }
      };
    }

    const onResize = () => {
      const rect = el.getBoundingClientRect();
      scheduleUpdate(rect.width, rect.height);
    };
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("resize", onResize);
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
    };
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
