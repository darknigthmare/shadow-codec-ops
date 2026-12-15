// node progression.mjs /chemin/vers/le/bilan.html
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

const browser=await chromium.launch({executablePath:process.env.CQC_BROWSER_PATH||'/usr/bin/chromium'});
try {
  for (const width of [320,390,768,1280]) {
    const p=await browser.newPage({viewport:{width,height:800},offline:true});
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.setContent(readFileSync(process.argv[2],'utf8'));
    const fit=async()=>assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
    const results=async expected=>assert.equal(await p.locator('#count').innerText(),
      expected.toLocaleString('fr-FR')+(expected===1?' résultat':' résultats'));
    const tab=async name=>p.getByRole('button',{name,exact:true}).click();
    const checkGestures=async()=>{
      const panel=p.locator('#rows details').first();
      await panel.locator('summary').click();
      assert.equal(await panel.locator('dd').count(),10);
      assert.ok((await panel.locator('dd').allTextContents()).every(n=>Number(n)>=2));
      await fit();
      await panel.locator('summary').click();
    };
    await fit();
    assert.equal(await p.locator('#batch').innerText(),'55 tenues de 9 personnages');
    assert.equal(await p.locator('#cards article').count(),4);
    assert.match(await p.locator('#cards article').first().textContent(),/100 %/);
    assert.match(await p.locator('#cards article').nth(1).textContent(),/27,15/);
    assert.match(await p.locator('#complete').textContent(),/386 tenues/);
    assert.equal(await p.locator('#full button').count(),34);
    await p.locator('#completed summary').click();
    for(const b of await p.locator('#full button').all()){
      const size=Number((await b.textContent()).split('/').pop());
      await b.click();
      await results(size);
      await fit();
    }
    assert.equal(await p.locator('#shortlist button').count(),5);
    assert.match(await p.locator('#target').textContent(),/33 tenues/);
    await p.locator('#priority summary').click();
    assert.equal(await p.locator('#full').isVisible(),false);
    for(const button of await p.locator('#shortlist button').all()){
      const [,a,b]=(await button.innerText()).match(/(\d+)\/(\d+)/);
      await button.click();
      await results(Number(b)-Number(a));
      await fit();
      await tab('Retour à la liste');
      assert.ok(await button.evaluate(el=>el===document.activeElement));
      assert.equal(await p.locator('#group').inputValue(),'Plus proches de 100 %');
    }
    await tab('Personnages');
    await results(382);
    await p.selectOption('#group',{label:'IA commune'});
    await results(297);
    await p.selectOption('#group',{label:'IA dédiée'});
    await results(85);
    await p.selectOption('#group',{label:'Gains de la passe'});
    await results(9);
    await fit();
    await p.selectOption('#group',{label:'Plus proches de 100 %'});
    assert.match(await p.locator('#rows tr').first().textContent(),/JOHNNY.*40 %/);
    await p.locator('#rows tr button').first().click();
    await results(6);
    assert.match(await p.locator('#who').innerText(),/MGS4/);
    await p.fill('#search','aucune');
    await results(0);
    await tab('Effacer');
    await results(6);
    await tab('Retour à la liste');
    assert.equal(await p.locator('#group').inputValue(),'Plus proches de 100 %');
    assert.ok(await p.locator('#rows tr button').first().evaluate(b=>document.activeElement===b));
    await tab('À animer');
    await results(2506);
    await tab('Suivant');
    assert.match(await p.locator('#page').innerText(),/^2 /);
    await p.selectOption('#group',{label:'OC'});
    await results(2212);
    await p.selectOption('#family',{label:'Zombie'});
    await results(339);
    await p.fill('#search','aucun-sprite-ici');
    await results(0);
    assert.equal(await p.locator('#empty').isVisible(),true);
    await tab('Effacer');
    await p.fill('#search','core__solidus');
    assert.ok(await p.locator('#rows tr').count()>0);
    await fit();
    await tab('Nouvelles séquences');
    await results(55);
    assert.match(await p.locator('#title').innerText(),/372 dessins/);
    await checkGestures();
    const phases=p.locator('#rows tr').first().locator('details').last();
    await phases.locator('summary').click();
    assert.equal(await phases.locator('p').count(),5);
    assert.ok((await phases.locator('p').allTextContents()).every(t=>t.split(' → ').length===3));
    await fit();
    await phases.locator('summary').click();
    assert.match(await p.locator('#rising').textContent(),/48 avec 288 dessins depuis 1dbf17e9/);
    await p.selectOption('#family',{label:'Rising · deux directions'});
    await results(7);
    await fit();
    assert.ok((await p.locator('#rows tr td:nth-child(4)').allTextContents()).every(v=>v==='+12'));
    await p.selectOption('#family',{label:'Élan · depuis Rising'});
    await results(48);
    await p.selectOption('#group',{label:'OF'});
    await results(8);
    await p.selectOption('#family',{label:'Les deux lots'});
    await p.selectOption('#group',{label:'OF'});
    await results(15);
    await p.selectOption('#group',{label:'OC'});
    await results(40);
    await p.fill('#search','FoRTuNe');
    await results(5);
    await tab('Profils complets');
    await results(386);
    await checkGestures();
    await p.fill('#search','nouveaux gestes');
    await results(55);
    await fit();
    await tab('Voir les 55 gains de gestes');
    await results(55);
    assert.match(await p.locator('#rows tr').first().textContent(),/Nouveaux/);
    await fit();
    await tab('Voir les 3 adaptations de 2c1d2022');
    await results(3);
    await fit();
    await tab('Catalogue P50');
    await results(2987);
    await fit();
    for(const [label,expected] of [['OC',2603],['OF',384],['Avec gestes',527],['Adaptations',7],['Arsenal',1]]){
      await p.selectOption('#group',{label});
      await results(expected);
      await fit();
    }
    assert.match(await p.locator('#rows').innerText(),/R-00/);
    await p.selectOption('#group',{label:'Adaptations de 2c1d2022'});
    await results(3);
    await p.fill('#search','paz');
    await results(2);
    assert.deepEqual(await p.locator('#rows tr td:last-child').allTextContents(),['Nouveaux','Nouveaux']);
    await p.fill('#search','official--x-raiden-substance');
    await results(1);
    assert.match(await p.locator('#rows').innerText(),/Évasion VR/);
    assert.equal(await p.locator('#rows tr td:last-child').textContent(),'Non');
    await p.fill('#search','official--pilote-zeke-adaptation');
    await results(1);
    await tab('Effacer');
    await results(2987);
    await fit();
    assert.deepEqual(errors,[]);
    console.log(width,'OK');
    await p.close();
  }
} finally {
  await browser.close();
}
