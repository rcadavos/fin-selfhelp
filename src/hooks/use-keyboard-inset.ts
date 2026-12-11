"use client";

import { useCallback, useEffect, useState, type ForwardedRef, type RefCallback } from "react";

/**
 * Keeps a bottom sheet above the on-screen keyboard. Returns the ref to put on the
 * sheet; pass the component's own forwarded ref in and it is set as well.
 *
 * Safari on iPhone, and Chrome on Android by default, open the keyboard over the
 * page without shrinking it, so a sheet pinned to `bottom: 0` stays behind the
 * keyboard and the field being typed in goes out of sight. The visual viewport is
 * the part of the page still showing; everything below it is keyboard.
 *
 * While a keyboard is open, two CSS variables are set on the sheet, and removed when
 * it closes, so the classes that read them fall back to their usual values:
 * - `--keyboard-inset`: how far the keyboard reaches up from the bottom of the screen.
 * - `--visual-viewport-height`: the height of the page still showing above it.
 *
 * The variables are written straight onto the element, so the keyboard opening and
 * closing re-renders nothing, and only a sheet that is open listens.
 */
export function useKeyboardInset<T extends HTMLElement>(forwardedRef?: ForwardedRef<T>): RefCallback<T> {
  const [sheet, setSheet] = useState<T | null>(null);

  useEffect(() => {
    const viewport = window.visualViewport;
    if (!sheet || !viewport) return;

    let keyboardOpen = false;
    let frame = 0;

    const clear = () => {
      sheet.style.removeProperty("--keyboard-inset");
      sheet.style.removeProperty("--visual-viewport-height");
    };

    const update = () => {
      // Pinch zoom shrinks the visual viewport too, and that is no keyboard.
      const zoomed = Math.abs(viewport.scale - 1) > 0.01;
      const inset = Math.round(window.innerHeight - viewport.height - viewport.offsetTop);
      const open = !zoomed && inset > 0;

      if (open) {
        sheet.style.setProperty("--keyboard-inset", `${inset}px`);
        sheet.style.setProperty("--visual-viewport-height", `${Math.floor(viewport.height)}px`);
      } else {
        clear();
      }

      if (open && !keyboardOpen) {
        // The sheet just got shorter: once it has moved, bring the field being typed
        // in back into view inside it.
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(() => {
          const field = document.activeElement;
          if (field instanceof HTMLElement && sheet.contains(field)) {
            field.scrollIntoView({ block: "nearest" });
          }
        });
      }
      keyboardOpen = open;
    };

    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    return () => {
      cancelAnimationFrame(frame);
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      clear();
    };
  }, [sheet]);

  return useCallback(
    (node: T | null) => {
      setSheet(node);
      if (typeof forwardedRef === "function") forwardedRef(node);
      else if (forwardedRef) forwardedRef.current = node;
    },
    [forwardedRef],
  );
}
