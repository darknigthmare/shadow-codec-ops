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
    assert.equal(await p.locator('#release').innerText(),'Escale');
    assert.equal(await p.locator('header span').textContent(),'26 décembre 2026');
    assert.match(await p.title(),/au 26 décembre 2026$/);
    assert.equal(await p.locator('#batch').innerText(),'48 tenues de 8 incarnations');
    assert.equal(await p.locator('#cards article').count(),4);
    assert.match(await p.locator('#cards article').first().textContent(),/100 %/);
    assert.match(await p.locator('#cards article').nth(1).textContent(),/52,18/);
    assert.match(await p.locator('#complete').textContent(),/1\s573 tenues.*1\s568 ont les six poses.*5 reposent sur des pièces/);
    assert.equal(await p.locator('#full button').count(),171);
    await p.locator('#completed summary').click();
    for(const b of await p.locator('#full button').all()){
      const size=Number((await b.textContent()).split('/').pop());
      await b.click();
      await results(size);
      await fit();
    }
    const labels=await p.locator('#group option').allTextContents();
    assert.equal(new Set(labels).size,172);
    assert.ok(labels.includes('OLGA — TANKER · MGS2')&&labels.includes('OLGA — NINJA · MGS2'));
    assert.equal(await p.locator('#shortlist button').count(),21);
    assert.match(await p.locator('#target').textContent(),/126 tenues.*21 prochains profils/);
    await p.locator('#priority summary').click();
    assert.equal(await p.locator('#full').isVisible(),false);
    await tab('Voir les 126 tenues prioritaires');
    await results(126);
    assert.match(await p.locator('#who').innerText(),/21 profils.*14,29 %/);
    await p.selectOption('#group',{label:'OF'});
    await results(0);
    await p.selectOption('#group',{label:'OC'});
    await results(126);
    await p.fill('#search','npc53__al_ai_mgs4');
    await results(6);
    await tab('Effacer');
    await results(126);
    await tab('Retour à la liste');
    assert.ok(await p.locator('#all-priorities').evaluate(b=>b===document.activeElement));
    const priorityFamilies=await p.locator('#priority-families .more').all();
    assert.equal(priorityFamilies.length,6);
    for(const button of priorityFamilies){
      const [family,size]=(await button.innerText()).split(' · ');
      await button.click();
      await results(Number(size));
      assert.equal(await p.locator('#family').inputValue(),family);
      await fit();
      await tab('Retour à la liste');
      assert.ok(await button.evaluate(el=>el===document.activeElement));
    }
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
    await results(8);
    assert.ok((await p.locator('#rows tr').allTextContents()).every(text=>/100 %/.test(text)));
    await fit();
    await p.selectOption('#group',{label:'Plus proches de 100 %'});
    assert.match(await p.locator('#rows tr').first().textContent(),/AL AI.*14,29 %/);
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
    await results(1645);
    await tab('Suivant');
    assert.match(await p.locator('#page').innerText(),/^2 /);
    await p.selectOption('#group',{label:'OC'});
    await results(1443);
    await p.selectOption('#family',{label:'Zombie'});
    await results(211);
    await p.fill('#search','aucun-sprite-ici');
    await results(0);
    assert.equal(await p.locator('#empty').isVisible(),true);
    await tab('Effacer');
    await p.fill('#search','archive__raiden_vr');
    await results(0);
    await fit();
    await p.getByText('Historique des techniques · Éclat').click();
    await tab('Comparer les techniques');
    await results(12);
    assert.match(await p.locator('#title').textContent(),/Éclat.*72 dessins/);
    await p.selectOption('#group',{index:1});
    await results(7);
    await p.selectOption('#group',{index:2});
    await results(5);
    await tab('Effacer');
    await results(12);
    for(const row of await p.locator('#rows tr').all()){
      assert.equal(await row.locator('td').nth(3).textContent(),'5 → 7');
      await row.locator('summary').click();
      const lines=await row.locator('details p').allTextContents();
      assert.equal(lines.length,6);
      assert.ok(lines.every(text=>text.includes('dédiée') && text.includes('Avant · ')));
      assert.match(lines[0],/Léger.*Garde · 6.*Attaque dédiée · 3.*Marche · 12/);
      assert.match(lines[1],/Fort.*Accroupi · 17.*Attaque dédiée · 5.*Garde · 24/);
      await fit();
      await row.locator('summary').click();
    }
    await tab('Séquences Escale');
    await results(48);
    assert.match(await p.locator('#title').innerText(),/288 dessins.*480 commandes/);
    const sheets=()=>p.locator('#rows tr td:nth-child(2) small').allTextContents();
    const pages=await sheets();
    while(await p.locator('#next').isEnabled()){
      await tab('Suivant');
      pages.push(...await sheets());
      assert.ok(pages.length<=48);
    }
    assert.deepEqual(pages,Array.from({length:48},(_,i)=>'Planche '+(1016+i)));
    assert.equal(await p.locator('#group').isVisible(),true);
    await p.fill('#search','planche 1016');
    await results(1);
    assert.match(await p.locator('#rows').textContent(),/CHRIS.*Châssis cybernétique/);
    await p.fill('#search','planche 1063');
    await results(1);
    assert.match(await p.locator('#rows').textContent(),/CHLOE DUBOIS.*Zombie/);
    await tab('Effacer');
    await checkGestures();
    const checkPhases=async expectedUtility=>{
      const panels=p.locator('#rows tr').first().locator('details');
      assert.equal(await panels.count(),3);
      for(const i of [1,2]){
        const panel=panels.nth(i);
        await panel.locator('summary').click();
        const lines=await panel.locator('p').allTextContents();
        assert.equal(lines.length,5);
        assert.ok(lines.every(t=>t.split(' → ').length===3));
        if(i===1)assert.ok(lines.at(-1).includes(' → '+expectedUtility+' · 1 → '));
        await fit();
        await panel.locator('summary').click();
      }
    };
    assert.equal(await p.locator('#recent button').count(),8);
    for(const [label,utility] of [['CHRIS','Accroupi'],['DAN','Garde'],['MIRANDA','Garde'],
          ['NICHOLAS','Garde'],['GOODLUCK','Garde'],['ENRIQUE','Garde'],
          ['JOSEPH GRUEN','Garde'],['CHLOE DUBOIS','Accroupi']]){
      const shortcut=p.getByRole('button',{name:'Séquences · '+label,exact:true});
      if(width<=390)await shortcut.click();
      else await shortcut.press('Enter');
      await results(6);
      assert.equal(await p.locator('#group').inputValue(),label);
      assert.ok(await p.locator('#group').evaluate(b=>b===document.activeElement));
      await checkPhases(utility);
    }
    await tab('Effacer');
    await p.fill('#search','smoking');
    await results(8);
    assert.deepEqual(await sheets(),Array.from({length:8},(_,i)=>'Planche '+(1020+i*6)));
    await tab('Effacer');
    await p.fill('#search','Repos vers la droite');
    await results(48);
    const panel=p.locator('#rows details').first();
    await panel.locator('summary').click();
    assert.ok((await panel.innerText()).includes('Repos vers la droite. Les six poses de combat sont réfléchies à gauche.'));
    await fit();
    await tab('Effacer');
    assert.match(await p.locator('#scope').textContent(),/48 créations figurent au catalogue P50/);
    assert.equal(await p.locator('#source').isVisible(),false);
    for(const [move,sequence] of [
      ['Repli de Chris','Garde · 3 → Marche · 18 → Accroupi · 23'],
      ['Premiers soins','Marche · 44 → Accroupi · 1 → Garde · 38'],
      ['Trousse de Miranda','Marche · 44 → Accroupi · 1 → Garde · 38'],
      ['Barricade de Nicholas','Marche · 33 → Accroupi · 1 → Garde · 34'],
      ['Observation Goodluck','Marche · 25 → Garde · 1 → Accroupi · 30'],
      ['Glissade sous l’établi','Garde · 6 → Marche · 18 → Accroupi · 25'],
      ['Signal du convoi','Garde · 13 → Attaque · 1 → Marche · 22'],
      ['Impulsion de secours','Marche · 16 → Attaque · 5 → Garde · 29']]){
      await p.fill('#search',move);
      await results(6);
      const slot=p.locator('#rows tr').first().locator('details').last();
      await slot.locator('summary').click();
      const line=slot.locator('p').filter({hasText:move});
      assert.ok((await line.textContent()).includes(sequence));
      await fit();
      await tab('Effacer');
    }
    for(const label of ['Tenue de soirée','Zombie','Furry','Metal Gear','Châssis cybernétique','Rétro']){
      await p.selectOption('#family',{label});
      await results(8);
      await fit();
    }
    await tab('Effacer');
    await results(48);
    await p.locator('#revisions summary').click();
    const revised=await p.locator('#revised li').allTextContents();
    assert.equal(revised.length,2);
    assert.ok(revised.some(t=>/K\.-O\..*529/.test(t)));
    assert.ok(revised.some(t=>/Marche.*547/.test(t)));
    await fit();
    await tab('Profils complets');
    await results(1573);
    await p.fill('#search','archive__captain');
    await results(34);
    await p.fill('#search','archive__raiden_vr déjà animée');
    await results(10);
    await p.fill('#search','archive__snake_tts déjà animée');
    await results(11);
    await p.fill('#search','archive__snake_tts smoking');
    await results(3);
    await p.fill('#search','chloé dubois nouveaux gestes');
    await results(6);
    await tab('Effacer');
    await checkGestures();
    for(const [uid,total,parts,status] of [
      ['completion__dwarf_gekko_mgs4',7,2,'déjà animée'],['completion__mk2_mgs4',7,2,'déjà animée'],
      ['pass19__dwarf_gekko_humanoid_mgr',8,1,'déjà animée']]){
      await p.fill('#search',uid);
      await results(total);
      const assembled=p.locator('#rows tr').filter({hasText:'Pièces articulées'});
      assert.equal(await assembled.count(),parts);
      for(const row of await assembled.all()){
        assert.equal(await row.locator('td').nth(4).innerText(),'—');
        await row.locator('summary').click();
        const durations=await row.locator('dd').allTextContents();
        assert.equal(durations.length,10);
        assert.ok(durations.every(text=>/^(\d+) sur \1$/.test(text)));
        await fit();
      }
      await p.fill('#search',uid+' '+status+' dite');
      await results(1);
      await checkGestures();
    }
    await p.fill('#search','nouveaux gestes');
    await results(48);
    await fit();
    await tab('Voir les 48 gains de gestes');
    await results(48);
    assert.match(await p.locator('#rows tr').first().textContent(),/Nouveaux/);
    await fit();
    await tab('Voir les 3 adaptations de 2c1d2022');
    await results(3);
    await fit();
    await tab('Catalogue P50');
    await results(2987);
    await p.fill('#search','official--extinguished');
    await results(1);
    const names=p.locator('#rows tr td');
    assert.equal(await names.nth(1).textContent(),'État non enflammé — pose statique de présentation');
    assert.equal(await names.nth(2).textContent(),'État non enflammé');
    await tab('Effacer');
    await fit();
    for(const [label,expected] of [['OC',2603],['OF',384],['Avec gestes',1368],['Adaptations',7],['Arsenal',1]]){
      await p.selectOption('#group',{label});
      await results(expected);
      await fit();
    }
    assert.match(await p.locator('#rows').innerText(),/R-00/);
    await p.selectOption('#group',{label:'Adaptations de 2c1d2022'});
    await results(3);
    await p.fill('#search','paz');
    await results(2);
    assert.deepEqual(await p.locator('#rows tr td:last-child').allTextContents(),['Oui','Oui']);
    await p.fill('#search','official--x-raiden-substance');
    await results(1);
    assert.match(await p.locator('#rows').innerText(),/Évasion VR/);
    assert.equal(await p.locator('#rows tr td:last-child').textContent(),'Oui');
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
