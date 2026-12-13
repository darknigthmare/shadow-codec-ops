/* Locate the visible parts in each illustrated sheet. The game copies complete
 * PNG rectangles, including antialiasing. It never rescales the source files. */
const fs=require('node:fs'), assert=require('node:assert/strict');
const {createHash}=require('node:crypto'), sharp=require('sharp');
const p50=require('../../../../public/cqc/data/costume-archives-p50-20261210.json').entries;
const checksum=(buf,algo='sha256')=>createHash(algo).update(buf).digest('hex');
const xof='archive__xof_hospital_1984';
const groups={
  field:[
    ['archive__snake_nes','infrared-goggles','Lunettes infrarouges'],
    ['core__snake_mg2','oxygen-cylinder','Bouteille d’oxygène'],
    ['archive__snake_tts','smoking','Smoking noir']
  ],
  delta:[
    ['roster51__volgin_delta','shirtless-battle','Combat torse nu'],
    ['archive__naked_delta','prisoner-bandaged','Prisonnier'],
    ['archive__naked_delta','one-eyed-crocodile-cap','Crocodile borgne']
  ],
  unit:[
    ['completion44__diamond_dogs_scout_44','tactical-vest','Casque et gilet'],
    ['completion44__msf_soldier_44','scout-versus','Éclaireur · Versus'],
    ['completion44__msf_soldier_44','guard-versus','Garde · Versus']
  ],
  recovery:[
    ['core__quiet','arrival-cloak','Arrivée à Mother Base'],
    ['core__amanda_pw','injured-recovery','Convalescence'],
    ['core__snake_acid2','epilogue-bandages','Bandages de l’épilogue']
  ],
  camouflage:[
    ['core__old_snake','octocamo-digital-red','OctoCamo · Digital Red'],
    ['core__old_snake','octocamo-laughing','OctoCamo · Laughing'],
    ['core__old_snake','octocamo-snake','OctoCamo · Snake']
  ],
  special:[
    ['core__mistral','two-arm-configuration','Deux bras · Armure intégrale'],
    ['core__raiden_mgs2','ninja-substance','Ninja · Missions VR'],
    ['core__kaz_pw','swimsuit','Maillot de bain']
  ],
  pod:[['archive__virgil_at9','deployed','Pod ouvert']],
  xofA:[
    [xof,'furry','Furry · Renard cendré'],
    [xof,'metalgear','Metal Gear · Veilleur'],
    [xof,'cyborg','Châssis cybernétique · Ambre']
  ],
  xofB:[
    [xof,'retro','Rétro'],
    [xof,'tuxedo','Smoking · Ambre'],
    [xof,'survive','Dité · Secouriste'],
    [xof,'zombie','Zombie · Masque brisé']
  ]
};
function cells(data,{width:w,height:h,channels}){
  assert.equal(channels,4);
  const spans=[];
  const visible=(x,y)=>data[(y*w+x)*4+3]>=16;
  for(let x=0;x<w;x++){
    let top=h,bottom=-1;
    for(let y=0;y<h;y++)if(visible(x,y)){top=Math.min(top,y);bottom=y;}
    if(bottom<0)continue;
    let box=spans.at(-1);
    if(!box || x-box.r>5)spans.push(box={l:x,r:x,t:h,b:-1});
    box.r=x;box.t=Math.min(box.t,top);box.b=Math.max(box.b,bottom);
  }
  return spans.filter(b=>b.r-b.l>4).map(({l,r,t,b})=>{
    assert.ok(l>=4&&t>=4&&r+4<w&&b+4<h);
    const rect=[l-4,t-4,r-l+9,b-t+9];
    const soles=[];
    for(let y=b-Math.floor(.06*(b-t));y<=b;y++)
      for(let x=l;x<=r;x++)if(visible(x,y))soles.push(x);
    const anchor=(Math.min(...soles)+Math.max(...soles)+1)/2;
    return {rect,pivot:[(anchor-rect[0])/rect[2],(b+1-rect[1])/rect[3]]};
  });
}
async function build(){
  const records=[];
  for(const [sheet,items] of Object.entries(groups)){
    const art='art/'+sheet+'.png',bytes=fs.readFileSync(__dirname+'/'+art);
    const blob=checksum(Buffer.concat([Buffer.from('blob '+bytes.length+'\0'),bytes]),'sha1');
    const {data,info}=await sharp(bytes).raw().toBuffer({resolveWithObject:true});
    const frames=cells(data,info);
    assert.equal(frames.length,items.length,sheet);
    for(const [n,[uid,slug,title]] of items.entries()){
      const custom=uid===xof;
      const id=custom?'oc-'+slug+'-atelier':'official--'+slug;
      const original=p50.find(o=>o.uid===uid&&o.family==='original');
      const entry=p50.find(o=>o.uid===uid&&o.costumeId===id);
      assert.ok(original && (custom ? !entry : entry?.origin==='official'&&!entry.source),uid+' '+id);
      const input=sheet==='pod'?'assets/machines-pass18/virgil-survive-parts-v1.png':
        custom?'assets/combat-sprites-xof-1984/right.png':
        ['core__raiden_mgs2','core__quiet','core__old_snake'].includes(uid)?'assets/combat-sprites/'+uid+'/a-right-v1.png':
        'assets/combat-sprites-pass18/'+uid+'/right-v1.png';
      const sha=checksum(fs.readFileSync('public/cqc/'+input));
      assert.equal(sha,sheet==='pod'?'72ae00219cad71ed290b574c52cf2e8e50c0817d8d251887a91b07ec6f7cdf80':original.source.sha256);
      records.push({uid,id,label:custom?title:title+' · Adaptation',family:custom?slug:'canonical',
        name:original.character,era:original.incarnation,origin:custom?'invented':'official',
        input,inputSha256:sha,art,blob,sha256:checksum(bytes),...frames[n]});
    }
  }
  const bytes=JSON.stringify(records,null,2)+'\n',target=__dirname+'/sources.json';
  if(process.argv.includes('--write'))fs.writeFileSync(target,bytes);
  else assert.equal(fs.readFileSync(target,'utf8'),bytes);
  console.log(records.length,'poses on',Object.keys(groups).length,'sheets');
}
build().catch(err=>{console.error(err);process.exitCode=1;});
