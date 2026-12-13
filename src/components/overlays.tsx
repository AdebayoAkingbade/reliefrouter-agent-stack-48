"use client";

import { X } from "lucide-react";
import { useEffect, type ReactNode } from "react";

function useEscape(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
}

export function Drawer({ open, onClose, title, kicker, children }: { open: boolean; onClose: () => void; title: string; kicker: string; children: ReactNode }) {
  useEscape(open, onClose);
  if (!open) return null;
  return <div className="overlay" onClick={onClose}>
    <aside className="drawer" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
      <header className="overlay-head"><div><div className="section-kicker">{kicker}</div><h2>{title}</h2></div><button type="button" className="overlay-close" onClick={onClose} aria-label="Close" autoFocus><X size={16} /></button></header>
      <div className="overlay-body">{children}</div>
    </aside>
  </div>;
}

export function Modal({ open, onClose, title, kicker, children, footer }: { open: boolean; onClose: () => void; title: string; kicker: string; children: ReactNode; footer: ReactNode }) {
  useEscape(open, onClose);
  if (!open) return null;
  return <div className="overlay overlay-center" onClick={onClose}>
    <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
      <header className="overlay-head"><div><div className="section-kicker">{kicker}</div><h2>{title}</h2></div><button type="button" className="overlay-close" onClick={onClose} aria-label="Close" autoFocus><X size={16} /></button></header>
      <div className="overlay-body">{children}</div>
      <footer className="overlay-foot">{footer}</footer>
    </div>
  </div>;
}
