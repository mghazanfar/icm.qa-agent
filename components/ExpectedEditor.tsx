"use client";
import { useState } from "react";
import type { ExpectedRule } from "@/lib/expected";

const ENTITY_OPTIONS = [
  ["FSA", "FSA (ic.com, Vietnam, ...)"], ["CYSEC", "CySEC (EU)"], ["ASIC", "ASIC (AU)"], ["CMA", "CMA (Kenya)"], ["SCB", "SCB (Bahamas)"], ["*", "Any regulator"],
] as const;
const blank = (): ExpectedRule => ({ entity: "FSA", product: "*", leverage: "", instruments: "", min_deposit: "" });

export default function ExpectedEditor({ initial, updatedAt }: { initial: ExpectedRule[]; updatedAt?: string }) {
  const [rules, setRules] = useState<ExpectedRule[]>(initial);
  const [saved, setSaved] = useState(JSON.stringify(initial));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const dirty = JSON.stringify(rules) !== saved;

  const set = (i: number, patch: Partial<ExpectedRule>) => setRules((rs) => rs.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  const move = (i: number, d: -1 | 1) => setRules((rs) => {
    const j = i + d;
    if (j < 0 || j >= rs.length) return rs;
    const c = rs.slice();
    [c[i], c[j]] = [c[j], c[i]];
    return c;
  });

  async function save() {
    setBusy(true);
    setMsg(null);
    try {
      const r = await fetch("/api/expected", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ rules }) });
      const j = await r.json();
      if (j.ok) {
        setRules(j.file.rules);
        setSaved(JSON.stringify(j.file.rules));
        setMsg({ ok: true, text: "Saved. The next run uses these values." });
      } else setMsg({ ok: false, text: j.error || "Could not save." });
    } catch {
      setMsg({ ok: false, text: "Could not reach the server." });
    }
    setBusy(false);
  }

  return (
    <div className="card expected">
      <div className="expected-wrap">
        <table className="expected-table">
          <thead>
            <tr><th>#</th><th>Regulator</th><th>Product contains</th><th>Leverage</th><th>Instruments</th><th>Min. deposit</th><th aria-label="Order and delete" /></tr>
          </thead>
          <tbody>
            {rules.length === 0 && <tr><td colSpan={7} className="muted">No rules yet. Without rules the check compares each page with its sibling pages. Add a rule to set the expected figures.</td></tr>}
            {rules.map((r, i) => (
              <tr key={i}>
                <td className="muted">{i + 1}</td>
                <td>
                  <select aria-label={`Regulator of rule ${i + 1}`} value={r.entity} onChange={(e) => set(i, { entity: e.target.value })}>
                    {ENTITY_OPTIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </td>
                <td><input aria-label={`Product of rule ${i + 1}`} value={r.product} placeholder="* = all other products" onChange={(e) => set(i, { product: e.target.value })} /></td>
                <td><input aria-label={`Leverage of rule ${i + 1}`} value={r.leverage} placeholder="1:5000" onChange={(e) => set(i, { leverage: e.target.value })} /></td>
                <td><input aria-label={`Instruments of rule ${i + 1}`} value={r.instruments} placeholder="10,000+" onChange={(e) => set(i, { instruments: e.target.value })} /></td>
                <td><input aria-label={`Minimum deposit of rule ${i + 1}`} value={r.min_deposit} placeholder="blank = not checked" onChange={(e) => set(i, { min_deposit: e.target.value })} /></td>
                <td className="nowrap">
                  <button type="button" className="rowbtn" title="Move up" aria-label={`Move rule ${i + 1} up`} disabled={i === 0} onClick={() => move(i, -1)}>↑</button>
                  <button type="button" className="rowbtn" title="Move down" aria-label={`Move rule ${i + 1} down`} disabled={i === rules.length - 1} onClick={() => move(i, 1)}>↓</button>
                  <button type="button" className="rowbtn del" title="Delete rule" aria-label={`Delete rule ${i + 1}`} onClick={() => setRules((rs) => rs.filter((_, k) => k !== i))}>✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="expected-actions">
        <button type="button" onClick={() => setRules((rs) => [...rs, blank()])}>+ Add rule</button>
        <button type="button" className="primary" disabled={busy || !dirty} onClick={save}>{busy ? "Saving…" : "Save"}</button>
        {dirty && !busy && <span className="muted">Unsaved changes</span>}
        {msg && <span className={msg.ok ? "sw-ok" : "sw-err"} role="status">{msg.text}</span>}
        {!dirty && !msg && updatedAt && <span className="muted">Last saved {new Date(updatedAt).toLocaleString("en-GB", { timeZone: "Asia/Dubai" })} (Dubai time)</span>}
      </div>
    </div>
  );
}
