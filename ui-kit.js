'use strict';
/* Arayüz kiti: ikon kutucukları, alt gezinme, kartlar, halka/ibre/mum/şelale grafikleri */
const COL={trk:'#222733',ln:'#2c3240',gold:'#e2b24c',blue:'#5a9be0',green:'#4fc08a',red:'#ea6a5e',purple:'#a07be0',teal:'#3fbfc4',orange:'#ee8f45',pink:'#e06fa6',gray:'#8f93a0'};
const tile=(ic,c)=>`<span class="tile" style="--tc:${COL[c]||c||COL.gold}">${ic}</span>`;
const stat=(ic,c,l,v,sub,cls)=>`<div class="stat">${tile(ic,c)}<div><small>${l}</small><b${cls?' class="'+cls+'"':''}>${v}</b>${sub?`<em>${sub}</em>`:''}</div></div>`;
const head=(ic,c,t,sub,right)=>`<div class="hd">${tile(ic,c)}<div class="ht"><b>${t}</b>${sub?`<small>${sub}</small>`:''}</div>${right||''}</div>`;
function subnav(g,items,cur){
  return `<nav class="snav">${items.map(x=>`<button class="${cur==x[0]?'on':''}${x[3]?' lk':''}" data-a="sn" data-g="${g}" data-k="${x[0]}">${tile(x[2],x[3]?'gray':(x[4]||'gold'))}<span>${x[1]}</span></button>`).join('')}</nav>`;
}
ACT.sn=el=>{S.sel['sn_'+el.dataset.g]=el.dataset.k;render(true)};
const snCur=(g,def)=>S.sel['sn_'+g]||def;
const split=(g,items,def,body)=>{const c=snCur(g,def);return `<div class="split">${subnav(g,items,c)}<div class="pane">${body(c)}</div></div>`};
const lockedCard=(ic,t,m)=>`<div class="card lock"><div class="lockov"><div class="big">${ic}</div><b>${t}</b><div>${m}</div></div></div>`;
const reqChip=l=>level()<l+1?chip('🔒 Seviye '+(l+1),'bad'):'';
const amtChips=(act,key,vals,extra)=>`<div class="amts">${vals.map(v=>`<button class="chip" data-a="${act}" data-k="${key}" data-v="${v}" ${extra||''}>${typeof v=='number'?TLK(v):v}</button>`).join('')}</div>`;
/* Halka grafik */
function donut(parts,o){
  o=o||{};const r=44,C=2*Math.PI*r,tot=parts.reduce((a,p)=>a+Math.max(0,p[1]),0)||1;let off=0,g='';
  for(const p of parts){const v=Math.max(0,p[1]);if(!v)continue;const l=v/tot*C;g+=`<circle cx="60" cy="60" r="${r}" fill="none" stroke="${p[2]}" stroke-width="16" stroke-dasharray="${l.toFixed(2)} ${(C-l).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 60 60)"/>`;off+=l}
  return `<div class="donut"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="${r}" fill="none" stroke="${COL.trk}" stroke-width="16"/>${g}<text x="60" y="58" text-anchor="middle" class="dv">${o.c||''}</text><text x="60" y="72" text-anchor="middle" class="ds">${o.s||''}</text></svg>
  <div class="dl">${parts.map(p=>`<div><i style="background:${p[2]}"></i><span>${p[0]}</span><b>${o.f?o.f(p[1]):TLK(p[1])}</b></div>`).join('')}</div></div>`;
}
/* Küçük çizgi */
function spark(vals,col,h){
  if(!vals||vals.length<2)return '';const w=200;h=h||40;const mn=Math.min(...vals),mx=Math.max(...vals),rg=(mx-mn)||1;
  const pts=vals.map((v,i)=>(i/(vals.length-1)*w).toFixed(1)+','+(h-3-(v-mn)/rg*(h-6)).toFixed(1)).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><polyline points="${pts}" fill="none" stroke="${col||COL.gold}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>`;
}
/* Kredi notu ibresi */
function gauge(v,mn,mx,label,sub){
  const t=clamp((v-mn)/(mx-mn),0,1),a=Math.PI*(1-t),cx=100,cy=95,r=78;
  const seg=(a0,a1,c)=>{const x=k=>cx+r*Math.cos(Math.PI*(1-k)),y=k=>cy-r*Math.sin(Math.PI*(1-k));return `<path d="M${x(a0)} ${y(a0)} A${r} ${r} 0 0 1 ${x(a1)} ${y(a1)}" stroke="${c}" stroke-width="14" fill="none"/>`};
  return `<svg class="gauge" viewBox="0 0 200 118">${seg(0,.2,'#ea6a5e')}${seg(.2,.4,'#ee8f45')}${seg(.4,.6,'#e2b24c')}${seg(.6,.8,'#8fc760')}${seg(.8,1,'#4fc08a')}
  <line x1="${cx}" y1="${cy}" x2="${(cx+(r-12)*Math.cos(a)).toFixed(1)}" y2="${(cy-(r-12)*Math.sin(a)).toFixed(1)}" stroke="#ece8dc" stroke-width="3" stroke-linecap="round"/><circle cx="${cx}" cy="${cy}" r="6" fill="#ece8dc"/>
  <text x="${cx}" y="${cy-26}" text-anchor="middle" class="gv">${label}</text><text x="${cx}" y="${cy+16}" text-anchor="middle" class="gs">${sub||''}</text></svg>`;
}
/* Mum grafik: h = [[o,h,l,c],...] */
function candles(h,o){
  o=o||{};const n=Math.min(h.length,o.n||40),a=h.slice(-n),w=320,hh=o.h||130,p=4;
  const mx=Math.max(...a.map(x=>x[1])),mn=Math.min(...a.map(x=>x[2])),rg=(mx-mn)||1,Y=v=>6+(1-(v-mn)/rg)*(hh-14),bw=(w-p*2)/n;
  let g='';a.forEach((c,i)=>{const up=c[3]>=c[0],col=up?COL.green:COL.red,x=p+i*bw+bw/2;
   g+=`<line x1="${x}" x2="${x}" y1="${Y(c[1])}" y2="${Y(c[2])}" stroke="${col}"/><rect x="${x-bw*.32}" width="${bw*.64}" y="${Math.min(Y(c[0]),Y(c[3]))}" height="${Math.max(1.5,Math.abs(Y(c[0])-Y(c[3])))}" fill="${col}"/>`});
  return `<svg class="chart" viewBox="0 0 ${w} ${hh}">${g}</svg>`;
}
/* Şelale: items [[etiket,değer,tip]] tip: 'in' | 'out' | 'tot' */
function waterfall(items){
  const w=320,h=150,p=6,bw=(w-p*2)/items.length;let run=0;const bars=[];
  for(const it of items){if(it[2]=='tot'){bars.push([0,it[1],'tot']);run=it[1]}else if(it[2]=='in'){bars.push([run,run+it[1],'in']);run+=it[1]}else{bars.push([run-it[1],run,'out']);run-=it[1]}}
  const mx=Math.max(...bars.map(b=>Math.max(b[0],b[1])),1),mn=Math.min(0,...bars.map(b=>Math.min(b[0],b[1]))),rg=mx-mn||1,Y=v=>8+(1-(v-mn)/rg)*(h-40);
  let g='';bars.forEach((b,i)=>{const col=b[2]=='in'?COL.green:b[2]=='out'?COL.red:COL.gold,y0=Y(Math.max(b[0],b[1])),y1=Y(Math.min(b[0],b[1]));
   g+=`<rect x="${p+i*bw+3}" y="${y0}" width="${bw-6}" height="${Math.max(2,y1-y0)}" rx="2" fill="${col}"/><text x="${p+i*bw+bw/2}" y="${h-4}" text-anchor="middle" style="font-size:8.5px">${items[i][0]}</text>`});
  return `<svg class="chart" viewBox="0 0 ${w} ${h}">${g}</svg>`;
}
/* Çubuk + çizgi birleşik (aylık) */
function combo(bars,line,labels){
  const w=320,h=130,p=6,n=bars.length;if(!n)return '<div class="sub">Henüz veri yok.</div>';
  const mx=Math.max(...bars,1),lm=Math.max(...line,1),ln=Math.min(0,...line),bw=(w-p*2)/n;
  let g='';bars.forEach((v,i)=>{const bh=v/mx*(h-34);g+=`<rect x="${p+i*bw+2}" y="${h-18-bh}" width="${bw-4}" height="${bh}" rx="2" fill="#5a9be0" opacity=".85"/>`});
  const pts=line.map((v,i)=>(p+i*bw+bw/2).toFixed(1)+','+(h-18-(v-ln)/(lm-ln||1)*(h-34)).toFixed(1)).join(' ');
  g+=`<polyline points="${pts}" fill="none" stroke="${COL.gold}" stroke-width="2"/>`;
  labels.forEach((l,i)=>{if(i%Math.ceil(n/7)==0)g+=`<text x="${p+i*bw+bw/2}" y="${h-4}" text-anchor="middle">${l}</text>`});
  return `<svg class="chart" viewBox="0 0 ${w} ${h}">${g}</svg>`;
}
/* Sayfalı liste yardımcısı */
function pager(key,total,per){
  const pg=clamp(S.sel['pg_'+key]||0,0,Math.max(0,Math.ceil(total/per)-1));const n=Math.max(1,Math.ceil(total/per));
  return {pg,from:pg*per,to:pg*per+per,html:n>1?`<div class="pager"><button class="btn alt sm" data-a="pg" data-k="${key}" data-d="-1" ${pg<=0?'disabled':''}>‹</button><span>${pg+1} / ${n}</span><button class="btn alt sm" data-a="pg" data-k="${key}" data-d="1" ${pg>=n-1?'disabled':''}>›</button></div>`:''};
}
ACT.pg=el=>{S.sel['pg_'+el.dataset.k]=(S.sel['pg_'+el.dataset.k]||0)+ +el.dataset.d;render()};
const ymStr=r=>MONN[r.m].slice(0,3)+' '+String(r.y).slice(2);

/* ---- Temalar ---- */
const THEMES={altin:{n:'Altın Gece',d:'Koyu zemin, altın vurgu',col:{trk:'#222733',ln:'#2c3240',gold:'#e2b24c',blue:'#5a9be0',green:'#4fc08a',red:'#ea6a5e',purple:'#a07be0',teal:'#3fbfc4',orange:'#ee8f45',pink:'#e06fa6',gray:'#8f93a0'},meta:'#0e1014'},
 defter:{n:'Defter Kağıdı',d:'Krem zemin, serif yazı, muhasebe defteri',col:{trk:'#e6dcc0',ln:'#d8c9a6',gold:'#8c2f1b',blue:'#4a5d7a',green:'#3d6b3d',red:'#b3261e',purple:'#6b4a7a',teal:'#2f6b6b',orange:'#b5651d',pink:'#a8456b',gray:'#7a6a55'},meta:'#f4ecd8'}};
function getTheme(){try{return localStorage.getItem('mm-theme')||'altin'}catch(e){return 'altin'}}
function applyTheme(t){
  if(!THEMES[t])t='altin';
  document.documentElement.dataset.theme=t;Object.assign(COL,THEMES[t].col);
  const m=document.querySelector('meta[name=theme-color]');if(m)m.content=THEMES[t].meta;
  try{localStorage.setItem('mm-theme',t)}catch(e){}
}
ACT.theme=el=>{applyTheme(el.dataset.t);if(S&&!S.intro)render();ACT.settings()};
applyTheme(getTheme());

/* ---- Etkileşimli grafikler ---- */
const tipBox=(t)=>`<div class="tipbox">${t||'Ayrıntı için çubuğa ya da noktaya dokunun'}</div>`;
function chartAxis(mn,mx,w,h,pl,fmtf){let g='';for(let i=0;i<=2;i++){const v=mn+(mx-mn)*i/2,y=h-20-(h-34)*i/2;g+=`<line x1="${pl}" x2="${w-4}" y1="${y}" y2="${y}" stroke="${COL.ln}" stroke-dasharray="${i?'3 3':'0'}"/><text x="${pl-4}" y="${y+3}" text-anchor="end">${fmtf(v)}</text>`}return g}
function barChart(vals,o){
  o=o||{};const w=330,h=o.h||135,pl=36,f=o.fmt||TLK;
  if(!vals.length)return '<div class="sub">Henüz veri yok.</div>';
  const mx=Math.max(...vals,1),bw=(w-pl-4)/vals.length;
  let g=chartAxis(0,mx,w,h,pl,f);
  vals.forEach((v,i)=>{const bh=Math.max(0,v/mx*(h-34)),lab=o.labels?o.labels[i]:i+1;
   g+=`<rect x="${pl+i*bw+1}" y="${h-20-bh}" width="${Math.max(1,bw-2)}" height="${bh}" rx="2" fill="${o.cols?o.cols[i]:(i==vals.length-1?COL.green:(o.c||COL.gold))}" data-a="tip" data-t="${lab}: ${f(v)}"/>`});
  if(o.labels){const n=o.labels.length,st=Math.max(1,Math.ceil(n/7));o.labels.forEach((l,i)=>{if(i%st==0)g+=`<text x="${pl+i*bw+bw/2}" y="${h-6}" text-anchor="middle">${l}</text>`})}
  return `<div class="cw"><svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.t||'Grafik')}">${g}</svg>${tipBox(o.labels?o.labels[vals.length-1]+': '+f(vals[vals.length-1]):'')}</div>`;
}
function lineChart(vals,o){
  o=o||{};const w=330,h=o.h||135,pl=36,f=o.fmt||TLK;
  if(!vals.length)return '<div class="sub">Henüz veri yok.</div>';
  const mn=Math.min(0,...vals),mx=Math.max(...vals,1),rg=mx-mn||1;
  const X=i=>pl+(vals.length>1?i/(vals.length-1):.5)*(w-pl-8),Y=v=>h-20-(v-mn)/rg*(h-34);
  const col=o.c||COL.gold,pts=vals.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1)).join(' ');
  let g=chartAxis(mn,mx,w,h,pl,f);
  g+=`<polygon points="${X(0).toFixed(1)},${Y(Math.max(mn,0))} ${pts} ${X(vals.length-1).toFixed(1)},${Y(Math.max(mn,0))}" fill="${col}" opacity=".14"/><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="2.2" stroke-linejoin="round"/>`;
  vals.forEach((v,i)=>{const lab=o.labels?o.labels[i]:i+1;g+=`<circle cx="${X(i)}" cy="${Y(v)}" r="${i==vals.length-1?4:9}" fill="${i==vals.length-1?col:'transparent'}" data-a="tip" data-t="${lab}: ${f(v)}"/>`});
  if(o.labels){const n=o.labels.length,st=Math.max(1,Math.ceil(n/7));o.labels.forEach((l,i)=>{if(i%st==0||i==n-1)g+=`<text x="${X(i)}" y="${h-6}" text-anchor="middle">${l}</text>`})}
  return `<div class="cw"><svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(o.t||'Grafik')}">${g}</svg>${tipBox(o.labels?o.labels[vals.length-1]+': '+f(vals[vals.length-1]):'')}</div>`;
}
ACT.tip=el=>{const b=el.closest('.cw').querySelector('.tipbox');if(b)b.textContent=el.dataset.t};
/* ---- İl haritası: yakınlaştırma ve çakışmasız ilçe adları ---- */
function provMap(pi,o){
  o=o||{};const P=GEO.P[pi],z=o.zoom||1,W=P[5]+12,H=P[6]+12,ctr=o.center||[P[5]/2,P[6]/2];
  const vw=W/z,vh=H/z,vx=clamp(ctr[0]-vw/2,-6,W-6-vw),vy=clamp(ctr[1]-vh/2,-6,H-6-vh);
  let paths='';P[7].forEach((d,i)=>{paths+=`<path d="${d[1]}" ${o.attr(i,d)}><title>${esc(d[0])}</title></path>`});
  const fs=Math.max(8,11*vw/(o.px||360)),order=P[7].map((d,i)=>i).sort((a,b)=>dprof(pi,b).pop-dprof(pi,a).pop),placed=[];let lab='';
  for(const i of order){const d=P[7][i],w=d[0].length*fs*.56,x=d[2],y=d[3];
   if(x<vx||x>vx+vw||y<vy||y>vy+vh)continue;
   const r=[x-w/2-fs*.2,y-fs*.6,x+w/2+fs*.2,y+fs*.6];
   if(placed.some(q=>r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1]))continue;
   placed.push(r);lab+=`<text class="dn" x="${x}" y="${y+fs*.35}" style="font-size:${fs}px;stroke-width:${(fs*.28).toFixed(1)}px">${esc(d[0])}</text>`}
  const extra=o.extra?o.extra(fs):'';
  return `<svg viewBox="${vx.toFixed(1)} ${vy.toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}" role="img" aria-label="${esc(P[0])} ilçeleri">${paths}${lab}${extra}</svg>`;
}
const zoomBar=(act,z)=>`<div class="zoombar"><button class="btn alt sm" data-a="${act}" data-d="-1" ${z<=1?'disabled':''}>−</button><span>×${z}</span><button class="btn alt sm" data-a="${act}" data-d="1" ${z>=4?'disabled':''}>+</button>${z>1?['◀|-1|0','▲|0|-1','▼|0|1','▶|1|0'].map(q=>{const p=q.split('|');return `<button class="btn alt sm" data-a="${act}pan" data-x="${p[1]}" data-y="${p[2]}" aria-label="Kaydır">${p[0]}</button>`}).join(''):''}</div>`;
