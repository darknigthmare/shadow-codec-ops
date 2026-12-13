// TMPDIR=/dev/shm CQC_BROWSER_PATH=/usr/bin/chromium node docs/cqc-reprise/2026-12-13/techniques/core.mjs
import assert from 'node:assert/strict';
import {chromium,server} from '../../2026-12-12/scale/archive/local-browser.mjs';

await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const base='http://127.0.0.1:'+server.address().port+'/';
const errors=[];
let browser;
try {
  browser=await chromium.launch({headless:true,executablePath:process.env.CQC_BROWSER_PATH||undefined,
    args:['--disable-component-update','--disk-cache-size=1000000']});
  const page=await browser.newPage({viewport:{width:1280,height:800}});
  page.setDefaultTimeout(90000);
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort());
  await page.addInitScript(()=>{window.__CQC_TEST__=true;});
  await page.goto(base+'modules/core-v032.html',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.CQC?.getControls&&CQC.moveBookData&&CQC.testing);
  const inventory=await page.evaluate(()=>{
    const byId=id=>document.getElementById(id);
    const fighters=Object.keys(CQC.roster), rows=fighters.flatMap(id=>CQC.moveBookData(id));
    for (const r of rows) {
      if(!r.label||r.label===r.name||![r.startup,r.active,r.recovery,r.damage].every(Number.isFinite))
        throw Error('Missing label or frame data '+r.name);
    }
    byId('open-movebook').click();
    const table=()=>[...byId('movebook-body').rows].map(row=>[row.cells[0].textContent,row.cells[1].textContent]);
    const first=table()[0];
    byId('close-movebook').click();
    return {fighters:fighters.length,rows:rows.length,first,controls:CQC.getControls().layout};
  });
  assert.deepEqual(inventory,{fighters:95,rows:1154,first:['J','Frappe légère'],controls:'qwerty'});

  // Drive the actual settings draft, including persisted physical codes and AZERTY labels.
  const controls=await page.evaluate(()=>{
    const byId=id=>document.getElementById(id);
    byId('open-controls').click();
    const layout=byId('controls-layout');
    layout.value='azerty';layout.dispatchEvent(new Event('change'));
    const changes={'0:a':'Digit3','0:d':'KeyQ','0:left':'Digit2','0:down':'Digit4',
      '0:throw':'Digit5','0:super':'Digit6','1:d':'KeyZ','1:right':'Digit7'};
    for(const [id,code] of Object.entries(changes)){
      document.querySelector('[data-control="'+id+'"]').click();
      window.dispatchEvent(new KeyboardEvent('keydown',{code,cancelable:true}));
    }
    byId('controls-save').click();
    return CQC.getControls();
  });
  assert.equal(controls.layout,'azerty');
  assert.equal(controls.players[0].d,'KeyQ');
  assert.equal(controls.players[1].d,'KeyZ');

  const book=await page.evaluate(()=>{
    const byId=id=>document.getElementById(id);
    const select=(id,value)=>{const el=byId(id);el.value=value;el.dispatchEvent(new Event('change'));};
    const table=()=>[...byId('movebook-body').rows].map(row=>[row.cells[0].textContent,row.cells[1].textContent]);
    byId('open-movebook').click();
    let compared=0;
    for(const id of Object.keys(CQC.roster)){
      select('movebook-fighter',id);
      const rows=table(), expected=CQC.moveBookData(id);
      if(rows.length!==expected.length)throw Error('Wrong row count '+id);
      for(const [i,r] of expected.entries()){
        if(!rows[i][0]||rows[i][1]!==r.label)throw Error('Wrong row '+id+'/'+r.name);
        compared++;
      }
    }
    select('movebook-fighter','snake_acid2');
    const acid=table().map(r=>r[0]).filter(k=>k.includes('CARABINE'));
    select('movebook-fighter','raiden_mgs2');
    const stance=table().find(r=>r[1]==='Tir SOCOM');
    select('movebook-fighter','snake_pw');
    const first=table().map(r=>r[0]);
    const tip=byId('movebook-tip').textContent;
    select('movebook-side','1');
    const second=table().map(r=>r[0]);
    select('movebook-side','0');
    // Reading the page must not rename or rewrite an action in the simulation.
    const raw=CQC.moveBookData('snake_pw').find(r=>r.name==='x22_snake_pw_D');
    return {first,second,tip,acid,stance,raw,compared};
  });
  assert.equal(book.compared,1154);
  assert.deepEqual(book.first,['3','K','L','4 + K','4 + L','↑ + 3/K','↑ + L','A','4 + A','Arrière (2) + A','5','6']);
  assert.deepEqual(book.second,['F','G','H','S + G','S + H','Z + F/G','Z + H','W','S + W','Arrière (7) + W','R','Y']);
  assert.ok(book.tip.includes('Arrière (2) + A'));
  assert.equal(book.raw.input,'D');
  assert.ok(book.raw.label.includes('Mk22'));
  assert.deepEqual(book.stance,['A (SOCOM)','Tir SOCOM']);
  assert.deepEqual(book.acid,['A / CARABINE / DOUBLE']);
  await page.evaluate(()=>document.getElementById('movebook-lab').click());
  await page.waitForFunction(()=>CQC.playing&&CQC.match?.options.mode==='training'&&CQC.match.fighters[0].id==='snake_pw');
  const dojo=await page.evaluate(()=>{
    const byId=id=>document.getElementById(id);
    CQC.pause(true);
    byId('pause-movebook').click();
    const commands=side=>[...byId('corePauseSidePass17'+side).querySelectorAll('kbd')].map(k=>k.textContent);
    const paused=[commands(0),commands(1)];
    const challenge=id=>{const trial=byId('trial-select');trial.value=id;trial.dispatchEvent(new Event('change'));
      return byId('training-status').textContent;};
    const intro=challenge('chain'),grab=challenge('throw'),superMove=challenge('super'),counter=challenge('repairPunish');
    const clock=CQC.match.frame;
    challenge('x22PwHold');
    CQC.testing.advance(1,()=>[{left:false,right:false,guard:false,down:true,press:['d']},
      {left:false,right:false,guard:false,down:false,press:[]}]);
    return {intro,grab,superMove,counter,paused,action:CQC.match.fighters[0].attack?.name,
      info:byId('training-status').textContent,frames:byId('frame-phase').textContent,elapsed:CQC.match.frame-clock};
  });
  assert.deepEqual(dojo.paused[0],book.first);
  assert.deepEqual(dojo.paused[1],book.second);
  assert.ok(dojo.intro.includes('Placez 3, puis K, puis L'));
  assert.ok(dojo.grab.includes('Projection (5)'));
  assert.ok(dojo.superMove.includes('Super (6)'));
  assert.ok(dojo.counter.includes('Arrière (7) + W'));
  assert.equal(dojo.action,'x22_snake_pw_Down');
  assert.equal(dojo.elapsed,1);
  assert.ok(dojo.info.includes('4 + A'));
  for(const text of [dojo.info,dojo.frames]){
    assert.ok(text.includes('Clé MSF non létale'),text);
    assert.ok(!text.includes('x22_'));
  }
  // Confirm a physical key edge goes through the saved keyboard map, not just the test harness.
  await page.evaluate(()=>{CQC.pause(false);document.getElementById('game').focus();});
  await page.keyboard.press('F2');
  await page.keyboard.down('Digit4');
  try {
    await page.keyboard.press('KeyQ');
    await page.waitForFunction(()=>/\d+ : 4 \+ A/.test(document.getElementById('training-status').textContent));
  } finally {await page.keyboard.up('Digit4');}
  await page.evaluate(()=>CQC.pause(true));
  assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),...inventory,keyboard:controls.layout,
    sides:2,dojo:dojo.action,errors}));
} finally {
  await browser?.close();
  server.close();
}
