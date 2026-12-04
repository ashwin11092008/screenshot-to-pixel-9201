import { z } from 'zod';
export const sectionSchema = z.object({ number: z.string(), text: z.string() });
export const documentSchema = z.object({ act_name: z.string().min(1).max(200), jurisdiction: z.string().min(1).max(100), source: z.string().min(1).max(1000), original_text: z.string().min(1).max(150000), simulated: z.boolean().default(false) });
export const briefSchema = z.object({ name: z.string().min(1).max(200), description: z.string().min(1).max(5000), feature: z.string().min(1).max(5000), industry: z.string().min(1), countries: z.array(z.string()).min(1), data_types: z.string(), storage: z.string(), processing: z.string(), international: z.boolean(), requirements: z.string().max(5000) });
export type Brief = z.infer<typeof briefSchema>;
export const claimSchema = z.object({ id: z.string(), document_id: z.string(), section: z.string(), quote: z.string(), obligation: z.string(), category: z.string(), jurisdiction: z.string() });
export const conflictSchema = z.object({ id: z.string(), claim_a: z.string(), claim_b: z.string(), explanation: z.string(), severity: z.enum(['High', 'Medium', 'Low']) });
export const solutionSchema = z.object({ title: z.string(), architecture: z.string(), conflict_ids: z.array(z.string()), rationale: z.string(), limitations: z.string() });
export const resultSchema = z.object({ summary: z.string(), claims: z.array(claimSchema), conflicts: z.array(conflictSchema), solutions: z.array(solutionSchema), gaps: z.array(z.string()) });
export type AnalysisResult = z.infer<typeof resultSchema>;
export type Claim = z.infer<typeof claimSchema>;
export type CorpusDoc = { id: string; act_name: string; jurisdiction: string; source: string; original_text: string; sections: unknown; simulated: boolean };
export function extractSections(text: string) {
  const matches = [...text.matchAll(/^(?:Article|Section|Sec\.?|§)\s*(\d+[\w.()-]*)[^\n]*/gim)];
  if (!matches.length) return [{ number: 'Unsectioned document', text }];
  const sections = matches.map((m, i) => ({ number: m[0].trim(), text: text.slice(m.index, matches[i + 1]?.index ?? text.length).trim() }));
  if ((matches[0]?.index ?? 0) > 0) sections.unshift({ number: 'Preamble', text: text.slice(0, matches[0]?.index).trim() });
  return sections;
}
export function verifyClaim(claim: Claim, documents: CorpusDoc[]) {
  const doc = documents.find(d => d.id === claim.document_id);
  if (!doc) return { status: 'Source Not Found' as const, doc: undefined };
  const sections = z.array(sectionSchema).safeParse(doc.sections);
  const section = sections.success ? sections.data.find(s => s.number === claim.section) : undefined;
  const verified = claim.quote.trim().length >= 15 && section?.text.includes(claim.quote) && claim.jurisdiction === doc.jurisdiction;
  return { status: verified ? doc.simulated ? 'Simulated source' as const : 'Citation verified' as const : 'Unverified' as const, doc };
}
export const agentNames = ['Regulatory research', 'Jurisdiction mapping', 'Conflict detection', 'Compliance engineering', 'Citation verification', 'Change monitoring'];
export function readResult(value: unknown): AnalysisResult | null { const parsed = resultSchema.safeParse(value); return parsed.success ? parsed.data : null; }
