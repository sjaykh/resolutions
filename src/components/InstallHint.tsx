"use client";
import { useState } from "react";

/** iPhone has no install prompt, so explain the manual route once. Android shows its own prompt. */
export function InstallHint() {
  // Rendered in the browser only (see ClientOnly), so reading the device here is safe.
  const [show, setShow] = useState(() => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const installed = window.matchMedia("(display-mode: standalone)").matches;
    let dismissed = false;
    try { dismissed = localStorage.getItem("install-hint") === "off"; } catch {}
    return ios && !installed && !dismissed;
  });
  if (!show) return null;
  return (
    <div className="fixed bottom-[84px] left-1/2 flex w-[calc(100%-40px)] max-w-[390px] -translate-x-1/2 items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm">
      <span>Add to your home screen: tap Share, then “Add to Home Screen”.</span>
      <button
        className="min-h-11 px-2 text-mute"
        onClick={() => { try { localStorage.setItem("install-hint", "off"); } catch {} setShow(false); }}
      >
        Close
      </button>
    </div>
  );
}
