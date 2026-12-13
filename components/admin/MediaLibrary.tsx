"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { prepareBrowserCover } from "@/lib/media/prepare-browser-cover";

type Media = { id: string; url: string; caption: string | null; credit: string | null; license: string | null; sourceUrl: string | null };
const input = "w-full rounded-md border border-white/25 bg-black/20 px-3 py-2";
const button = "rounded-md border border-white/25 px-3 py-2 disabled:opacity-50";

function MetadataFields({ item }: {item?: Media}) {
  return <div className="grid gap-3 sm:grid-cols-2">
    <label className="grid min-w-0 gap-1 text-sm">Podpis<input className={input} name="caption" defaultValue={item?.caption ?? ""}/></label>
    <label className="grid min-w-0 gap-1 text-sm">Autor<input className={input} name="credit" defaultValue={item?.credit ?? ""}/></label>
    <label className="grid min-w-0 gap-1 text-sm">Licencja<input className={input} name="license" defaultValue={item?.license ?? ""}/></label>
    <label className="grid min-w-0 gap-1 text-sm">Adres źródła<input className={input} name="sourceUrl" type="url" defaultValue={item?.sourceUrl ?? ""}/></label>
  </div>;
}

export default function MediaLibrary({ items, canUpload }: { items: Media[]; canUpload: boolean }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>, id?: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setPending(true);
    setMessage("");
    try {
      if (!id) {
        const file = data.get("file");
        if (!(file instanceof File)) throw new Error("Wybierz zdjęcie.");
        data.set("file", await prepareBrowserCover(file));
      }
      const response = id
        ? await fetch("/api/admin/media", {method:"PATCH", headers:{"content-type":"application/json"}, body:JSON.stringify({id, ...Object.fromEntries(data)})})
        : await fetch("/api/admin/cover-upload", {method:"POST", body:data});
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.error?.message ?? "Nie udało się zapisać obrazu.");
      if (!id) form.reset();
      setMessage(id ? "Zapisano dane zdjęcia." : "Dodano zdjęcie do biblioteki.");
      router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Wystąpił błąd."); }
    finally { setPending(false); }
  }

  return <div className="space-y-5">
    {canUpload && <form onSubmit={submit} className="space-y-3 rounded-lg border border-white/15 p-4">
      <label className="grid gap-2">Wybierz zdjęcie<input name="file" type="file" required accept="image/jpeg,image/png,image/webp,image/gif"/></label>
      <MetadataFields/>
      <button className={button} disabled={pending}>Prześlij do biblioteki</button>
    </form>}
    <p role="status">{message}</p>
    {!items.length && <p>Biblioteka jest pusta.</p>}
    <ul className="grid gap-4 xl:grid-cols-2">{items.map(item => <li key={item.id} className="space-y-3 border border-white/15 p-3">
      {/* eslint-disable-next-line @next/next/no-img-element -- CMS previews already use compressed assets */}
      <img src={item.url} alt={item.caption ?? "Zdjęcie w bibliotece"} className="h-40 w-full object-contain" loading="lazy"/>
      <div className="flex flex-wrap gap-3">
        <a href={item.url} className="underline" target="_blank" rel="noreferrer">Otwórz obraz</a>
        <button type="button" className="underline" onClick={async () => {
          try { await navigator.clipboard.writeText(item.url); setMessage("Skopiowano adres zdjęcia."); }
          catch { setMessage("Otwórz obraz, aby skopiować jego adres."); }
        }}>Kopiuj adres</button>
      </div>
      {canUpload && <form className="space-y-3" onSubmit={event => void submit(event, item.id)}>
        <MetadataFields item={item}/>
        <button className={button} disabled={pending}>Zapisz dane zdjęcia</button>
      </form>}
    </li>)}</ul>
  </div>;
}
