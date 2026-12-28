import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const module=readFileSync(new URL('../public/cqc/src/cqc-optique-volume.js',import.meta.url),'utf8');
const env={sx:.5,sy:0,density:.24,beam:1,sunlight:[1,.8,.5]};
const lamp={x:100,y:300,dx:1,dy:0,color:[1,1,1]};
const explosion={x:700,y:310,radius:204,intensity:.72,color:[1,.2,.1]};
function setup(reflectors){
  let stored,allocated=0,broken=false;
  const image=(w,h)=>({data:new Uint8ClampedArray(4*w*h)});
  const ctx={clearRect(){},createImageData:image,putImageData(data){stored=data.data.slice();},
    drawImage(actor,x,y,w,h){this.next=image(w,h);actor(this.next.data,w,h);},
    getImageData(){return this.next;}};
  const document={createElement(){allocated++;return{getContext:()=>ctx};}};
  const root={document,CQC_DEGATS_DECOR:{reflectors,lamps:()=>broken?[]:[lamp]}};
  runInNewContext(module,root);
  const api=root.CQC_OPTIQUE_VOLUME;
  const run=(o,actor,view={},local=[],frame=18,scene=env)=>{
    const layers=[],shades=[];
    const sink=out=>({save(){},restore(){},drawImage(){out.push(stored);}});
    api.begin(o,scene,{state:{frame},view},{},local);
    for(const canvas of actor)api.actor({...sink(shades),canvas});
    api.finish(sink(layers));
    return {layers,shades,...api.status(),allocated};
  };
  return {run,breakLamp(){broken=true;}};
}
const silhouette=(l,r,t,b,value=136)=>(data,w,h)=>{
  for(let y=t;y<=b;y++)for(let x=l;x<=r;x++){
    const j=(y*w+x)*4;
    data[j+1]=value;data[j+3]=255;
  }
};

test('contact suit les pieds et disparaît pendant le saut et après la sortie',()=>{
  const {run}=setup(),options={occlusion:true};
  const planted=run(options,[silhouette(105,115,74,113)]);
  assert.ok(planted.contacts>0&&planted.layers[0][(113*256+110)*4+3]>64);
  assert.equal(run(options,[silhouette(105,115,41,90)]).contacts,0);
  assert.equal(run(options,[]).layers.length,0);
});
test('les plis et la proximité entre silhouettes renforcent uniquement la couche de matière',()=>{
  const {run}=setup(),flat=silhouette(95,105,44,76),options={occlusion:true};
  const fold=(data,w,h)=>{flat(data,w,h);data[(55*w+100)*4+1]=20;};
  const plain=run(options,[flat]),incised=run(options,[fold]);
  assert.ok(incised.creases>plain.creases);
  const contact=run(options,[silhouette(90,94,44,76),flat]);
  assert.ok(contact.shades[1][(54*256+95)*4+3]>0);
  assert.equal(plain.shades[0][(54*256+95)*4+3],0);
  assert.equal(plain.layers.length,0);
});
test('une silhouette entre le projecteur et le sol interrompt le faisceau en aval',()=>{
  const {run}=setup(),options={volumes:true};
  const line=4*(85*256+128);
  const full=run(options,[]).layers[0],masked=run(options,[silhouette(116,140,20,65)]).layers[0];
  assert.ok(full[line]>0&&masked[line]<full[line]/2);
  assert.equal(full[256*40*4],0);
  assert.deepEqual(run(options,[]).layers[0],full);
});
test('un projecteur détruit cesse de diffuser, sans couper les sources de combat',()=>{
  const {run,breakLamp}=setup(),options={volumes:true,sceneryDamage:true};
  const before=run(options,[],{},[explosion]);
  assert.equal(before.lamps,1);
  breakLamp();
  const after=run(options,[],{},[explosion]);
  assert.equal(after.lamps,0);assert.equal(after.flashes,1);
  assert.ok(before.layers[0][4*(256*60+38)]>after.layers[0][4*(256*60+38)]);
  assert.equal(run({occlusion:true},[],{},[explosion]).flashes,0);
});
test('accessibilité, temps de simulation et budget adaptatif bornent le calcul',()=>{
  const {run}=setup(),o={volumes:true},motion={reducedMotion:true};
  const a=run(o,[],motion,[explosion],10);
  assert.equal(a.flashes,0);assert.deepEqual(a.layers,run(o,[],motion,[explosion],500).layers);
  assert.equal(run(o,[],{noFlash:true},[explosion]).flashes,0);
  assert.equal(run(o,[],{},Array(10).fill(explosion)).flashes,6);
  for(const [quality,step,taps] of [[0,5,8],[1,8,5],[2,10,3]]){
    const row=run({...o,quality},[]);
    assert.equal(row.step,step);assert.equal(row.taps,taps);
    assert.equal(row.allocated,quality+1);
  }
});

test('les silhouettes vides ne déclenchent aucune ombre et les plans suivants repartent sans résidu',()=>{
  const {run}=setup(),options={occlusion:true,volumes:true};
  const empty=()=>{},clean=run(options,[]);
  const voids=run(options,[empty,empty]);
  assert.equal(voids.actors,2);
  assert.deepEqual(voids.layers,clean.layers);
  assert.equal(voids.shades.length,0);
  const a=silhouette(80,141,54,117);
  const before=run(options,[a]);
  const after=run(options,[empty,a,empty]);
  assert.deepEqual(after.layers,before.layers);
  assert.deepEqual(after.shades,before.shades);
  assert.deepEqual(run(options,[]).layers,clean.layers);
});

test('pénombre, contacts et relief restent identiques au calcul plein cadre aux trois qualités',()=>{
  // Original full-grid reference. Include non-contiguous detached pixels,
  // soft alpha below the contact threshold, overlap, and border texels.
  const hash=[];
  for(const quality of [0,1,2]){
    const {run}=setup();
    const actors=[0,1].map(side=>(data,w,h)=>{
      for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        if((x<w*(.28+side*.15)||x>w*(.52+side*.16)||y<h*.24||y>h*.87)&&
           !(y===14&&x<18)&&!(x===w-1&&y>h-9))continue;
        const j=(y*w+x)*4;
        data[j+1]=(x*41+y*71+side*7)%256;
        data[j+3]=(x*13+y*17+side*49)%256;
      }
    });
    const output=run({occlusion:true,volumes:true,sceneryDamage:true,quality},actors,{},
      [explosion,{...explosion,x:-18,y:356},{...explosion,x:1255,y:615}],42,{...env,indoor:true});
    const digest=createHash('sha256');
    for(const image of [...output.shades,...output.layers])digest.update(image);
    hash.push(digest.digest('hex'));
  }
  assert.deepEqual(hash,[
    '8a726cda827d28f23c22e0ee64c863c1a38c6886275f1afe3efd91530ee62c10',
    'd518279cf5faf91e8b47fb37ae231e35aecf0dd2db0453105bc62035aad34f45',
    'ac5c5d28354552c97f389d44f2cfc3838c604e576b53a648f1da17aafac0e945'
  ]);
});

test('Les foyers du décor prennent les places restantes après les tirs, sans second flash',()=>{
  const flame={...explosion,x:320},o={volumes:true,sceneryDamage:true,quality:2};
  const {run}=setup(()=>[{...flame,lamp:true},flame,explosion]);
  assert.equal(run(o,[]).flashes,2);
  assert.equal(run(o,[],{},[explosion]).flashes,2);
  assert.equal(run(o,[],{},Array(6).fill(explosion)).flashes,6);
  assert.equal(run(o,[],{noFlash:true},[explosion]).flashes,0);
  assert.equal(run(o,[],{reducedMotion:true},[explosion]).flashes,0);
  assert.equal(run({...o,sceneryDamage:false},[]).flashes,0);
  for(const q of [0,1,2,1,2,0])assert.ok(run({...o,quality:q},[]).allocated<=3);
});
