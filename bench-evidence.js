/* Exact-model figure navigation and explicit observation scopes. */
(()=>{
const e=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const sourceLink=(id,label)=>{const s=window.CATALOG.sources[id];return s&&/^https?:\/\//.test(s.url)?`<a href="${e(s.url)}" target="_blank" rel="noopener noreferrer">${e(label||s.title)} ↗</a>`:'';};
function scopedRows(model,id){
 const rows=window.CATALOG.parts.filter(p=>p.model===model?.id);
 if(!id)return rows;
 const cfg=model.configurations?.find(c=>c.id===id);if(!cfg)return [];
 const identifiers=cfg.facts.filter(f=>['product_number','sku'].includes(f.field)&&f.value!=='UNKNOWN').map(f=>f.value.toUpperCase());
 return rows.filter(p=>!['BASE_MODEL_GUIDE','MODEL_FAMILY_OPTION'].includes(p.scope)&&(p.targetConfiguration===id||p.lookupIdentifier&&identifiers.includes(p.lookupIdentifier.toUpperCase())));
}
function configOptions(model){return '<option value="">กลุ่มรุ่นทั้งหมด — ตัวเลือกตามหลักฐาน</option>'+(model?.configurations||[]).map(c=>`<option value="${e(c.id)}">${e(c.label)}${c.facts.some(f=>['sku','product_number'].includes(f.field)&&f.value!=='UNKNOWN')?' · '+e(c.facts.filter(f=>['sku','product_number'].includes(f.field)&&f.value!=='UNKNOWN').map(f=>f.value).join(' / ')):''} · ${e(c.region||'UNKNOWN')}</option>`).join('');}
function codeCard(p,mode='user'){
 const info=window.ResearchUI?.codeInfo(p,mode)||window.ResearchUI?.identifierInfo(p)||{code:null,copyValue:p.code,url:'https://www.google.com/search?q='+encodeURIComponent(p.code)};
 const variant=p.identifierVariant||(p.variant&&p.variant!=='UNKNOWN'&&p.variant!==p.name?p.variant:'');
 return `<article class="bench-part-row"><div class="bench-part-name"><h4>${e(p.name)}</h4>${variant?`<small>${e(variant)}</small>`:''}</div><div class="bench-part-identifier">${info.code?`<small>${info.isTechnician?'รหัสช่าง · PN / FRU':'รหัส User · รุ่นตัวชิ้นตามเอกสาร'}</small><code class="${info.isTechnician?'technician-search-code':'component-search-code'}">${e(info.code)}</code>`:`<small class="unknown">ยังไม่พบรหัสตัวอะไหล่</small><small>รหัสบริการ: <code>${e(p.code)}</code></small>`}</div><div class="bench-part-actions"><button class="copy" data-copy="${e(info.copyValue)}">${info.isTechnician?'คัดลอกรหัสช่าง':info.code?'คัดลอกรหัส User':'คัดลอกรหัสบริการ'}</button><a href="${e(info.url)}" target="_blank" rel="noopener noreferrer">${info.isTechnician?'ค้นรหัสช่าง':info.code?'ค้น Google':'ค้นรหัสบริการ'} ↗</a></div><details class="bench-part-evidence"><summary>รายละเอียดและหลักฐาน</summary><div>${info.code?`<p>รหัสช่าง / รหัสบริการอ้างอิง: <code>${e(p.code)}</code></p>${info.isTechnician&&window.ResearchUI?.identifierInfo(p).code?`<p>รหัส User บนตัวชิ้นส่วน: <code>${e(window.ResearchUI.identifierInfo(p).code)}</code></p>`:''}`:''}${p.revision&&p.revision!=='UNKNOWN'?`<p>Revision: ${e(p.revision)}</p>`:''}${Object.keys(p.specifications||{}).length?`<dl>${Object.entries(p.specifications).map(([k,v])=>`<div><dt>${e(k)}</dt><dd>${e(v)}</dd></div>`).join('')}</dl>`:''}<p>${['BASE_MODEL_GUIDE','MODEL_FAMILY_OPTION'].includes(p.scope)?'ตัวเลือกตามแหล่งอ้างอิงระดับรุ่น — ยังไม่ผูกกับ SKU':p.lookupIdentifier?'พบในผลค้น '+e(p.lookupIdentifier)+' (ระดับ family)':'ข้อมูลอ้างอิงระดับรุ่น'}</p><p>${e(p.condition)}</p>${window.ResearchUI?.auditDetails(p)||''}${sourceLink(p.source)}<p>${e(p.identifierLocator||p.locator)}</p>${p.identifierLocator&&p.locator!==p.identifierLocator?`<p>${e(p.locator)}</p>`:''}</div></details></article>`;
}

function figure(model,exploded){
 const p=window.BENCH_MODELS?.[model?.id];if(!p)return '';
 const image=exploded&&p.explodedImage?p.explodedImage:p.image;
 const size=exploded&&p.explodedImage?p.explodedImageSize:p.imageSize;const height=Math.round(1000*size[1]/size[0]);
 const points=exploded&&p.explodedImage?p.explodedHotspots:p.hotspots;
 return `<svg class="bench-real-image" viewBox="0 0 1000 ${height}" role="group" aria-label="${e(p.title)}"><image href="${e(image)}" width="1000" height="${height}" preserveAspectRatio="none"/>${points.map((h,i)=>`<g role="button" tabindex="0" data-bench-part="${e(h.group)}" ${h.group==='psu'?'data-bench-exact="battery"':''} transform="translate(${h.x*10} ${h.y*height/100})" aria-label="${e(h.label)}"><title>${e(h.label)}</title><circle r="23" fill="#082b40" stroke="#8fffd4" stroke-width="3"/><text text-anchor="middle" y="8" fill="white" font-size="24">${i+1}</text></g>`).join('')}</svg><details class="bench-image-source"><summary>แหล่งภาพและขอบเขต</summary><p>${e(p.title)} · รอผู้ใช้ตรวจ · ตัวเลือกอาจต่างกันตาม SKU</p><p><a href="${e(p.source)}" target="_blank" rel="noopener noreferrer">ภาพต้นทางจากผู้ผลิต ↗</a> · ${e(p.locator)} · ตรวจ ${e(p.accessDate)}</p></details>`;
}
window.BenchEvidence={scopedRows,configOptions,codeCard,figure};
})();
