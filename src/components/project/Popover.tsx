"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";

/**
 * Renders its children in a portal at document.body with fixed positioning
 * anchored below `anchorRef`. This escapes any `overflow`/clipping ancestor
 * (e.g. the table's horizontal-scroll container) so the menu is never cut off.
 * It repositions on scroll/resize so it stays glued to its anchor.
 */
export function Popover({
  anchorRef,
  onClose,
  children,
  minWidth = 176,
}: {
  anchorRef: RefObject<HTMLElement | null>;
  onClose: () => void;
  children: ReactNode;
  minWidth?: number;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);

  const reposition = useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const menuWidth = Math.max(minWidth, rect.width);
    const menuHeight = menuRef.current?.offsetHeight ?? 240;

    // Prefer opening downward; flip up if it would overflow the viewport bottom.
    let top = rect.bottom + 4;
    if (top + menuHeight > window.innerHeight - 8) {
      top = Math.max(8, rect.top - menuHeight - 4);
    }
    let left = rect.left;
    if (left + menuWidth > window.innerWidth - 8) {
      left = Math.max(8, window.innerWidth - menuWidth - 8);
    }
    setPos({ top, left });
  }, [anchorRef, minWidth]);

  useLayoutEffect(() => {
    reposition();
  }, [reposition]);

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    // Keep the menu glued to its anchor as the page/containers scroll.
    window.addEventListener("scroll", reposition, true);
    window.addEventListener("resize", reposition);
    document.addEventListener("keydown", handleKey);
    return () => {
      window.removeEventListener("scroll", reposition, true);
      window.removeEventListener("resize", reposition);
      document.removeEventListener("keydown", handleKey);
    };
  }, [reposition, onClose]);

  return createPortal(
    <>
      <div className="fixed inset-0 z-60" onClick={onClose} />
      <div
        ref={menuRef}
        className="fixed z-70 max-h-80 overflow-y-auto rounded-lg border border-neutral-200 bg-white p-1 shadow-lg"
        style={{
          top: pos?.top ?? -9999,
          left: pos?.left ?? -9999,
          minWidth,
          visibility: pos ? "visible" : "hidden",
        }}
      >
        {children}
      </div>
    </>,
    document.body
  );
}
