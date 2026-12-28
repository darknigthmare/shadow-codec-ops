import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import '../public/cqc/src/cqc-optique-surfaces.js';

const {profile,calibrate,sample}=globalThis.CQC_OPTIQUE_SURFACES;
const human={uid:'actor',visual:{kind:'human',material:'nylon',skin:'#bd9071',gloves:true}};
const outfit=(costume,extra={})=>profile({fighter:{...human,costume},...extra});
const at=(p,x=0,y=.5,color=[148,151,154])=>{
  const v=sample(p,x,y,...color);
  return {metal:v&255,skin:v>>>8&255,rough:v>>>16&255,relief:v>>>24};
};

test('Material profiles use wardrobe IDs and do not leak across poses or weapons',()=>{
  const a=outfit('original');
  assert.equal(outfit('original'),a);
  const profiles=[a,outfit('tuxedo'),outfit('oc-cyborg-archive'),outfit('retro-msx'),
    outfit('original',{pose:'crouch'}),outfit('original',{weapon:'blade'}),outfit('original',{armored:true})];
  assert.equal(new Set(profiles.map(p=>p.key)).size,profiles.length);
  assert.ok(at(profiles[2]).metal>at(a).metal+100);
  assert.ok(at(profiles[3]).relief<at(a).relief);
  assert.ok(at(profiles[6]).metal>at(a).metal);
  assert.ok(at(outfit('furry')).rough>at(outfit('official--sneaking-suit')).rough);
});

test('Skin is limited to exposed anatomy and never assigned to paint or metal',()=>{
  const skin=[189,144,113];
  const face=p=>at(p,0,.91,skin).skin;
  assert.equal(face(outfit('original')),255);
  assert.equal(at(outfit('original'),0,.3,skin).skin,0);
  for(const p of [outfit('zombie'),outfit('oc-metalgear-archive'),outfit('original',{machine:true}),
    outfit('furry'),outfit('original',{fighter:{uid:'robot',visual:{kind:'machine'}}})]){
    assert.equal(face(p),0);
  }
  const robot=outfit('original',{machine:true});
  assert.ok(at(robot).metal>at(robot,0,.5,[202,66,34]).metal);
  assert.ok(at(robot,0,.06,[21,24,26]).rough>at(robot).rough);
});

test('Weapon and visor masks depend on facing, aim, height and headgear',()=>{
  const rifle=outfit('original',{weapon:'rifle',pose:'ballistic'});
  const gun=at(rifle,.12,.65);
  assert.ok(gun.metal>at(rifle,-.12,.65).metal);
  assert.ok(gun.metal>at(outfit('original',{weapon:'rifle'}),.12,.65).metal);
  assert.ok(at(outfit('official--closed-visor'),0,.89).rough<at(outfit('official--unmasked'),0,.89).rough);
});

test('Calibration follows the current RGBA crop including low stances, with no writes to the source',()=>{
  const base=outfit('original'),w=8,h=16;
  const pixels=Uint8ClampedArray.from(Array(w*h).fill([47,49,53,255]).flat());
  pixels.fill(220,0,4*w*h/2);
  const original=pixels.slice(),p=calibrate(base,pixels,w,h,4,16,24);
  assert.deepEqual(pixels,original);
  assert.equal(base.bands,null);
  assert.notEqual(at(p,0,.6).rough,at(p,0,.19).rough);
  assert.equal(at(p,0,.6,[189,144,113]).skin,255);
  assert.equal(at(base,0,.6,[189,144,113]).skin,0);
  pixels.fill(0,0,w*4);
  const transparent=calibrate(base,pixels,w,h,4,16,24);
  assert.equal(transparent.bands[0],w*3);
  assert.equal(transparent.bands[3],220);
});

test('Veilbreak resolves every selected sprite path and all 19 machines',()=>{
  const data=JSON.parse(readFileSync(new URL('../public/cqc/data/veilbreak-content.json',import.meta.url)));
  const keys=new Set();
  for(const fighter of data.fighters)for(const choice of fighter.costumes){
    const p=profile({fighter,costume:choice.sprite});
    assert.equal(p.suit,choice.id);
    keys.add(p.key);
  }
  assert.equal(keys.size,data.fighters.reduce((n,f)=>n+f.costumes.length,0));
  assert.ok(keys.size>=80);
  const machines=[...data.enemies,...data.bosses].filter(f=>f.visual.kind==='machine');
  assert.ok(machines.length>=19);
  for(const fighter of machines){
    const p=profile({fighter,costume:fighter.sprite});
    assert.equal(p.machine,true);
    assert.equal(at(p,0,.9,[189,144,113]).skin,0);
  }
});
