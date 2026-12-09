import type { AtlasChapter, AtlasDraft } from "./editorial";
export function atlasChapters(draft: AtlasDraft): AtlasChapter[] {
  if (draft.chapters?.length) return draft.chapters;
  const result: AtlasChapter[]=[];
  let current: AtlasChapter | undefined;
  for (const block of draft.body.split(/\n\s*\n/).map(x=>x.trim()).filter(Boolean)) {
    if (!block.includes("\n") && block.length <= 100 && !/[.!]$/.test(block)) {
      if(current?.body)result.push(current);current={title:block,body:"",image:null};
    } else { current??={title:"Poznaj obiekt",body:"",image:null};current.body+=(current.body?"\n\n":"")+block; }
  }
  if(current?.body)result.push(current);return result;
}