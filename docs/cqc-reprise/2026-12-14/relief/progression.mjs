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
    assert.equal(await p.locator('#release').innerText(),'Vigie');
    assert.equal(await p.locator('#batch').innerText(),'48 tenues de 8 incarnations');
    assert.equal(await p.locator('#cards article').count(),4);
    assert.match(await p.locator('#cards article').first().textContent(),/100 %/);
    assert.match(await p.locator('#cards article').nth(1).textContent(),/42,12/);
    assert.match(await p.locator('#complete').textContent(),/1\s137 tenues.*1\s133 ont les six poses.*4 reposent sur des pièces/);
    assert.equal(await p.locator('#full button').count(),121);
    await p.locator('#completed summary').click();
    for(const b of await p.locator('#full button').all()){
      const size=Number((await b.textContent()).split('/').pop());
      await b.click();
      await results(size);
      await fit();
    }
    assert.equal(await p.locator('#shortlist button').count(),11);
    assert.match(await p.locator('#target').textContent(),/66 tenues.*11 prochains profils/);
    await p.locator('#priority summary').click();
    assert.equal(await p.locator('#full').isVisible(),false);
    await tab('Voir les 66 tenues prioritaires');
    await results(66);
    assert.match(await p.locator('#who').innerText(),/11 profils à 25 %/);
    await p.selectOption('#group',{label:'OF'});
    await results(0);
    await p.selectOption('#group',{label:'OC'});
    await results(66);
    await p.fill('#search','chico');
    await results(6);
    await tab('Effacer');
    await results(66);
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
    await results(8);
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
    await results(1991);
    await tab('Suivant');
    assert.match(await p.locator('#page').innerText(),/^2 /);
    await p.selectOption('#group',{label:'OC'});
    await results(1745);
    await p.selectOption('#family',{label:'Zombie'});
    await results(253);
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
    await tab('Séquences Vigie');
    await results(48);
    assert.match(await p.locator('#title').innerText(),/288 dessins.*480 commandes/);
    const sheets=()=>p.locator('#rows tr td:nth-child(2) small').allTextContents();
    const first=await sheets();
    await tab('Suivant');
    assert.deepEqual([...first,...await sheets()],Array.from({length:48},(_,i)=>'Planche '+(670+i)));
    await p.fill('#search','planche 717');
    await results(1);
    assert.match(await p.locator('#rows').textContent(),/MANTIS.*Zombie/i);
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
    await checkPhases('Garde');
    assert.match(await p.locator('#scope').textContent(),/48 créations.*P50/);
    assert.equal(await p.locator('#source').isVisible(),false);
    for(const [label,move] of [
      ['SOLID SNAKE — MG1','Pistolet d’Outer Heaven'],['RUNNING MAN','Sprint visible — adaptation'],
      ['RED BLASTER','Grenade à la main — adaptation'],['JUNGLE EVIL','Tir conventionnel — adaptation'],
      ['SNAKE — AC!D MOBILE','Carte arme Mobile'],['CLOWN','Carte dissimulée'],
      ['LUCY / LUCINDA','Outil de proximité'],['PSYCHO MANTIS — TWIN SNAKES','Débris télékinétiques — Remake']]){
      await p.fill('#search',move);
      await results(6);
      const slot=p.locator('#rows tr').first().locator('details').last();
      await slot.locator('summary').click();
      assert.equal(await slot.locator('strong').first().innerText(),'Spécial · '+move+' · J1 I');
      await fit();
      await tab('Effacer');
      await p.selectOption('#group',{label});
      await results(6);
      await checkPhases('Garde');
      await p.fill('#search','dite');
      await results(1);
      assert.match(await p.locator('#rows').textContent(),new RegExp(label));
      await fit();
      await tab('Effacer');
    }
    for(const [label,count] of [['Rétro',1],['Tenue de soirée',8],['Dité',8],['Zombie',8],
      ['Furry',8],['Metal Gear',8],['Châssis cybernétique',7]]){
      await p.selectOption('#family',{label});
      await results(count);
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
    await results(1137);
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
    await fit();
    for(const [label,expected] of [['OC',2603],['OF',384],['Avec gestes',1030],['Adaptations',7],['Arsenal',1]]){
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
