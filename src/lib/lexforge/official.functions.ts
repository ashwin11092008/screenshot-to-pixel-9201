import { createServerFn } from '@tanstack/react-start';
import { getRequest } from '@tanstack/react-start/server';
import { z } from 'zod';
import { sectionSchema } from './schema';
export const officialDocSchema=z.object({id:z.string(),act_name:z.string(),jurisdiction:z.string(),source:z.string(),original_text:z.string(),sections:z.array(sectionSchema),simulated:z.boolean(),created_at:z.string(),version:z.string(),effective_dates:z.string(),coverage_status:z.string(),sha256:z.string(),official:z.boolean()});
export type OfficialDoc=z.infer<typeof officialDocSchema>;
export const getOfficialCorpus=createServerFn({method:'GET'}).handler(async()=>{const {loadOfficial}=await import('./official.server');return loadOfficial(getRequest().url)});
