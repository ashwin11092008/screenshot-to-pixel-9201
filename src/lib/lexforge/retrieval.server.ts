import { generateEmbeddings, GatewayError } from '@lovable.dev/ai-gateway';
import { z } from 'zod';
import { briefSchema, sectionSchema, type CorpusDoc } from './schema';
export const evidenceSchema=z.array(z.object({id:z.string(),act_name:z.string(),jurisdiction:z.string(),source:z.string(),simulated:z.boolean(),version:z.string(),effective_dates:z.string(),coverage_status:z.string(),sections:z.array(sectionSchema)}));
export async function retrieveEvidence(documents:CorpusDoc[],brief:unknown){
 const project=briefSchema.parse(brief);
 const docs=documents.filter(d=>project.countries.includes(d.jurisdiction));
 const candidates=docs.flatMap(doc=>{const sections=z.array(sectionSchema).safeParse(doc.sections);return sections.success?sections.data.flatMap(section=>{const chunks=[];for(let i=0;i<section.text.length;i+=12000)chunks.push({doc,number:section.number,text:section.text.slice(i,i+12000)});return chunks}):[]});
 if(!candidates.length)return [];
 const query=JSON.stringify(project);let vectors:number[][]=[];
 try {
  for(let i=0;i<candidates.length+1;i+=40){
   const texts=[query,...candidates.map(c=>`${c.doc.jurisdiction} ${c.doc.act_name} ${c.number}\n${c.text}`)].slice(i,i+40);
   const response=await generateEmbeddings({model:'google/gemini-embedding-2',input:texts});
   for(const item of response.data){if(!Array.isArray(item.embedding))throw new Error('Source retrieval returned an unexpected embedding format.');vectors.push(item.embedding)}
  }
 }catch(e){if(e instanceof GatewayError){console.error('LexForge retrieval failure',e.code,e.ids);throw new Error(e.httpStatus===402?'AI credits are required for source retrieval. Your project is saved.':'Source retrieval stopped. Your input is saved; this request is not retried automatically.')}throw e}
 const q=vectors[0];if(!q)throw new Error('Source retrieval returned no query embedding.');
 const cosine=(v:number[])=>{let dot=0,a=0,b=0;for(let i=0;i<q.length;i++){const x=q[i]??0;const y=v[i]??0;dot+=x*y;a+=x*x;b+=y*y}return a&&b?dot/Math.sqrt(a*b):0};
 const scored=candidates.map((c,i)=>({...c,score:cosine(vectors[i+1]??[])}));
 return docs.map(doc=>({id:doc.id,act_name:doc.act_name,jurisdiction:doc.jurisdiction,source:doc.source,simulated:doc.simulated,version:doc.version??'Uploaded document; version not independently authenticated.',effective_dates:doc.effective_dates??'Source Not Found — effective-date evidence not independently established.',coverage_status:doc.coverage_status??'Uploaded source review required',sections:scored.filter(c=>c.doc.id===doc.id).sort((a,b)=>b.score-a.score).slice(0,5).map(c=>({number:c.number,text:c.text}))}));
}
