import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';

const get=name=>readFileSync(new URL(name,import.meta.url));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const game='../../../../../public/cqc/originals/veilbreak/';
const phases=[
  ['spring',1,2],['rise',3,12],['apex',13,21],['fall',22,33],
  ['land',34,37],['spring',38,39],['spring',45,47],['sprint',48,51]
];

export function validate(data){
  const normal=data.sessions.filter(s=>s.variant==='standard');
  const actors=new Set(),looks=new Set();
  assert.equal(normal.length,6);
  assert.equal(data.sessions.length,13);
  for(const name of ['duel','mirror','giant','coast','relay','yard']){
    const sessions=data.sessions.filter(s=>s.name===name);
    assert.deepEqual(sessions.map(s=>s.variant),name==='duel'?['standard','reduced','missing']:['standard','reduced']);
    assert.match(sessions[0].simulation,/^[0-9a-f]{64}$/);
    const players=name==='giant'?1:2;
    for(const s of sessions){
      assert.deepEqual(s.errors,[]);
      assert.equal(s.ticks,66);
      assert.equal(s.simulation,sessions[0].simulation);
      assert.ok(s.neutral&&s.maxAxisError<.002&&s.maxBaseError<.002&&s.minMargin>=0);
      assert.equal(s.metrics.jump,players);
      assert.equal(s.metrics.dash,players);
      assert.equal(s.metrics.start,players);
      if(name==='giant'){
        assert.ok(s.zoom>0&&s.zoom<.4);
        assert.equal(s.ends[1].x,s.bossX);
        assert.equal(s.bossX,s.roster[1].x);
        assert.equal(s.roster[1].id,'vb_boss_drydock_goliath');
        assert.ok(s.ends[0].x-s.roster[0].x>80);
      }else assert.equal(s.zoom,1);
      if(name==='mirror'){
        assert.equal(s.roster[0].id,s.roster[1].id);
        assert.notEqual(s.roster[0].sprite,s.roster[1].sprite);
        assert.deepEqual(s.roster.map(p=>p.x),[112,1168]);
      }
      for(let side=0;side<players;side++){
        const p=s.roster[side],end=s.ends[side];
        actors.add(p.id);looks.add(p.sprite);
        assert.equal(end.y,568);
        assert.equal(end.attack,'light');
        assert.ok((end.x-p.x)*(side?-1:1)>1);
        assert.deepEqual(p.seen,s.variant==='reduced'?[]:['rise','apex','fall','land','dash']);
        const rows=s.samples.filter(row=>row.side===side);
        const absent=s.variant==='reduced'||s.variant==='missing'&&side===0;
        assert.deepEqual(rows.map(row=>[row.phase,row.from,row.to]),absent?[]:phases);
        for(const row of rows){
          const group=['rise','apex','land'].includes(row.phase)?'elevation':'impulse';
          assert.ok(row.path.startsWith('originals/veilbreak/assets/'+group+'/'+p.id+'_'));
          assert.ok(row.rect.length===4&&row.rect.every(n=>Number.isInteger(n)&&n>0));
          if(name==='mirror'&&side===1){
            const left=s.samples.find(other=>other.side===0&&other.from===row.from);
            assert.equal(left.path,row.path);
            assert.notDeepEqual(left.rect,row.rect);
          }
        }
      }
    }
  }
  assert.equal(actors.size,10);
  assert.equal(looks.size,11);
  assert.deepEqual(data.captures.map(c=>c.file),['duel.webp','giant.webp']);
  assert.ok(data.captures.reduce((n,x)=>n+x.bytes,0)<2500000);
  for(const shot of data.captures)assert.equal(shot.frames,29);
}

if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const data=JSON.parse(get('report.json'));
  test('Élévation · deux côtés, six phases, caméra fixe, PNG illisible et mouvement réduit',()=>{
    validate(data);
  });
  test('Les rectangles observés correspondent aux tenues et aux registres vérifiés',()=>{
    for(const name of ['battle-elevation.js','battle-mobility.js']){
      assert.equal(sha(get(game+name)),data.scripts[name]);
    }
    const fighters=JSON.parse(get(game+'../../data/veilbreak-content.json')).fighters;
    const sheets=[...JSON.parse(get('../actors/atlas.json')),...JSON.parse(get('../actors/impulse.json'))];
    for(const s of data.sessions)for(const row of s.samples){
      const actor=s.roster[row.side];
      const outfit=fighters.find(f=>f.id===actor.id).costumes.find(o=>o.sprite===actor.sprite);
      const sheet=sheets.find(sheet=>sheet.path===row.path);
      const column=sheet.outfits.indexOf(outfit.id);
      const phases=row.path.includes('/elevation/')?['rise','apex','land']:['fall','spring','sprint'];
      const rect=sheet.cells[column][phases.indexOf(row.phase)];
      assert.deepEqual(row.rect,rect.slice(0,4));
    }
  });
  test('Les deux captures WebP contiennent toutes les images du client',()=>{
    for(const shot of data.captures){
      const bytes=get(shot.file);
      assert.equal(bytes.length,shot.bytes);
      assert.equal(sha(bytes),shot.sha256);
      assert.equal(bytes.toString('ascii',0,4),'RIFF');
      assert.equal(bytes.toString('ascii',8,12),'WEBP');
      let frames=0;
      for(let i=12;i+8<=bytes.length;){
        if(bytes.toString('ascii',i,i+4)==='ANMF')frames++;
        const size=bytes.readUInt32LE(i+4);
        i+=8+size+(size&1);
      }
      assert.equal(frames,shot.frames);
    }
  });
}
