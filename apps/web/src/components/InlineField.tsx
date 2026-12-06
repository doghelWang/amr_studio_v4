/** A small input that commits on blur or Enter and shows why a value was rejected. */
import { useEffect, useState } from 'react';
import type { Scalar } from '@amr/core';

/** A text/number input that commits on blur or Enter; a rejected value is shown and the field resets. */
export function InlineField({ value, label, onCommit, numeric = false, unit }: {
  value: Scalar; label: string; onCommit: (v: Scalar) => string | null; numeric?: boolean; unit?: string;
}) {
  const [draft, setDraft] = useState(String(value));
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { setDraft(String(value)); setError(null); }, [value]);
  const commit = () => {
    if (draft === String(value)) return setError(null);
    const v: Scalar = numeric ? Number(draft) : draft;
    if (numeric && (draft.trim() === '' || !Number.isFinite(v as number))) { setDraft(String(value)); return; }
    const err = onCommit(v);
    setError(err);
    if (err) setDraft(String(value));
  };
  return (
    <span className={`inline${error ? ' bad' : ''}`}>
      <input
        type="text" inputMode={numeric ? 'decimal' : 'text'} className={numeric ? 'num' : ''} value={draft} aria-label={label}
        onChange={(e) => setDraft(e.target.value)} onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') { setDraft(String(value)); setError(null); } }}
      />
      {unit && <span className="unit">{unit}</span>}
      {error && <small className="note">{error}</small>}
    </span>
  );
}
