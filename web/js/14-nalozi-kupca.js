/* ---------- kartica kupca: nalozi po mesecima, pretraga i statistika ---------- */
const koSt={u_radu:"U radu",zavrsen:"Završen",isporucen:"Isporučen"};
let koLast=null,koQ="",koY="",koS="",koTg={};
function renderKOrd(){
  if(kcur&&kcur.id!==koLast){koLast=kcur.id;koTg={};koQ="";koY="";koS=""}
  const box=$("kOrd");if(!box)return;
  if(!kcur||kcur._new){box.innerHTML='<div class="msg">Nalozi kupca će se pojaviti nakon prvog radnog naloga.</div>';return}
  const all=orders.filter(o=>nrm(o.customer)===nrm(kcur.name)&&/^\d{4}-\d{2}/.test(String(o.date||"")));
  const years=[...new Set(all.map(o=>String(o.date).slice(0,4)))].sort().reverse();
  if(koY&&!years.includes(koY))koY="";
  const toks=fold(koQ).split(/\s+/).filter(Boolean);
  const hit=o=>{if(!toks.length)return true;const h=fold([o.no+"/"+o.year,o.no,o.note,o.izvor,(o.items||[]).map(i=>[i.vrsta,i.boja,i.tip].join(" ")).join(" ")].join(" "));return toks.every(t=>h.includes(t))};
  const L=all.filter(o=>(!koY||String(o.date).slice(0,4)===koY)&&(!koS||o.status===koS)&&hit(o)).sort((a,b)=>String(b.date).localeCompare(String(a.date))||b.no-a.no);
  /* statistika (nad filtriranim nalozima) */
  const m2=r2(L.reduce((t,o)=>t+num(o.totalM2),0)),mon={},col={},vr={};let prodaja=0;
  L.forEach(o=>{const k=String(o.date).slice(0,7),r=mon[k]=mon[k]||{n:0,m2:0};r.n++;r.m2+=num(o.totalM2);
    (o.items||[]).forEach(i=>{if((i.jm||"m²")!=="m²")return;const a=num(i.m2),c=String(i.boja||"").trim()||"(bez boje)",v=String(i.vrsta||"").trim()||"(bez vrste)";col[c]=(col[c]||0)+a;vr[v]=(vr[v]||0)+a;
      if(kindOf(i.tip||"trapez")==="trapez"){const p=priceForC(i.vrsta,o.customer);if(p!=null)prodaja+=a*p}})});
  const top=m=>{const e=Object.entries(m).sort((a,b)=>b[1]-a[1])[0];return e?e[0]+" ("+fmt(r2(e[1]))+" m²)":"—"};
  const mk=Object.keys(mon).sort(),best=mk.slice().sort((a,b)=>mon[b].m2-mon[a].m2)[0];
  const first=L.length?L[L.length-1].date:"",last=L.length?L[0].date:"";
  let span=1;if(mk.length>1){const[a,b]=[mk[0],mk[mk.length-1]];span=(+b.slice(0,4)-+a.slice(0,4))*12+(+b.slice(5)-+a.slice(5))+1}
  const kpi=(l,v,s)=>`<div class="kpi"><span>${l}</span><b>${v}</b>${s?`<small>${s}</small>`:""}</div>`;
  /* mali grafikon: poslednjih 12 meseci sa nalozima */
  const bars=mk.slice(-12),mx=Math.max(1,...bars.map(k=>mon[k].m2));
  const chart=bars.length>1?`<div style="display:flex;align-items:flex-end;gap:4px;height:90px;margin:12px 0 4px">${bars.map(k=>`<div title="${MES[+k.slice(5)-1]} ${k.slice(0,4)}: ${fmt(r2(mon[k].m2))} m², ${mon[k].n} nal." style="flex:1;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;height:100%;min-width:0"><div style="width:100%;background:var(--ac);height:${Math.max(3,Math.round(mon[k].m2/mx*70))}px"></div><span style="font-size:10px;color:var(--mu);margin-top:3px">${MES[+k.slice(5)-1].slice(0,3)}</span></div>`).join("")}</div>`:"";
  /* spisak po mesecima */
  let body="";
  if(!L.length)body='<div class="more">'+(all.length?"Nema naloga za izabrani filter.":"Nema naloga.")+"</div>";
  else{let cur="";const newest=String(L[0].date).slice(0,7),isOpen=k=>toks.length||(k in koTg?koTg[k]:k===newest);
    L.forEach(o=>{const k=String(o.date).slice(0,7);
    if(k!==cur){cur=k;body+=`<tr class="cl" data-km="${k}"><td colspan="5" class="hs" style="padding-top:12px">${isOpen(k)?"▾":"▸"} ${MES[+k.slice(5)-1]} ${k.slice(0,4)} <span style="font-weight:400;color:var(--mu)">— ${mon[k].n} ${mon[k].n===1?"nalog":"naloga"} · ${fmt(r2(mon[k].m2))} m²</span></td></tr>`}
    const it=(o.items||[]).map(i=>[i.vrsta,i.boja].filter(Boolean).join(" ")).filter((x,j,a)=>x&&a.indexOf(x)===j).join(", ");
    if(isOpen(k))body+=`<tr class="cl" data-ko="${esc(oid(o))}"><td>${o.no}/${o.year}</td><td>${fmtDate(o.date)}</td><td class="n">${fmt(o.totalM2)} m²</td><td>${koSt[o.status]||""}</td><td style="color:var(--mu);font-size:12px">${esc(it)}</td></tr>`});
    body=`<div class="sc"><table><tbody>${body}</tbody></table></div>`}
  box.innerHTML=`<div class="stl" style="margin:0 0 10px">Nalozi kupca po mesecima</div>
  <div class="row" style="align-items:flex-end"><div style="flex:1;min-width:160px"><label>Pretraga naloga</label><input id="koQ" placeholder="broj, vrsta, boja, napomena…" value="${esc(koQ)}"></div>
   <div style="width:130px"><label>Godina</label><select id="koY"><option value="">Sve</option>${years.map(y=>`<option${y===koY?" selected":""}>${y}</option>`).join("")}</select></div>
   <div style="width:150px"><label>Status</label><select id="koS"><option value="">Svi</option>${Object.entries(koSt).map(([k,v])=>`<option value="${k}"${k===koS?" selected":""}>${v}</option>`).join("")}</select></div></div>
  <div class="grid" style="margin-top:12px">${kpi("Naloga",L.length,all.length!==L.length?"od "+all.length:"")}${kpi("Ukupno",fmt(m2)+" m²","")}${kpi("Prosek po nalogu",L.length?fmt(r2(m2/L.length))+" m²":"—","")}${kpi("Naloga mesečno",L.length?fmt(r2(L.length/span)):"—","prosek")}${kpi("Najjači mesec",best?MES[+best.slice(5)-1]+" "+best.slice(0,4):"—",best?fmt(r2(mon[best].m2))+" m²":"")}${kpi("Prodaja (trapez, bez PDV)",prodaja?money(r2(prodaja)):"—","po cenovniku kupca")}</div>
  <p style="font-size:13px;margin:10px 0 0"><b>Prvi nalog:</b> ${first?fmtDate(first):"—"} &nbsp; <b>Poslednji:</b> ${last?fmtDate(last):"—"}<br><b>Najčešća boja:</b> ${esc(top(col))}<br><b>Najčešća vrsta:</b> ${esc(top(vr))}</p>
  ${chart}${body}`;
}
$("kOrd").addEventListener("input",e=>{if(e.target.id==="koQ"){koQ=e.target.value;const p=e.target.selectionStart;renderKOrd();const n=$("koQ");n.focus();try{n.setSelectionRange(p,p)}catch(_){}}});
$("kOrd").addEventListener("change",e=>{if(e.target.id==="koY"){koY=e.target.value;renderKOrd()}else if(e.target.id==="koS"){koS=e.target.value;renderKOrd()}});
$("kOrd").addEventListener("click",e=>{const mh=e.target.closest("tr[data-km]");if(mh){const k=mh.dataset.km,was=mh.textContent.trim().startsWith("▾");koTg[k]=!was;renderKOrd();return}const tr=e.target.closest("tr[data-ko]");if(!tr)return;$("view").appendChild($("sheetbox"));openOrderById(tr.dataset.ko)});
