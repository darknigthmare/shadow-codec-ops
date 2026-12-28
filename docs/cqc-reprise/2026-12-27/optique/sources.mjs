import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
const run=promisify(execFile);
// Only allow the immutable wardrobe URLs from this repository. The native
// loader verifies byte count and SHA-256 before registering any response.
export async function pinned(route){
  const url=route.request().url();
  if(!/^https:\/\/raw\.githubusercontent\.com\/darknigthmare\/shadow-codec-ops\/[a-f0-9]{40}\/[a-zA-Z0-9_.\/-]+\.(png|json)$/.test(url))return route.abort();
  try{
    const {stdout}=await run('curl',['--max-time','35','--fail','--silent','--show-error',url],{maxBuffer:32*1024*1024,encoding:'buffer'});
    await route.fulfill({body:stdout,headers:{'access-control-allow-origin':'*'},contentType:url.endsWith('.json')?'application/json':'image/png'});
  }catch{console.log('Indisponible',url);await route.abort();}
}
