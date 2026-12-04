"use client";
import { useEffect, useRef, useState } from "react";

import { splitUrls } from "@/lib/linkify";

async function copy(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value);
    return true;
  } catch {
    try {
      const ta = document.createElement("textarea");
      ta.value = value;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}

export function UrlChip({ text, url }: { text: string; url: string }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<"yes" | "no" | null>(null);
  const box = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const away = (e: MouseEvent) => { if (box.current && !box.current.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", away); document.removeEventListener("keydown", esc); };
  }, [open]);

  return (
    <span className="urlchip-wrap" ref={box}>
      <button type="button" className="urlchip" aria-haspopup="menu" aria-expanded={open} title="Open or copy this link"
        onClick={(e) => { e.stopPropagation(); setCopied(null); setOpen((o) => !o); }}>{text}</button>
      {open && (
        <span className="urlmenu" role="menu" onClick={(e) => e.stopPropagation()}>
          <button type="button" role="menuitem" onClick={() => { window.open(url, "_blank", "noopener,noreferrer"); setOpen(false); }}>Open in new tab ↗</button>
          <button type="button" role="menuitem" onClick={async () => { setCopied((await copy(url)) ? "yes" : "no"); setTimeout(() => setOpen(false), 700); }}>
            {copied === "yes" ? "Copied ✓" : copied === "no" ? "Could not copy" : "Copy link"}
          </button>
        </span>
      )}
    </span>
  );
}

/** Renders text with its web addresses as clickable chips. */
export default function LinkText({ text }: { text?: string | null }) {
  if (!text) return null;
  return <>{splitUrls(text).map((p, i) => (p.url ? <UrlChip key={i} text={p.text} url={p.url} /> : <span key={i}>{p.text}</span>))}</>;
}
