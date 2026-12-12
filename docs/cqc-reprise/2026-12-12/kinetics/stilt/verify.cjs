// Run from the repository root with Node and Playwright installed.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');
const source = 'public/cqc/originals/veilbreak/';
const out = __dirname + '/';
const labels = ['rest','prepare','low','recovery','guard','recoil','step-a','step-b','stopped'];
const poses = [{},{windup:.695},{strike:.5,phase:2,actor:{attack:{def:{level:'low'}}}},
  {recover:.45},{guard:true},{hit:true},{walk:.66},{walk:3.13},{dead:true}];

(async () => {
  const executablePath = fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined;
  const browser = await chromium.launch({executablePath});
  try {
    const page = await browser.newPage();
    await page.route('https://stilt.test/**', route => {
      const file = new URL(route.request().url()).pathname;
      if (file === '/') return route.fulfill({body:'<!doctype html><canvas></canvas>',contentType:'text/html'});
      if (!/^\/originals\/veilbreak\/assets\/rigs\/stilt\/[A-Za-z]+\.png$/.test(file)) return route.abort();
      return route.fulfill({path:'public/cqc'+file,contentType:'image/png'});
    });
    await page.goto('https://stilt.test/');
    for (const script of ['rig-joints.js','stilt-rig.js']) await page.addScriptTag({path:source+script});
    const result = await page.evaluate(async poses => {
      const canvas = document.querySelector('canvas'), ctx = canvas.getContext('2d',{willReadFrequently:true});
      const rig = VeilbreakStilt, images = {};
      await Promise.all(Object.entries(rig.assets).map(async ([name,path]) => {
        const image = new Image();
        image.src = '/'+path;
        await image.decode();
        images[name] = image;
      }));
      const base = {width:1496,height:1000,frame:0,walk:null,direction:1};
      const jpeg = () => canvas.toDataURL('image/jpeg',.94).split(',')[1];
      function sheet(cols,rows,specs) {
        canvas.width=1600;
        canvas.height=1100;
        const h = cols===1?920:288, w=h*1.496;
        const cellW=canvas.width/cols,cellH=canvas.height/rows;
        ctx.fillStyle='#414750';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.imageSmoothingQuality='high';
        specs.forEach((spec,i)=>{
          ctx.save();
          ctx.translate(i%cols*cellW+(cellW-w)/2,Math.floor(i/cols)*cellH+(cellH-h)*.68);
          ctx.fillStyle='#313840';ctx.fillRect(0,0,w,h);
          ctx.fillStyle='#778080';ctx.fillRect(-10,h,w+20,2);
          rig.draw(ctx,images,{...base,...spec,width:w,height:h});
          ctx.restore();
        });
        return jpeg();
      }
      const captures = {rest:sheet(1,1,[{}]),contact:sheet(1,1,[{strike:.7}]),poses:sheet(3,3,poses)};

      // Measure real output pixels, in isolation, at combat scale.
      const footprints=[];
      canvas.width=900;canvas.height=600;
      for(const spec of poses){
        ctx.clearRect(0,0,900,600);
        ctx.save();ctx.translate(100,100);
        rig.draw(ctx,images,{...base,...spec,width:665.72,height:445});
        ctx.restore();
        const pixels=ctx.getImageData(0,0,900,600).data;
        let x0=900,x1=0,y0=600,y1=0;
        for(let i=3;i<pixels.length;i+=4){
          if(pixels[i]<96)continue;
          const p=i>>2, x=p%900, y=Math.floor(p/900);
          x0=Math.min(x,x0);x1=Math.max(x,x1);y0=Math.min(y,y0);y1=Math.max(y,y1);
        }
        footprints.push({left:x0-100,right:x1-100,top:y0-100,ground:y1-99});
      }

      // Audit actual canvas transforms for each physical connection. Intercept
      // image submission only, avoiding thousands of identical GPU texture draws.
      const transforms=[];
      ctx.drawImage=function(image,x,y){transforms.push(this.getTransform().translate(x,y));};
      ctx.fillRect=()=>{};
      const stats={poses:0,links:0,maxGap:0,maxScaleChange:0,maxGroundError:0,maxSlip:0,maxHomeError:0,maxRailGap:0};
      let baseline;
      function measure(spec) {
        transforms.length=0;
        rig.draw(ctx,images,{...base,...spec});
        if(!ctx.getTransform().isIdentity||transforms.length!==19)throw Error('draw contract');
        const parts=transforms.map(m=>(x,y)=>m.transformPoint({x,y}));
        const [ff,fs,ft,fl,body,boomB,,rB,lB,wristB,foot,shin,thigh,link,boomA,,rA,lA,wristA]=parts;
        const gaps=[
          [body(850,1243),ft(150,246)],[ft(972,871),fl(1774,331)],
          [fl(346,430),fs(395,220)],[fs(1059,896),ff(1026,279)],
          [body(252,1235),thigh(984,300)],[thigh(128,1250),link(1774,331)],
          [link(346,430),shin(792,211)],[shin(109,1608),foot(858,226)],
          [body(1044,647),boomB(112,168)],[boomB(1965,668),wristB(972,98)],
          [wristB(271,572),lB(464,251)],[wristB(1808,563),rB(702,174)],
          [body(151,614),boomA(2066,470)],[boomA(326,601),wristA(972,98)],
          [wristA(271,572),lA(464,251)],[wristA(1808,563),rA(702,174)]
        ];
        for(const [a,b] of gaps)stats.maxGap=Math.max(stats.maxGap,Math.hypot(a.x-b.x,a.y-b.y));
        if(!baseline)baseline=transforms.map(m=>Math.hypot(m.a,m.b));
        transforms.forEach((m,i)=>{
          stats.maxScaleChange=Math.max(stats.maxScaleChange,
            Math.abs(baseline[i]-Math.hypot(m.a,m.b)),Math.abs(baseline[i]-Math.hypot(m.c,m.d)));
        });
        // The two ballast shoes are constrained to their inclined tracks.
        for(const [parent,weight,x,y,slope] of [[5,6,1650,274,.126],[14,15,658,119,.15]]){
          const p=transforms[parent].inverse().transformPoint(parts[weight](882,734));
          stats.maxRailGap=Math.max(stats.maxRailGap,Math.abs((p.y-y)-slope*(p.x-x)));
        }
        const soles=[ff(1030,681),foot(971,799)];
        stats.maxGroundError=Math.max(stats.maxGroundError,Math.abs(1000-Math.max(...soles.map(s=>s.y))));
        if(spec.settle===1){
          const centre=.47*base.width;
          stats.maxHomeError=Math.max(stats.maxHomeError,Math.abs(soles[0].x-centre-386),
            Math.abs(soles[1].x-centre+386),Math.abs(soles[0].y-1000),Math.abs(soles[1].y-1000));
        }
        stats.poses++;stats.links+=gaps.length;
        return soles;
      }
      for(const pose of poses)measure(pose);
      for(const direction of [1,-1]){
        let previous=null;
        for(let i=0;i<=720;i++){
          const walk=i*Math.PI/120;
          const soles=measure({walk,direction,frame:i,phase:i%3});
          if(previous)soles.forEach((s,j)=>{
            if(Math.abs(s.y-1000)<.0002 && Math.abs(previous[j].y-1000)<.0002)
              stats.maxSlip=Math.max(stats.maxSlip,Math.abs(s.x-previous[j].x+direction*220/240));
          });
          previous=soles;
          if(i%30===0)for(let f=1;f<=16;f++)measure({walk,direction,settle:f/16,frame:i+f});
        }
      }
      for(let i=0;i<=100;i++){
        const f=i/100;
        for(const pose of [{windup:f},{strike:f},{recover:f},{kick:f},{brace:f},{dead:true,collapse:f}]){
          measure({...pose,frame:i});
        }
      }
      return {captures,footprints,stats};
    },poses);
    const {captures,...report}=result;
    console.log(report);
    const {maxGap,maxScaleChange,maxGroundError,maxSlip}=result.stats;
    assert.ok(maxGap < .002 && maxScaleChange < .000001);
    assert.ok(maxGroundError < .002 && maxSlip < .002);
    assert.ok(result.stats.maxRailGap < .002 && result.stats.maxHomeError < .002);
    assert.ok(report.footprints.every(box=>Math.abs(box.ground-445)<=1 &&
      box.left>=0 && box.right<666 && box.top>=0));
    if(!process.argv.includes('--write'))return;
    for(const [key,data] of Object.entries(captures))fs.writeFileSync(out+key+'.jpg',Buffer.from(data,'base64'));
    fs.writeFileSync(out+'browser.json',JSON.stringify({chromium:browser.version(),labels,...report},null,2)+'\n');
  } finally {await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
