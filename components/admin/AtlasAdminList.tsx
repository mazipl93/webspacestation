"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { ATLAS_CATEGORIES, type AtlasCategory } from "@/lib/atlas/editorial";

const statusNames = { DRAFT: "Szkic", REVIEW: "Do sprawdzenia", PUBLISHED: "Opublikowano" };

type AtlasRow = {
  id: string;
  name: string;
  category: string;
  status: keyof typeof statusNames;
  version: number;
};

export default function AtlasAdminList({ entries, canBulkPublish }: {
  entries: AtlasRow[];
  canBulkPublish: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const [published, setPublished] = useState<Set<string>>(() => new Set());
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const remaining = entries.filter(entry => !published.has(entry.id));
  const checked = remaining.filter(entry => selected.has(entry.id));

  function toggle(id: string) {
    setSelected(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function publish() {
    if (busy || !checked.length) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/atlas/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ selected: checked.map(({ id, version }) => ({ id, version })) }),
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.data?.published !== checked.length) {
        setError(response.status === 403 ? "Publikować może redaktor lub administrator." :
          result?.error?.message ?? "Nie udało się potwierdzić publikacji. Odśwież listę.");
        if (response.status === 409) {
          setSelected(new Set());
          router.refresh();
        }
        return;
      }
      setPublished(current => new Set([...current, ...checked.map(entry => entry.id)]));
      setSelected(new Set());
      setMessage(checked.length === 1 ? "Opublikowano jedną kartę." : `Opublikowano karty (${checked.length}).`);
      router.refresh();
    } catch {
      setError("Połączenie zostało przerwane. Odśwież listę, aby sprawdzić, czy karty zostały opublikowane.");
    } finally {
      setBusy(false);
    }
  }

  return <>
    {canBulkPublish && remaining.length > 0 && <div className="cms-atlas-toolbar">
      <label className="cms-atlas-select">
        <input type="checkbox" checked={checked.length === remaining.length} disabled={busy}
          onChange={event => setSelected(new Set(event.target.checked ? remaining.map(entry => entry.id) : []))} />
        <span>Zaznacz wszystkie na stronie</span>
      </label>
      <span className="text-sm text-text-secondary" aria-live="polite">Zaznaczono {checked.length}</span>
      <button type="button" className="cms-create-link cms-atlas-publish" disabled={busy || !checked.length} onClick={publish}>
        <Upload size={17} aria-hidden /> {busy ? "Publikowanie…" : "Opublikuj zaznaczone"}
      </button>
    </div>}
    {error && <p role="alert" className="cms-atlas-batch-error">{error}</p>}
    {message && <p role="status" className="cms-atlas-batch-success">{message}</p>}
    {remaining.length ? <ul className="cms-atlas-list" aria-busy={busy}>
      {remaining.map(entry => (
        <li key={entry.id} className="cms-atlas-card" data-selected={selected.has(entry.id)}>
          {canBulkPublish && <label className="cms-atlas-pick">
            <input type="checkbox" aria-label={`Zaznacz kartę ${entry.name}`} checked={selected.has(entry.id)}
              disabled={busy} onChange={() => toggle(entry.id)} />
          </label>}
          <Link className="cms-atlas-link" href={`/admin/atlas/${entry.id}`}>
            <span className="cms-atlas-card-heading">{entry.name}<small>{ATLAS_CATEGORIES[entry.category as AtlasCategory]}</small></span>
            <span className="cms-atlas-status" data-cms-status={entry.status}>{statusNames[entry.status]}</span>
            <ArrowRight size={17} aria-hidden />
          </Link>
        </li>
      ))}
    </ul> : <p className="text-text-secondary">W tej zakładce nie ma kart.</p>}
  </>;
}
