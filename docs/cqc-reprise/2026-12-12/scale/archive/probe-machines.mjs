/* Read-only inventory of P21 machine bindings and P40 Fenrir on both real pages.
   Writes JSON to stdout only. Network is confined to this local server. */
import { chromium, server } from './local-browser.mjs';

async function equipment() {
  const registration = CQC_PASS21_NATIVE_MACHINE_REGISTRATION;
  const { phase, error, publiclySelectable } = registration.status();
  const pins = registration.sourcePins;
  const data = await fetch('../' + pins.contract.path).then(r => r.json());
  const normalize = m => CQC_MACHINE_PARTS.normalizeCatalog({schema:CQC_MACHINE_PARTS.schema,machines:[m]}).get(m.id);
  const projection = m => ({id:m.id,origin:m.origin,scale:m.scale,sources:Array.from(m.sources.values()),parts:m.parts});
  function compare(deltas,path,contract,actual) {
    if (contract === actual) return;
    if (!contract || !actual || typeof contract !== 'object' || typeof actual !== 'object') {
      deltas.push({path,contract,actual});
      return;
    }
    for (const key of new Set([...Object.keys(contract), ...Object.keys(actual)]))
      compare(deltas, path + '.' + key, contract[key], actual[key]);
  }
  const comparisons = [];
  for (const descriptor of pins.descriptors) {
    const uid = descriptor.uid;
    const row = data.rows.find(r => r.uid === uid);
    const exposed = CQC_NATIVE_WARDROBE.availableFor(uid).some(r => r.id === 'retro-msx');
    for (const camera of row.sourceRigCameras) {
      const raw = camera.nativeMachineDefinition;
      const live = CQC_MACHINE_PARTS_CATALOG.machines.find(m => m.id === raw.id);
      const deltas = [];
      compare(deltas,raw.id,projection(normalize(raw)),projection(normalize(live)));
      comparisons.push({uid,exposed,face:camera.face,rig:raw.id,changes:deltas.length,deltas});
    }
  }
  let fenrir = null;
  if (window.CQC_PASS40_FENRIR_CANDIDATE) {
    const unit = CQC_PASS40_FENRIR_CANDIDATE;
    const uid = unit.uid;
    const ready = await CQC_PASS18_MACHINES.whenReady(uid,{bothFaces:true});
    const { status, approved } = unit.status();
    const snapshot = CQC_PASS18_MACHINES.originalRigSnapshot(uid);
    fenrir = {uid,status,approved,ready,cameras:snapshot.cameras.map(c => ({
      face:c.face, id:c.sourceRigID, parts:c.definition.parts.length,
      sourceSHA256:c.definition.sources.map(s=>s.sha256),
      reviewSHA256:c.state.sourceAdmissionSHA256
    }))};
  }
  return {phase,error,publiclySelectable,pins,comparisons,fenrir};
}
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base = 'http://127.0.0.1:' + server.address().port + '/';
const result = {};
let browser;
try {
  browser = await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH || undefined,headless:true,
    args:['--disable-dev-shm-usage','--disk-cache-size=1000000']});
  for (const route of ['modules/core-v032.html','modules/unified-versus-v055.html']) {
    const page = await browser.newPage();
    await page.route('**/*',r=>r.request().url().startsWith(base) ? r.continue() : r.abort());
    await page.goto(base+route,{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>['failed','ready'].includes(window.CQC_PASS21_NATIVE_MACHINE_REGISTRATION?.status()?.phase));
    result[route] = await page.evaluate(equipment);
    await page.close();
  }
  console.log(JSON.stringify(result,null,2));
} finally {
  await browser?.close();
  server.close();
}
