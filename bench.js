/* Evidence-aware device navigation. Generic drawings do not assert part positions. */
(()=>{
const host=document.querySelector('#workbench');if(!host)return;
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s??'').normalize('NFKC').toLowerCase().replace(/[\s-]/g,'');
const known=s=>s&&!['UNKNOWN','NOT_APPLICABLE'].includes(s);
const partsFor=id=>window.CATALOG.parts.filter(p=>p.model===id);
const models=window.CATALOG.models.filter(m=>m.kind==='laptop'&&m.status!=='pending');
const seriesFor=m=>known(m.series)?m.series:'ยังไม่จัดซีรีส์ / ข้อมูลเดิม';
const groups=[
 {id:'case',name:'ตัวถัง / บานพับ',cats:['ตัวถัง'],w:190,h:220,x:325,y:40,color:'#304765'},
 {id:'board',name:'เมนบอร์ด / บอร์ดย่อยและสาย',cats:['เมนบอร์ด','สายและบอร์ดย่อย'],w:155,h:165,x:347,y:64,color:'#1c7063'},
 {id:'cpu',name:'พัดลม / ชุดระบายความร้อน',cats:['ระบายความร้อน'],w:75,h:75,x:366,y:85,color:'#7d9ebc'},
 {id:'ram',name:'RAM',cats:['หน่วยความจำ'],w:32,h:110,x:464,y:80,color:'#32695e'},
 {id:'gpu',name:'จอภาพ / ชุดจอ',cats:['จอภาพ'],w:150,h:48,x:348,y:185,color:'#324968'},
 {id:'ssd',name:'SSD / ฮาร์ดดิสก์',cats:['ที่เก็บข้อมูล'],w:110,h:70,x:369,y:245,color:'#7288a1'},
 {id:'psu',name:'แบตเตอรี่',cats:['แบตเตอรี่'],w:135,h:68,x:350,y:318,color:'#33465e'},
 {id:'power',name:'อะแดปเตอร์ / ไฟเข้า',cats:['อะแดปเตอร์ / ไฟเข้า'],w:100,h:56,x:185,y:340,color:'#465d80'},
 {id:'io',name:'เครือข่าย / เสียง / กล้อง',cats:['เครือข่าย','เสียง','กล้อง'],w:90,h:62,x:490,y:285,color:'#32695e'},
 {id:'keyboard',name:'คีย์บอร์ด / ทัชแพด',cats:['แป้นพิมพ์ / ทัชแพด'],w:170,h:56,x:320,y:435,color:'#344a69'},
 {id:'other',name:'อุปกรณ์เสริม / อื่น ๆ',cats:['อุปกรณ์เสริม','อะไหล่อื่น / รอจัดหมวด'],w:100,h:56,x:600,y:340,color:'#546077'}
];
function categoryFor(p){
 const t=String(p.componentType||p.researchCategory||'').toLowerCase();
 if(p.category==='สายและบอร์ดย่อย')return 'board';
 if(p.category==='แบตเตอรี่'||(/battery/.test(t)&&!/board|cable/.test(t)))return 'psu';
 if(p.category==='อะแดปเตอร์ / ไฟเข้า'||p.category==='แหล่งจ่ายไฟ / แบตเตอรี่'||/adapter|power_cord|dc_in/.test(t))return 'power';
 if(p.category==='แป้นพิมพ์ / ทัชแพด'||/keyboard|touchpad|clickpad/.test(t)&&!/cable|ffc|fpc/.test(t)||/คีย์บอร์ด|แป้นพิมพ์|ทัชแพด/.test(p.name))return 'keyboard';
 return groups.find(g=>g.cats.includes(p.category))?.id||'other';
}
function uniqueRows(rows){
 // Same label model can have distinct colour, revision, service code and scope.
 return [...new Map(rows.map(r=>[JSON.stringify([r.searchCode,r.code,r.identifierVariant,r.revision,r.variant,r.scope,r.source,r.targetConfiguration,r.lookupIdentifier]),r])).values()];
}
function statsFor(rows){return {observations:rows.length,references:new Set(rows.map(r=>r.code)).size,searchable:new Set(rows.filter(r=>r.searchCode).map(r=>r.searchCode)).size};}
let modelId=models.find(m=>m.research&&partsFor(m.id).length)?.id||'';
let current=models.find(m=>m.id===modelId);
let kind=modelId?'laptop':'desktop',brand=current?.brand||'',series='',dataset='',availability='',query='';
let configurationId='',selected='',selectedExact='',exploded=false,lastFigureKey='',partQuery='',partMode='user';
const order=(a,b)=>a.localeCompare(b,'th',{numeric:true});
const option=(value,label)=>`<option value="${e(value)}">${e(label)}</option>`;
function baseModels(){return models.filter(m=>(!dataset||(dataset==='research'?m.research:!m.research))&&(!availability||(availability==='parts'?partsFor(m.id).length:window.BENCH_MODELS?.[m.id])));}
function matchingModels(){const q=norm(query);return baseModels().filter(m=>(!brand||m.brand===brand)&&(!series||seriesFor(m)===series)&&(!q||norm(m.brand+' '+m.name+' '+(m.searchText||'')).includes(q))).sort((a,b)=>order(a.name,b.name));}
function refreshSelectors(){
 const base=baseModels(),brands=[...new Set(base.map(m=>m.brand))].sort(order);
 host.querySelector('#benchBrand').innerHTML=option('','ทุกยี่ห้อ')+brands.map(b=>option(b,`${b} (${base.filter(m=>m.brand===b).length} รุ่น)`)).join('');
 if(!brands.includes(brand))brand='';host.querySelector('#benchBrand').value=brand;
 const seriesList=[...new Set(base.filter(m=>!brand||m.brand===brand).map(seriesFor))].sort(order);
 if(!seriesList.includes(series))series='';
 host.querySelector('#benchSeries').innerHTML=option('','ทุกซีรีส์')+seriesList.map(s=>option(s,s)).join('');host.querySelector('#benchSeries').value=series;
 const matches=matchingModels();
 if(!matches.some(m=>m.id===modelId)){modelId='';configurationId='';selected='';selectedExact='';}
 host.querySelector('#benchModel').innerHTML=option('',matches.length?'เลือกรุ่นหลัก':'ไม่พบรุ่นที่ตรงตัวกรอง')+matches.map(m=>{const s=statsFor(partsFor(m.id));return option(m.id,`${brand?'':m.brand+' · '}${m.baseCode||m.name} — ${s.references?s.references+' รหัสบริการ':'ยังไม่มีรหัส'}${window.BENCH_MODELS?.[m.id]?' · มีภาพ':''}${!m.research?' · ข้อมูลเดิม':''}`);}).join('');
 host.querySelector('#benchModel').value=modelId;
 const m=models.find(m=>m.id===modelId);
 host.querySelector('#benchConfiguration').innerHTML=window.BenchEvidence?.configOptions(m)||option('','ยังไม่มีข้อมูลรุ่นย่อย');host.querySelector('#benchConfiguration').value=configurationId;
 host.querySelector('#benchConfiguration').disabled=kind!=='laptop'||!m?.configurations?.length;
 for(const id of ['benchBrand','benchSeries','benchModel','benchDataset','benchAvailability','benchSearch'])host.querySelector('#'+id).disabled=kind!=='laptop';
 host.querySelector('#benchResultCount').textContent=kind==='laptop'?`พบ ${matches.length} รุ่นหลัก · ${matches.filter(m=>partsFor(m.id).length).length} รุ่นมีรหัสอ้างอิง · ${matches.filter(m=>window.BENCH_MODELS?.[m.id]).length} รุ่นมีภาพอ้างอิง`:'ภาพ Desktop ทั่วไป ไม่มีข้อมูลอะไหล่เฉพาะเครื่อง';
 
}
function decoration(p){
 if(p.id==='cpu')return '<circle cx="37" cy="37" r="29" fill="#102844"/><path d="M37 12V62M12 37H62M19 19L55 55M19 55L55 19" stroke="#8daeca" stroke-width="7"/>';
 if(p.id==='ram')return [10,35,60,85].map(y=>`<rect x="7" y="${y}" width="18" height="16" rx="2" fill="#10283e"/>`).join('');
 if(p.id==='board')return '<rect x="15" y="14" width="55" height="55" fill="#183448" stroke="#76b5ad"/><path d="M15 85H135M15 105H120M15 125H130" stroke="#85c2ac" stroke-width="5"/>';
 if(p.id==='ssd')return '<circle cx="35" cy="35" r="23" fill="#a8b9cc"/><rect x="72" y="12" width="25" height="45" rx="3" fill="#203b56"/>';
 return `<path d="M12 15H${p.w-12}M12 27H${p.w-12}" stroke="#7e9cba" stroke-width="4"/>`;
}
function mount(){
 host.innerHTML=`<div class="bench-filter-panel">
 <div class="bench-model-path"><label><span>ยี่ห้อ</span><select id="benchBrand"></select></label><label><span>ซีรีส์</span><select id="benchSeries"></select></label><label><span>รุ่นหลัก</span><select id="benchModel"></select></label><label><span>รุ่นย่อย / Product Number / SKU</span><select id="benchConfiguration"></select></label><label class="bench-search-label"><span>ค้นหารุ่น / SKU</span><input id="benchSearch" type="search" autocomplete="off" placeholder="ค้นหาภายในยี่ห้อและซีรีส์ที่เลือก"></label></div>
 <details class="bench-more-filters"><summary>ตัวเลือกเพิ่มเติม</summary><div class="bench-filter-top"><label><span>ประเภทเครื่อง</span><select id="benchKind">${option('laptop','โน้ตบุ๊ก')}${option('desktop','Desktop — ภาพทั่วไป')}</select></label><label><span>ชุดข้อมูล</span><select id="benchDataset">${option('','ข้อมูลวิจัยและข้อมูลเดิม')}${option('research','ข้อมูลวิจัย')}${option('legacy','ข้อมูลเดิม')}</select></label><label><span>ความพร้อมข้อมูล</span><select id="benchAvailability">${option('','ทุกรุ่นในทะเบียน')}${option('parts','มีรหัสอะไหล่อ้างอิง')}${option('image','มีภาพภายในอ้างอิง')}</select></label></div></details>
 <div class="bench-filter-foot"><p id="benchResultCount" role="status"></p><button id="benchReset" class="copy">ล้างตัวเลือก</button></div></div>
 <div id="benchSelection" class="bench-selection"></div>
 <details class="bench-visual" open><summary>ภาพเครื่อง 2D <span id="benchBadge"></span></summary><div class="bench-toolbar bench-actions"><button id="benchToggle" class="copy" aria-pressed="false">กระจายหมวด</button></div>
 <div class="bench-stage"><div class="bench-state" id="benchState"></div><div id="benchFigure" hidden></div><svg id="benchSvg" viewBox="0 0 860 530" role="group" aria-label="ภาพประเภทชิ้นส่วนทั่วไป ไม่ใช่ตำแหน่งภายในของเครื่องที่เลือก"><rect x="321" y="35" width="264" height="370" rx="14" fill="none" stroke="#4e6c91" stroke-dasharray="7 7"/>${groups.map(p=>`<g role="button" tabindex="0" data-bench-part="${p.id}" aria-label="${e(p.name)}" aria-pressed="false" class="bench-part"><rect class="component-body" width="${p.w}" height="${p.h}" rx="7" fill="${p.color}" stroke="#8faaca" stroke-width="1.5"/>${decoration(p)}<text class="bench-label" x="${p.w/2}" y="${p.h+24}" text-anchor="middle">${e(p.name)}</text></g>`).join('')}</svg><p id="benchImageNote"></p></div></details>
 <div id="benchScope"></div><section class="bench-topics" aria-labelledby="benchPartsHeading"><div class="bench-code-search"><label for="benchPartQuery">ค้นหาอะไหล่ในเครื่องนี้<input type="search" id="benchPartQuery" placeholder="เช่น AP19B5K" autocomplete="off"></label><label for="benchPartMode">รูปแบบรหัส<select id="benchPartMode">${window.ResearchUI?.searchModeOptions('user','parts')||'<option value="user">รหัส User</option>'}</select></label><p id="benchPartHint">${window.ResearchUI?.searchHint('user')||''}</p></div><div class="bench-topics-heading"><h2 id="benchPartsHeading">เลือกหมวดอะไหล่</h2><p id="benchPartStatus" role="status" aria-live="polite"></p></div><div id="benchInfo"></div><p class="bench-caption">ข้อมูลเบื้องต้น รอตรวจยืนยัน · เทียบฉลากและสเปกกับชิ้นเดิมก่อนสั่งซื้อ</p></section>`;
 host.querySelector('#benchKind').value=kind;refreshSelectors();draw();
}
function draw(){
 groups.forEach((p,i)=>{const g=host.querySelector('g[data-bench-part="'+p.id+'"]'),scale=exploded?Math.min(1,145/p.w,110/p.h):1;const x=exploded?25+(i%4)*211+(165-p.w*scale)/2:p.x,y=exploded?25+Math.floor(i/4)*165:p.y;g.setAttribute('transform',`translate(${x} ${y}) scale(${scale})`);g.classList.toggle('selected',p.id===selected);g.setAttribute('aria-pressed',String(p.id===selected));});
 const model=models.find(m=>m.id===modelId),cfg=model?.configurations?.find(c=>c.id===configurationId);
 const familyRows=model?partsFor(model.id):[],allRows=model?(window.BenchEvidence?window.BenchEvidence.scopedRows(model,configurationId):familyRows):[];
 const matches=allRows.filter(r=>!partQuery||window.ResearchUI?.matchesPart(r,partQuery,partMode));if(partQuery&&!matches.some(r=>categoryFor(r)===selected)){selected=matches.length?categoryFor(matches[0]):'';selectedExact='';}
 const rows=matches.filter(r=>selected&&categoryFor(r)===selected).filter(r=>!selectedExact||r.componentType===selectedExact||selectedExact==='battery'&&categoryFor(r)==='psu').sort((a,b)=>Number(!!b.searchCode)-Number(!!a.searchCode));
 const p=groups.find(g=>g.id===selected),profile=window.BENCH_MODELS?.[modelId],stats=statsFor(allRows);
 host.querySelector('#benchBadge').textContent=profile?'มีภาพอ้างอิงระดับรุ่น':'ภาพประเภทชิ้นส่วนทั่วไป';host.querySelector('#benchSvg').classList.toggle('bench-hidden',!!profile);host.querySelector('#benchSvg').classList.toggle('exploded',exploded);host.querySelector('#benchFigure').hidden=!profile;
 const figureKey=(modelId||'generic')+':'+exploded;if(window.BenchEvidence&&lastFigureKey!==figureKey){host.querySelector('#benchFigure').innerHTML=window.BenchEvidence.figure(model,exploded);lastFigureKey=figureKey;}
 host.querySelector('#benchState').textContent=profile?'ภาพอ้างอิงระดับรุ่น · ยังไม่ยืนยันเครื่องตาม SKU':exploded?'แผนหมวดอะไหล่ทั่วไป':'ภาพหมวดอะไหล่ทั่วไป';
 host.querySelector('#benchImageNote').textContent=profile?'ภาพตรงกลุ่มรุ่นจากคู่มือผู้ผลิต ตำแหน่งใช้เลือกหมวด ไม่ได้ยืนยันรหัสของชิ้นในภาพหรือของ SKU ที่เลือก':'ภาพภายในรุ่นนี้ยังไม่เปิดเผยแพร่ ใช้ผังทั่วไปเพื่อเลือกหมวด ภาพทั่วไปใช้เลือกหมวด ไม่แสดงตำแหน่งจริงภายในโน้ตบุ๊ก';
 host.querySelector('#benchToggle').disabled=!!profile&&!profile.explodedImage;host.querySelector('#benchToggle').textContent=profile?(profile.explodedImage?(exploded?'ภาพภายใน ↙':'ผังแยกชิ้นตรงรุ่น ↗'):'ภาพภายในอ้างอิง'):(exploded?'รวมหมวด ↙':'กระจายหมวด ↗');host.querySelector('#benchToggle').setAttribute('aria-pressed',String(exploded));
 host.querySelector('#benchSelection').innerHTML=model?`<div class="bench-selected-title"><small>${e(model.brand)} / ${e(seriesFor(model))}</small><h3>${e(model.name)}</h3><p>${cfg?'รุ่นย่อย: '+e(cfg.label)+' · '+e(cfg.region||'UNKNOWN'):'หลักฐานระดับกลุ่มรุ่น · ตัวเลือกอาจต่างกันตาม SKU'}</p>${cfg?window.ResearchUI?.configurationWarnings(cfg)||'':(model.configurations||[]).some(c=>c.conflicts?.length)?'<p class="bench-conflict-hint">บางรุ่นย่อยมีสเปกขัดแย้ง เลือกรุ่นย่อยเพื่อดูข้อที่รอตรวจ</p>':''}</div><p class="bench-coverage">${stats.searchable} รหัสตัวอะไหล่ · ${stats.references} รหัสบริการอ้างอิง</p>`:`<div><h3>${kind==='desktop'?'Desktop — ภาพทั่วไป':'เลือกรุ่นเครื่อง'}</h3><p>${kind==='desktop'?'ไม่มีรหัสอะไหล่เฉพาะรุ่นสำหรับภาพนี้':'เลือกยี่ห้อ ซีรีส์ และรุ่นด้านบน'}</p></div>`;
 host.querySelector('#benchScope').innerHTML=configurationId?`<div class="note bench-scope-note">${allRows.length?'รายการจากผลค้นรุ่นย่อยนี้ยังเป็นหลักฐานระดับ family ไม่ยืนยันการติดตั้งจริง':'ยังไม่มีหลักฐานผูกรหัสอะไหล่กับรุ่นย่อยนี้โดยเฉพาะ'}${familyRows.length?'<button class="copy" data-bench-family="true">ดูตัวเลือกในคู่มือระดับรุ่น</button>':''}</div>`:'';
 host.querySelector('#benchPartQuery').placeholder=window.ResearchUI?.searchPlaceholder(partMode)||'';host.querySelector('#benchPartQuery').disabled=!model;host.querySelector('#benchPartMode').disabled=!model;
 host.querySelector('#benchPartHint').textContent=window.ResearchUI?.searchHint(partMode)||'';
 host.querySelector('#benchPartStatus').textContent=partQuery?`พบ ${matches.length} รายการจากรหัสที่ค้น`:p?`${p.name} · ${rows.length} รายการ`:model?'กดชื่อหมวดหรือจุดบนภาพเพื่อดูข้อมูล':'เลือกรุ่นเครื่องก่อนดูอะไหล่';
 host.querySelector('#benchInfo').innerHTML=groups.filter(g=>!partQuery||matches.some(r=>categoryFor(r)===g.id)).map(g=>{
  const open=selected===g.id,count=matches.filter(r=>categoryFor(r)===g.id).length;
  return `<section class="bench-topic"><h3><button id="benchTopic-${g.id}" class="bench-topic-button" data-bench-part="${g.id}" data-bench-topic="true" aria-expanded="${open}" aria-controls="benchPanel-${g.id}" ${!model?'disabled':''}><span>${e(g.name)}</span><span class="bench-topic-count">${count?count+' รายการ':'ยังไม่มีข้อมูล'}</span><span class="bench-topic-chevron" aria-hidden="true">${open?'−':'+'}</span></button></h3><div id="benchPanel-${g.id}" class="bench-topic-panel" role="region" aria-labelledby="benchTopic-${g.id}" ${open?'':'hidden'}>${open?(rows.length?rows.map(r=>window.BenchEvidence?window.BenchEvidence.codeCard(r,partMode):`<article class="bench-part-row"><h4>${e(r.name)}</h4><code>${e(r.code)}</code><small>${e(r.condition)}</small></article>`).join(''):'<p class="bench-topic-empty">ยังไม่มีข้อมูลในขอบเขตนี้</p>'):''}</div></section>`;
 }).join('')||(partQuery?'<p class="bench-topic-empty">ไม่พบรหัสในขอบเขตที่เลือก ลองเปลี่ยนรูปแบบรหัสหรือตรวจรหัสบนชิ้นเดิม</p>':'');

}
function selectTopic(id,exact='',toggle=false){
 if(toggle&&selected===id){selected='';selectedExact='';}else{selected=id;selectedExact=exact;}
 draw();
 const heading=host.querySelector('#benchTopic-'+id);
 heading?.focus?.({preventScroll:true});
 heading?.scrollIntoView?.({behavior:typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
}
function clearSelection(){partQuery='';host.querySelector('#benchPartQuery').value='';modelId='';configurationId='';selected='';selectedExact='';exploded=false;}
host.addEventListener('click',ev=>{
 const p=ev.target.closest('[data-bench-part]');if(p?.dataset?.benchPart){selectTopic(p.dataset.benchPart,p.dataset.benchExact||'',!!p.dataset.benchTopic);return;}
 if(ev.target.id==='benchToggle'){exploded=!exploded;draw();}
 if(ev.target.closest('[data-bench-family]')){configurationId='';refreshSelectors();draw();}
 if(ev.target.id==='benchReset'){kind='laptop';brand='';series='';dataset='';availability='';query='';clearSelection();for(const id of ['benchDataset','benchAvailability','benchSearch'])host.querySelector('#'+id).value='';host.querySelector('#benchKind').value=kind;refreshSelectors();draw();}
});
host.addEventListener('keydown',ev=>{if(['Enter',' '].includes(ev.key)&&ev.target.matches('g[data-bench-part]')){ev.preventDefault();selectTopic(ev.target.dataset.benchPart,ev.target.dataset.benchExact||'');}});
host.addEventListener('input',ev=>{if(ev.target.id==='benchPartQuery'){partQuery=ev.target.value.trim();selectedExact='';draw();return;}if(ev.target.id==='benchSearch'){query=ev.target.value;refreshSelectors();draw();}});
host.addEventListener('change',ev=>{
 const id=ev.target.id,value=ev.target.value;if(id==='benchPartMode'){partMode=value;draw();return;}if(id==='benchConfiguration'){configurationId=value;draw();return;}
 if(id==='benchModel'){const m=models.find(m=>m.id===value);clearSelection();modelId=m?.id||'';if(m){kind='laptop';brand=m.brand;if(series&&series!==seriesFor(m))series='';host.querySelector('#benchKind').value=kind;}}
 else if(id==='benchBrand'){brand=value;series='';clearSelection();}else if(id==='benchSeries'){series=value;clearSelection();}else if(id==='benchDataset'){dataset=value;clearSelection();}else if(id==='benchAvailability'){availability=value;clearSelection();}else if(id==='benchKind'){kind=value;clearSelection();}else return;
 refreshSelectors();draw();
});
window.BenchNavigation={seriesFor,categoryFor,uniqueRows,statsFor,models:()=>models.slice()};mount();
})();
