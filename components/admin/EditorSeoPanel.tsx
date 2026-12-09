"use client";

import { useState } from "react";
import { atlasGroups } from "@/lib/atlas/catalog";
import { normalizeArticleTags } from "@/lib/articles/article-tags";
import { buildArticleMetaDescription } from "@/lib/seo/article-meta-description";
import { sanitizeSeoTitle } from "@/lib/seo/site-title";
import { Button, Field, Select, TextInput } from "@/components/admin/primitives";
import type { ArticleFormValues } from "@/lib/admin/types";

export default function EditorSeoPanel({form,onSlugChange,onTagsChange}: {
  form: ArticleFormValues;
  onSlugChange(value:string):void;
  onTagsChange(value:string):void;
}) {
  const [picked,setPicked] = useState("");
  const tags = normalizeArticleTags(form.tagsText.split(","));
  const duplicate = tags.some(tag=>tag.toLowerCase()===picked.toLowerCase());
  const description = buildArticleMetaDescription({
    title:form.title,excerpt:form.excerpt,subtitle:form.subtitle,
    content:form.content.split(/\n\s*\n/).filter(Boolean),
  });
  return <section className="flex flex-col gap-4 p-4" aria-label="SEO i tagi">
    <Field label="Adres artykułu" htmlFor="sidebar-slug">
      <TextInput id="sidebar-slug" value={form.slug} placeholder="tytul-artykulu" onChange={event=>onSlugChange(event.target.value)} />
    </Field>
    <div className="rounded-xl border border-hairline bg-[#faf5fc] p-3 text-[#29202c]">
      <p className="mb-2 text-xs font-semibold">Podgląd wyniku wyszukiwania</p>
      <p className="break-all text-xs text-[#5e4964]">webspacestation.pl/aktualnosci/{form.slug||"…"}</p>
      <p className="my-1 text-[15px] font-semibold text-[#573062]">{sanitizeSeoTitle(form.title)||"Tytuł artykułu"}</p>
      {(form.excerpt.trim() || form.subtitle.trim() || form.content.trim()) && <p className="text-sm leading-snug">{description}</p>}
      <p className="mt-2 text-xs text-[#5e4964]">Opis pochodzi z zajawki, podtytułu lub treści.</p>
    </div>
    <Field label={`Tagi (${tags.length}/5)`} htmlFor="sidebar-tags" hint="Oddziel przecinkami.">
      <TextInput id="sidebar-tags" value={form.tagsText} onChange={event=>onTagsChange(event.target.value)}/>
    </Field>
    <Field label="Powiąż z Atlasem" htmlFor="sidebar-atlas">
      <Select id="sidebar-atlas" value={picked} onChange={event=>setPicked(event.target.value)}>
        <option value="">Wybierz obiekt</option>
        {atlasGroups.map(group=><optgroup key={group.slug} label={group.title}>
          {group.objects.map(object=><option key={object.id} value={object.name}>{object.name}</option>)}
        </optgroup>)}
      </Select>
    </Field>
    <Button type="button" variant="ghost" disabled={!picked || duplicate || tags.length>=5} onClick={()=>{
      onTagsChange([...tags,picked].join(", "));
      setPicked("");
    }}>Dodaj tag obiektu</Button>
  </section>;
}
