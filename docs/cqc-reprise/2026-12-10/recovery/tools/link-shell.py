from pathlib import Path
repo=Path('/workspace/shadow-codec-ops');p=repo/'public/cqc/index.html';s=p.read_text()
def replace(old,new):
 global s
 assert s.count(old)==1,(old[:90],s.count(old));s=s.replace(old,new)
replace('const modules={originalVersus:',"const modules={veilbreak:'originals/veilbreak/index.html',atlas63:'modules/source-atlas-v063.html',archives71:'modules/classified-archives-p71.html',costumeArchives74:'modules/costume-archives-v074.html',originalVersus:")
cards='<button class="extra" data-extra="veilbreak"><b>VEILBREAK · LA DETTE DES SOLDATS</b><small>INCIDENT ORIGINAL · CAMPAGNE ET COMBATS EN ÉQUIPE</small></button><button class="extra" data-extra="atlas63"><b>ATLAS DES OPÉRATIONS</b><small>RECONNAISSANCES · LIEUX ET MATÉRIEL</small></button><button class="extra" data-extra="costumeArchives74"><b>VESTIAIRE D’ARCHIVES</b><small>TENUES CLASSÉES · VUES CONSERVÉES</small></button><button class="extra" data-extra="archives71"><b>ARCHIVES CLASSIFIÉES</b><small>RAPPORTS ET DOSSIERS ACQUIS</small></button>'
replace('<div class="extras-grid">','<div class="extras-grid">'+cards)
replace("'PARCOURS HISTORIQUES','CHRONIQUES CLASSIQUES']}","'PARCOURS HISTORIQUES','CHRONIQUES CLASSIQUES','ATLAS DES OPÉRATIONS','VESTIAIRE D’ARCHIVES','ARCHIVES CLASSIFIÉES']}")
replace("'mission','story','coreChronicles'],versus:","'mission','story','coreChronicles','atlas63','costumeArchives74','archives71'],versus:")
replace("const routeQueries={chronicles56:","const routeQueries={atlas63:['asset','episode','kind'],costumeArchives74:['uid','family'],chronicles56:")
replace("field==='uid'?/^[a-z0-9]+__[a-z0-9_]+$/:/^[a-z0-9_]+$/", "field==='uid'?/^[a-z0-9]+__[a-z0-9_]+$/:field==='asset'?/^[a-z0-9][a-z0-9_-]*$/:/^[a-z0-9_]+$/")
p.write_text(s)
p=repo/'scripts/sync-cqc-runtime.mjs';s=p.read_text();old='<a href="../index.html">Menu principal</a></nav>'
new='<a href="source-atlas-v063.html">Atlas des opérations</a><a href="costume-archives-v074.html">Vestiaire d’archives</a><a href="classified-archives-p71.html">Archives classifiées</a>'+old
assert s.count(old)==1;s=s.replace(old,new);p.write_text(s)
start=s.index('const webWorkshop = `')+len('const webWorkshop = `');end=s.index('`;',start)
(repo/'public/cqc/modules/atelier-v056.html').write_text(s[start:end])
print('Shell routes/cards, story variants, validated Atlas queries and generated web workshop linked')
