import { officialAssets } from './official-corpus';
import { officialDocSchema, type OfficialDoc } from './official.functions';
export async function loadOfficial(origin:string):Promise<OfficialDoc[]> {
 return Promise.all(officialAssets.map(async asset=>{const response=await fetch(new URL(asset.url,origin));if(!response.ok)throw new Error('Official corpus snapshot is unavailable.');return officialDocSchema.parse(await response.json())}));
}
