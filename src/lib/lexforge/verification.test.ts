import { describe, it, expect } from 'vitest';
import { extractSections, verifyClaim, type CorpusDoc, type Claim } from './schema';
const text='Section 1\nFictional test wording: store records locally.\nSection 2\nFictional test wording: delete after thirty days.';
const docs:CorpusDoc[]=[{id:'d',act_name:'Test fixture, not law',jurisdiction:'Testland',source:'test',original_text:text,sections:extractSections(text),simulated:false}];
const claim:Claim={id:'c',document_id:'d',section:'Section 1',quote:'Fictional test wording: store records locally.',obligation:'Store locally',category:'Storage',jurisdiction:'Testland'};
describe('Strict citation evidence',()=>{
 it('never verifies invented sections',()=>expect(verifyClaim({...claim,section:'Section 999'},docs).status).toBe('Unverified'));
 it('never verifies fabricated statutory wording',()=>expect(verifyClaim({...claim,quote:'All data must be publicly disclosed.'},docs).status).toBe('Unverified'));
 it('marks absent sources Source Not Found',()=>expect(verifyClaim(claim,[]).status).toBe('Source Not Found'));
 it('requires exact original wording and jurisdiction',()=>{expect(verifyClaim(claim,docs).status).toBe('Citation verified');expect(verifyClaim({...claim,jurisdiction:'Elsewhere'},docs).status).toBe('Unverified')});
 it('never presents simulated amendments as actual authorities',()=>expect(verifyClaim(claim,docs.map(d=>({...d,simulated:true}))).status).toBe('Simulated source'));
});
