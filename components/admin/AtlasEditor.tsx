"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import CoverImageUploader from "@/components/admin/CoverImageUploader";
import { ATLAS_CATEGORIES, ATLAS_LEVELS, ATLAS_REGIONS, type AtlasDraft, type AtlasOperation } from "@/lib/atlas/editorial";

import { atlasRegion } from "@/lib/atlas/regions";
import {effectiveObservation,effectiveCrop} from "@/lib/atlas/observation-defaults";
import {atlasHeroPreviewUrl} from "@/lib/atlas/hero-image";
import {ObservationFields,HeroCropFields} from "./AtlasObservationFields";
import type {AtlasObservationConfig,HeroCrop} from "@/lib/atlas/observation-config";

const inputClass = "w-full rounded-md border border-white/25 bg-black/20 px-3 py-2";
const actionClass = "rounded-md border border-white/25 px-4 py-2 disabled:opacity-50";
const labelClass = "grid min-w-0 gap-1 text-sm";

type History = { number: number; operation: string; date: string };
type Props = { initial?: AtlasDraft; id?: string; version?: number; status?: string; mayPublish?: boolean; readonly?: boolean; history?: History[] };

const operations = { DRAFT: "Szkic", REVIEW: "Do sprawdzenia", PUBLISH: "Publikacja", RESTORE: "Przywrócono jako szkic" };

export default function AtlasEditor({ initial, id, version, status, mayPublish, readonly, history = [] }: Props) {
  const router = useRouter();
  const [observation,setObservation]=useState<AtlasObservationConfig>(()=>effectiveObservation(initial??{slug:""}));
  const [heroCrop,setHeroCrop]=useState<HeroCrop>(()=>effectiveCrop(initial??{slug:""}));
  const [observationTouched,setObservationTouched]=useState(false);
  const [cropTouched,setCropTouched]=useState(false);
  const [imageUrl, setImageUrl] = useState(initial?.image?.url ?? "");
  const [chapterRows, setChapterRows] = useState(() => (initial?.chapters ?? []).map((_, index) => index));
  const [chapterImages, setChapterImages] = useState<Record<number, string>>(() => Object.fromEntries((initial?.chapters ?? []).map((chapter, i) => [i, chapter.image?.url ?? ""])));
  const [sourceRows, setSourceRows] = useState(() => (initial?.sources ?? []).map((_, index) => index));
  const [measurementRows, setMeasurementRows] = useState(() => (initial?.measurements ?? []).map((_, index) => index));
  const nextRow = useRef(100);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function save(operation: AtlasOperation, draft?: unknown, restoreNumber?: number) {
    setBusy(true);
    setMessage("");
    try {
      const response = await fetch("/api/admin/atlas", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, version, operation, draft, restoreNumber }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.message ?? "Nie udało się zapisać.");
      if (!id) router.replace(`/admin/atlas/${result.data.id}`);
      router.refresh();
      setMessage(operation === "PUBLISH" ? "Opublikowano kartę." : "Zapisano kartę.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Nie udało się zapisać.");
    } finally { setBusy(false); }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const button = (event.nativeEvent as SubmitEvent).submitter;
    const operation = button?.getAttribute("value") as AtlasOperation | null;
    const get = (key: string) => String(data.get(key) ?? "").trim();
    const num = (key: string) => get(key) ? Number(get(key)) : null;
    const draft = {
      ...(observationTouched||initial?.observation!==undefined?{observation}:{}),
      ...(cropTouched||initial?.heroCrop!==undefined?{heroCrop}:{}),
      name: get("name"), slug: get("slug") || initial?.slug, category: get("category") || initial?.category,
      region: get("region"), level: get("level"), catalogueKey: get("catalogueKey"), summary: get("summary"), body: get("body"),
      aliases: get("aliases").split("\n").map(line => line.trim()).filter(Boolean),
      sources: sourceRows.map(row => ({label: get(`sourceLabel${row}`), url: get(`sourceUrl${row}`)})).filter(item => item.label || item.url),
      image: imageUrl.trim() ? {url: imageUrl.trim(), credit: get("imageCredit"), license: get("imageLicense"), sourceUrl: get("imageSource"), caption: get("imageCaption")} : null,
      chapters: chapterRows.map(row => ({ title: get(`chapterTitle${row}`), body: get(`chapterBody${row}`), image: chapterImages[row]?.trim() ? {url:chapterImages[row].trim(),credit:get(`chapterCredit${row}`),license:get(`chapterLicense${row}`),sourceUrl:get(`chapterSource${row}`),caption:get(`chapterCaption${row}`)} : null })).filter(row => row.title || row.body || row.image),
      measurements: measurementRows.map(row => ({
        parameter: get(`parameter${row}`), value: num(`value${row}`), unit: get(`unit${row}`),
        uncertaintyLow: num(`uncertaintyLow${row}`), uncertaintyHigh: num(`uncertaintyHigh${row}`),
        sourceUrl: get(`measurementUrl${row}`), qualification: get(`qualification${row}`),
      })).filter(row => Object.values(row).some(value => value !== null && value !== "")),
    };
    void save(operation ?? "DRAFT", draft);
  }

  return <section className="cms-atlas-editor mx-auto max-w-5xl space-y-5">
    <Link href="/admin/atlas" className="text-sm underline">Wróć do Atlasu</Link>
    <h1 className="text-3xl font-semibold">{initial ? initial.name : "Nowy obiekt Atlasu"}</h1>
    <form onSubmit={submit} className="space-y-5">
      <fieldset disabled={busy || readonly} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>Nazwa<input className={inputClass} name="name" defaultValue={initial?.name} required maxLength={150}/></label>
          <label className={labelClass}>Adres obiektu<input className={inputClass} name="slug" defaultValue={initial?.slug} required readOnly={Boolean(id)} placeholder="np. andromeda" pattern="[a-z0-9]+(?:-[a-z0-9]+)*"/></label>
          <label className={labelClass}>Kategoria<select className={inputClass} name="category" disabled={Boolean(id)} defaultValue={initial?.category}>
            {Object.entries(ATLAS_CATEGORIES).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>
          <label className={labelClass}>Dział Atlasu<select className={inputClass} name="region" defaultValue={initial ? atlasRegion(initial) ?? "" : ""}>
            <option value="">Automatyczny / nieprzypisany</option>{Object.entries(ATLAS_REGIONS).map(([v,l])=><option key={v} value={v}>{l}</option>)}
          </select></label>
          <label className={labelClass}>Poziom karty<select className={inputClass} name="level" defaultValue={initial?.level}>
            {Object.entries(ATLAS_LEVELS).map(([value,label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>
          <label className={labelClass}>Identyfikator katalogowy<input className={inputClass} name="catalogueKey" defaultValue={initial?.catalogueKey ?? ""} placeholder="np. simbad:m 31"/></label>
          <label className={labelClass}>Inne nazwy, po jednej na wiersz<textarea className={inputClass} name="aliases" defaultValue={initial?.aliases.join("\n")}/></label>
        </div>
        <ObservationFields value={observation} slug={initial?.slug} onChange={v=>{setObservation(v);setObservationTouched(true)}}/>
        <label className={labelClass}>Krótki opis<textarea className={inputClass} rows={3} name="summary" defaultValue={initial?.summary} maxLength={1200}/></label>
        <label className={labelClass}>Opracowanie<textarea className={inputClass} rows={8} name="body" defaultValue={initial?.body}/></label>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Zdjęcie obiektu</h2>
          <CoverImageUploader articleId={id ?? null} coverUrl={imageUrl} onCoverUrl={setImageUrl} disabled={busy || readonly}/>
          <label className={labelClass}>Adres zdjęcia<input className={inputClass} type="url" value={imageUrl} onChange={event => setImageUrl(event.target.value)}/></label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className={labelClass}>Autor<input className={inputClass} name="imageCredit" defaultValue={initial?.image?.credit}/></label>
            <label className={labelClass}>Licencja<input className={inputClass} name="imageLicense" defaultValue={initial?.image?.license}/></label>
            <label className={labelClass}>Strona źródłowa<input className={inputClass} type="url" name="imageSource" defaultValue={initial?.image?.sourceUrl}/></label>
          </div>
          <label className={labelClass}>Podpis zdjęcia<textarea className={inputClass} name="imageCaption" rows={2} defaultValue={initial?.image?.caption}/></label>
          <HeroCropFields value={heroCrop} url={atlasHeroPreviewUrl(initial?.slug??"",imageUrl)} onChange={v=>{setHeroCrop(v);setCropTouched(true)}}/>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Rozdziały i ilustracje</h2>
          <p className="text-sm text-text-secondary">Rozdziały zastępują dotychczasowe opracowanie w widoku publicznym. Każdy może mieć osobne zdjęcie.</p>
          {chapterRows.map((row,index) => <div key={row} className="grid gap-3 border border-white/15 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><strong>Rozdział {index+1}</strong><div className="flex gap-2">
              <button type="button" className={actionClass} disabled={index===0} onClick={()=>setChapterRows(rows=>{const next=[...rows];[next[index-1],next[index]]=[next[index],next[index-1]];return next;})}>W górę</button>
              <button type="button" className={actionClass} disabled={index===chapterRows.length-1} onClick={()=>setChapterRows(rows=>{const next=[...rows];[next[index],next[index+1]]=[next[index+1],next[index]];return next;})}>W dół</button>
              <button type="button" className={actionClass} onClick={()=>setChapterRows(rows=>rows.filter(id=>id!==row))}>Usuń</button></div></div>
            <label className={labelClass}>Tytuł<input className={inputClass} name={`chapterTitle${row}`} defaultValue={initial?.chapters?.[row]?.title} maxLength={180}/></label>
            <label className={labelClass}>Treść<textarea className={inputClass} rows={8} name={`chapterBody${row}`} defaultValue={initial?.chapters?.[row]?.body} maxLength={15000}/></label>
            <CoverImageUploader articleId={id ?? null} coverUrl={chapterImages[row] ?? ""} onCoverUrl={url=>setChapterImages(images=>({...images,[row]:url}))} disabled={busy || readonly}/>
            <label className={labelClass}>Adres zdjęcia<input className={inputClass} type="url" value={chapterImages[row] ?? ""} onChange={event=>setChapterImages(images=>({...images,[row]:event.target.value}))}/></label>
            {([["Credit","Autor","credit"],["License","Licencja","license"],["Source","Strona źródłowa","sourceUrl"],["Caption","Podpis","caption"]] as const).map(([field,label,key])=><label key={field} className={labelClass}>{label}<input className={inputClass} name={`chapter${field}${row}`} defaultValue={initial?.chapters?.[row]?.image?.[key]}/></label>)}
          </div>)}
          <button type="button" className={actionClass} disabled={chapterRows.length>=24} onClick={()=>{const row=nextRow.current++;setChapterRows(rows=>[...rows,row]);}}>Dodaj rozdział</button>
        </section><section className="space-y-3">
          <h2 className="text-xl font-semibold">Źródła naukowe</h2>
          {sourceRows.map(row => <div key={row} className="grid items-end gap-3 sm:grid-cols-[1fr_2fr_auto]">
            <label className={labelClass}>Nazwa źródła<input className={inputClass} name={`sourceLabel${row}`} defaultValue={initial?.sources[row]?.label}/></label>
            <label className={labelClass}>Adres źródła<input className={inputClass} type="url" name={`sourceUrl${row}`} defaultValue={initial?.sources[row]?.url}/></label>
            <button type="button" className={actionClass} onClick={() => setSourceRows(rows => rows.filter(id => id !== row))}>Usuń źródło</button>
          </div>)}
          <button type="button" className={actionClass} onClick={() => { const row = nextRow.current++; setSourceRows(rows => [...rows, row]); }}>Dodaj źródło</button>
        </section>
        <section className="space-y-3">
          <h2 className="text-xl font-semibold">Parametry</h2>
          <p className="text-sm text-text-secondary">Puste pole wartości oznacza „nie ustalono”. Dla każdej liczby dodaj jednostkę i źródło.</p>
          {measurementRows.map(row => {
            const item = initial?.measurements[row];
            return <div key={row} className="grid gap-3 border border-white/15 p-3 sm:grid-cols-3">
              {([
                ["parameter","Parametr","text",item?.parameter], ["value","Wartość","number",item?.value],
                ["unit","Jednostka","text",item?.unit], ["uncertaintyLow","Niepewność −","number",item?.uncertaintyLow],
                ["uncertaintyHigh","Niepewność +","number",item?.uncertaintyHigh], ["measurementUrl","Adres źródła","url",item?.sourceUrl],
                ["qualification","Uwagi", "text",item?.qualification],
              ] as const).map(([field,label,type,value]) => <label key={field} className={labelClass}>{label}<input className={inputClass} name={`${field}${row}`} type={type} step={type === "number" ? "any" : undefined} defaultValue={value ?? ""}/></label>)}
              <button type="button" className={actionClass} onClick={() => setMeasurementRows(rows => rows.filter(id => id !== row))}>Usuń parametr</button>
            </div>;
          })}
          <button type="button" className={actionClass} onClick={() => { const row = nextRow.current++; setMeasurementRows(rows => [...rows, row]); }}>Dodaj parametr</button>
        </section>
        <div className="flex flex-wrap gap-3">
          <button type="submit" className={actionClass} value="DRAFT">Zapisz szkic</button>
          <button type="submit" className={actionClass} value="REVIEW">Przekaż do sprawdzenia</button>
          {status === "REVIEW" && mayPublish && <button className="rounded-md bg-accent-blue px-4 py-2 text-white" type="submit" value="PUBLISH">Opublikuj</button>}
        </div>
      </fieldset>
      <p role="status">{message}</p>
    </form>
    {history.length > 0 && <section>
      <h2 className="mb-2 text-xl font-semibold">Historia zmian</h2>
      <ul className="divide-y divide-white/15">
        {history.map(item => <li key={item.number} className="flex flex-wrap items-center justify-between gap-2 py-2">
          <span>Wersja {item.number} · {operations[item.operation as AtlasOperation]} · {new Intl.DateTimeFormat("pl-PL", {dateStyle:"medium", timeZone:"Europe/Warsaw"}).format(new Date(item.date))}</span>
          {item.number !== version && !readonly && <button type="button" disabled={busy} className={actionClass} onClick={() => void save("RESTORE", undefined, item.number)}>Przywróć jako szkic</button>}
        </li>)}
      </ul>
    </section>}
  </section>;
}
