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
    assert.equal(await p.locator('#release').innerText(),'Prisme');
    assert.equal(await p.locator('#batch').innerText(),'120 tenues de 20 incarnations');
    assert.equal(await p.locator('#cards article').count(),4);
    assert.match(await p.locator('#cards article').first().textContent(),/100 %/);
    assert.match(await p.locator('#cards article').nth(1).textContent(),/39,33/);
    assert.match(await p.locator('#complete').textContent(),/1\s009 tenues.*1\s005 ont les six poses.*4 reposent sur des pièces/);
    assert.equal(await p.locator('#full button').count(),105);
    await p.locator('#completed summary').click();
    for(const b of await p.locator('#full button').all()){
      const size=Number((await b.textContent()).split('/').pop());
      await b.click();
      await results(size);
      await fit();
    }
    assert.equal(await p.locator('#shortlist button').count(),27);
    assert.match(await p.locator('#target').textContent(),/162 tenues.*27 prochains profils/);
    await p.locator('#priority summary').click();
    assert.equal(await p.locator('#full').isVisible(),false);
    await tab('Voir les 162 tenues prioritaires');
    await results(162);
    assert.match(await p.locator('#who').innerText(),/27 profils à 25 %/);
    await p.selectOption('#group',{label:'OF'});
    await results(0);
    await p.selectOption('#group',{label:'OC'});
    await results(162);
    await p.fill('#search','chico');
    await results(6);
    await tab('Effacer');
    await results(162);
    await tab('Retour à la liste');
    assert.ok(await p.locator('#all-priorities').evaluate(b=>b===document.activeElement));
    const priorityFamilies=await p.locator('#priority-families .more').all();
    assert.equal(priorityFamilies.length,7);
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
    await results(20);
    await fit();
    await p.selectOption('#group',{label:'Plus proches de 100 %'});
    assert.match(await p.locator('#rows tr').first().textContent(),/CHICO.*25 %/);
    await p.locator('#rows tr button').first().click();
    await results(6);
    assert.match(await p.locator('#who').innerText(),/PEACE WALKER/);
    await p.fill('#search','aucune');
    await results(0);
    await tab('Effacer');
    await results(6);
    await tab('Retour à la liste');
    assert.equal(await p.locator('#group').inputValue(),'Plus proches de 100 %');
    assert.ok(await p.locator('#rows tr button').first().evaluate(b=>document.activeElement===b));
    await tab('À animer');
    await results(2087);
    await tab('Suivant');
    assert.match(await p.locator('#page').innerText(),/^2 /);
    await p.selectOption('#group',{label:'OC'});
    await results(1841);
    await p.selectOption('#family',{label:'Zombie'});
    await results(269);
    await p.fill('#search','aucun-sprite-ici');
    await results(0);
    assert.equal(await p.locator('#empty').isVisible(),true);
    await tab('Effacer');
    await p.fill('#search','archive__chico_pw');
    assert.ok(await p.locator('#rows tr').count()>0);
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
    await tab('Séquences Prisme');
    await results(120);
    assert.match(await p.locator('#title').innerText(),/720 dessins/);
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
    await checkPhases('Garde');
    await p.selectOption('#group',{label:'DOKTOR'});
    await results(6);
    await checkPhases('Accroupi');
    await tab('Effacer');
    assert.match(await p.locator('#scope').textContent(),/119 créations.*P50.*SETH.*hors catalogue/);
    assert.equal(await p.locator('#source').isVisible(),true);
    for(const [value,n] of [['OC',119],['OF',1],['P50',119],['Hors P50',1]]){
      await p.selectOption('#source',value);
      await results(n);
      await fit();
    }
    assert.match(await p.locator('#rows').textContent(),/SETH.*Forme humaine MSF/);
    await p.selectOption('#source','');
    for(const [label,n] of [['Tenue de soirée',7],['Dité',19],['Zombie',20],['Furry',20],['Metal Gear',20],['Châssis cybernétique',20],['Rétro',13],['Officielle ou adaptée',1]]){
      await p.selectOption('#family',{label});
      await results(n);
      await fit();
    }
    await p.selectOption('#group',{label:'ROSEMARY — MGS2'});
    await results(0);
    await p.selectOption('#family',{label:'Toutes les familles'});
    await results(6);
    await p.fill('#search','dite');
    await results(1);
    await fit();
    await p.selectOption('#group',{label:'ROSEMARY — MGS4'});
    await results(1);
    assert.match(await p.locator('#rows').textContent(),/ROSEMARY — MGS4/);
    await tab('Effacer');
    await results(120);
    await tab('Profils complets');
    await results(1009);
    await checkGestures();
    for(const uid of ['completion__dwarf_gekko_mgs4','completion__mk2_mgs4']){
      await p.fill('#search',uid);
      await results(7);
      const assembled=p.locator('#rows tr').filter({hasText:'Pièces articulées'});
      assert.equal(await assembled.count(),2);
      for(const row of await assembled.all()){
        assert.equal(await row.locator('td').nth(4).innerText(),'—');
        await row.locator('summary').click();
        const durations=await row.locator('dd').allTextContents();
        assert.equal(durations.length,10);
        assert.ok(durations.every(text=>/^(\d+) sur \1$/.test(text)));
        await fit();
      }
      await p.fill('#search',uid+' déjà animée dite');
      await results(1);
      await checkGestures();
    }
    await p.fill('#search','nouveaux gestes');
    await results(120);
    await fit();
    await tab('Voir les 119 gains de gestes');
    await results(119);
    assert.match(await p.locator('#rows tr').first().textContent(),/Nouveaux/);
    await fit();
    await tab('Voir les 3 adaptations de 2c1d2022');
    await results(3);
    await fit();
    await tab('Catalogue P50');
    await results(2987);
    await fit();
    for(const [label,expected] of [['OC',2603],['OF',384],['Avec gestes',934],['Adaptations',7],['Arsenal',1]]){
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
