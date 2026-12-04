/* strom-macher Referenzkarte (Startseite). Braucht d3 (karte/d3.min.js, lokal).
   Daten: karte/data.json (Standorte ohne Namen/Adressen, absichtlich ~400 m verschoben),
   karte/overview.json + karte/tiles/*.json (OpenStreetMap). */
(function(){
const EL=document.getElementById('smkarte');if(!EL||!window.d3)return;
const BASE=EL.dataset.src||'karte/';
const $=s=>EL.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const nf=(v,d=2)=>Number(v).toLocaleString('de-AT',{maximumFractionDigits:d});
const MON=['Jän.','Feb.','März','Apr.','Mai','Juni','Juli','Aug.','Sep.','Okt.','Nov.','Dez.'];
const TY={pv:{l:'Photovoltaik',c:'var(--pv)'},bat:{l:'Speicher',c:'var(--bat)'},netz:{l:'Netzanschluss',c:'var(--netz)'}};
const ELB={pv:'Photovoltaik-Anlage',pv_erw:'PV-Erweiterung',bat:'Speicher nachgerüstet',netz:'Netzanschluss & Anmeldung'};
const touch=matchMedia('(hover:none)').matches;
const RM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const look='papier';
EL.classList.add('smk');EL.dataset.look=look;

EL.insertAdjacentHTML('beforeend',`
<svg class="smk-base" aria-hidden="true">
 <defs>
  <pattern id="smk-pw" patternUnits="userSpaceOnUse" width="84" height="72"><g fill="none" stroke="var(--m-waldm)" stroke-width="5" stroke-linecap="round"><path d="M10 30a12 12 0 0 1 24 0"/><path d="M52 66a12 12 0 0 1 24 0"/><path d="M60 22l8-16 8 16"/><path d="M14 66l7-14 7 14"/></g></pattern>
  <pattern id="smk-pv" patternUnits="userSpaceOnUse" width="40" height="28"><g fill="var(--m-weinm)"><circle cx="6" cy="6" r="3.4"/><circle cx="26" cy="6" r="3.4"/><circle cx="16" cy="20" r="3.4"/><circle cx="36" cy="20" r="3.4"/></g></pattern>
  <pattern id="smk-pa" patternUnits="userSpaceOnUse" width="60" height="24"><path d="M0 12h26M34 12h26" stroke="var(--m-wasserm)" stroke-width="3"/></pattern>
 </defs>
 <rect width="100%" height="100%" fill="var(--bg)"/><g class="smk-world"></g>
</svg>
<div class="smk-hit"></div>
<svg class="smk-ov" role="img" aria-label="Karte mit Anlagen von strom-macher zwischen Wien und Baden"><g class="smk-lms"></g><g class="smk-labs"></g><g class="smk-pins"></g></svg>
<div class="smk-load">Karte wird geladen …</div>
<div class="smk-p smk-hint" aria-hidden="true">${touch?'Mit zwei Fingern bewegen, oder Vollbild':'Strg + Mausrad zum Zoomen, oder Vollbild'}</div>
<div class="smk-gest" aria-hidden="true"><div class="g-hand"><span class="g-d g-d1"></span><span class="g-d g-d2"></span><svg viewBox="0 0 64 80" width="64" height="80"><path d="M22 30V10c0-3 2.2-5 5-5s5 2 5 5v16-6c0-3 2.2-5 5-5s5 2 5 5v8-4c0-3 2.2-5 5-5s5 2 5 5v22c0 12-8 22-20 22h-4c-6 0-11-3-14-8L4 45c-2-3 0-7 3.5-7 1.6 0 3 .7 4 2l10.5 13z"/></svg></div><p>${touch?'Probiert’s aus: mit zwei Fingern zoomen, Nadeln antippen':'Probiert’s aus: Karte ziehen, Nadeln anklicken'}</p></div>
<div class="smk-p smk-bar"><div class="s" id="smk-sum"></div><button type="button" class="smk-open" aria-label="Karte im Vollbild öffnen"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 6V2h4M10 2h4v4M14 10v4h-4M6 14H2v-4"/></svg>Vollbild</button></div>
<section class="smk-p smk-head smk-f" aria-label="Unsere Anlagen">
 <button type="button" class="smk-hx" aria-label="Übersicht einklappen" aria-expanded="true">×</button>
 <h2>Gebaut in eurer Nachbarschaft.</h2>
 <p class="lead">Jede Nadel ist eine Anlage von uns. Der Standort ist absichtlich nur ungefähr. Tippt drauf für die technischen Daten.</p>
 <div class="smk-stats"></div><div class="smk-chips"></div><div class="smk-chips smk-yrs"></div>
</section>
<button type="button" class="smk-p smk-hb smk-f" aria-label="Übersicht wieder öffnen"><svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M3 4h10M3 8h10M3 12h6"/></svg>Übersicht</button>
<button type="button" class="smk-p smk-x smk-f">Verkleinern ✕</button>
<aside class="smk-p smk-card smk-f" hidden aria-live="polite"></aside>
<div class="smk-p smk-inset smk-f"></div>
<button type="button" class="smk-p smk-more smk-f"></button>
<div class="smk-p smk-zb smk-f"><button type="button" class="zi" aria-label="Hineinzoomen">+</button><button type="button" class="zo" aria-label="Herauszoomen">−</button></div>
<button type="button" class="smk-tag" aria-label="Unsere Anlagen auf der Karte – Vollbild öffnen">Unsere Anlagen auf der Karte<svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 3 3 11M3 5v6h6"/></svg></button>
<div class="smk-attr"><span class="lg">Kartendaten © OpenStreetMap-Mitwirkende (ODbL) · © Österreichisches Adressregister, Stichtagsdaten vom 01.10.2026</span><span class="sh">© OpenStreetMap · © BEV Adressregister</span></div>`);

const svg=d3.select(EL.querySelector('.smk-hit')),world=d3.select(EL.querySelector('.smk-world'));
const LAY=[EL.querySelector('.smk-base'),EL.querySelector('.smk-ov')],OS=.3;
let D,B,W,H,R,SITES,inArea=[],F={pv:true,bat:true,netz:true,y:'alle'};
const P=(lat,lon)=>[(lon-16.27)*R.kx-R.x0,(R.lat0-lat)*R.ky-R.y0];
const YR=[['alle','Alle Jahre'],['2023','bis 2023'],['2024','2024'],['2025','2025'],['2026','2026']];
const match=s=>(F.pv&&s.has.pv||F.bat&&s.has.bat||F.netz&&s.has.netz)&&(F.y==='alle'||s.years.some(y=>F.y==='2023'?y<=2023:y==+F.y));


Promise.all([fetch(BASE+'data.json').then(r=>r.json()),fetch(BASE+'overview.json').then(r=>r.json())]).then(([d,b])=>{D=d;B=b;W=b.w;H=b.h;R=b.ref;start()})
 .catch(()=>{$('.smk-load').textContent='Karte konnte nicht geladen werden.'});

function start(){
 const st=document.createElement('style');st.textContent=D.isocss;document.head.appendChild(st);
 SITES=D.sites;
 SITES.forEach(s=>{
  s.kwp=s.e.reduce((a,e)=>a+(e.kwp||0),0);
  s.kwh=Math.max(s.e.filter(e=>e.k!=='bat').reduce((a,e)=>a+(e.kwh||0),0),s.e.filter(e=>e.k==='bat').reduce((a,e)=>a+(e.kwh||0),0));
  s.mod=s.e.reduce((a,e)=>a+(e.mod||0),0);
  const last=k=>{for(let i=s.e.length-1;i>=0;i--)if(s.e[i][k])return s.e[i][k];return null};
  s.mt=last('mt');s.wr=last('wr');s.bt=last('bt');s.ma=last('ma');s.ns=s.e.some(e=>e.ns);
  s.has={pv:s.e.some(e=>e.k==='pv'||e.k==='pv_erw'),bat:s.kwh>0||s.e.some(e=>e.k==='bat'),netz:s.e.some(e=>e.k==='netz')};
  s.years=[...new Set(s.e.map(e=>+e.d.slice(0,4)))];
  [s.x,s.y]=P(s.lat,s.lon);
 });
 inArea=SITES.filter(s=>s.x>0&&s.y>0&&s.x<W&&s.y<H);
 const TOT={n:SITES.length,kwp:SITES.reduce((a,s)=>a+s.kwp,0),kwh:SITES.reduce((a,s)=>a+s.kwh,0)};
 $('#smk-sum').innerHTML=`<span><b>${TOT.n}</b> Anlagen</span><span><b>${nf(TOT.kwp,0)}</b> kWp</span><span><b>${nf(TOT.kwh,0)}</b> kWh</span><span class="h">Tippt auf eine Nadel für die Daten</span>`;
 function drawUI(){
  $('.smk-stats').innerHTML=`<div><b>${TOT.n}</b><span>Standorte gesamt</span></div><div><b>${nf(TOT.kwp,0)} kWp</b><span>Photovoltaik</span></div><div><b>${nf(TOT.kwh,0)} kWh</b><span>Speicher</span></div>`;
  $('.smk-chips').innerHTML=Object.entries(TY).map(([k,t])=>`<button type="button" class="smk-chip" data-f="${k}" aria-pressed="${F[k]}"><i style="background:${t.c}"></i>${t.l} <span style="color:var(--ink2)">${SITES.filter(s=>s.has[k]).length}</span></button>`).join('');
  $('.smk-yrs').innerHTML=YR.map(([k,l])=>`<button type="button" class="smk-chip" data-y="${k}" aria-pressed="${F.y===k}">${l}</button>`).join('');
 }
 drawUI();
 $('.smk-chips').addEventListener('click',e=>{const b=e.target.closest('[data-f]');if(!b)return;F[b.dataset.f]=!F[b.dataset.f];if(!F.pv&&!F.bat&&!F.netz)F[b.dataset.f]=true;drawUI();rebuildPins()});
 $('.smk-yrs').addEventListener('click',e=>{const b=e.target.closest('[data-y]');if(!b)return;F.y=b.dataset.y;drawUI();rebuildPins()});

 // Österreich-Kärtchen mit den Ausreißern
 const I=D.inset,ids=new Set(inArea.map(s=>s.id)),outs=I.dots.filter(d=>!ids.has(d.id));
 $('.smk-inset').innerHTML=`<svg viewBox="-4 -4 ${I.w+8} ${I.h+8}" aria-label="Österreich mit allen Standorten">${I.paths.map(p=>`<path class="bl" d="${p.d}"/>`).join('')}
  <rect x="${I.box[0]}" y="${I.box[1]}" width="${I.box[2]}" height="${I.box[3]}" fill="none" stroke="var(--sel)" stroke-width="1.6"/>
  ${I.dots.filter(d=>ids.has(d.id)).map(d=>`<circle cx="${d.x}" cy="${d.y}" r="1.2" fill="${TY[d.t].c}"/>`).join('')}
  ${outs.map(d=>`<g class="od" data-id="${d.id}" role="button" tabindex="0" aria-label="Anlage anzeigen"><circle cx="${d.x}" cy="${d.y}" r="9" fill="transparent"/><circle cx="${d.x}" cy="${d.y}" r="3.4" fill="${TY[d.t].c}" stroke="var(--ink)" stroke-width="1"/></g>`).join('')}</svg>
  <p>Rot: der Kartenausschnitt. ${outs.length} Anlagen liegen weiter weg, tippt sie hier an.</p>`;
 $('.smk-more').textContent=`${outs.length} weiter weg`;
 $('.smk-inset').addEventListener('click',e=>{const d=e.target.closest('.od');if(!d)return;const s=SITES.find(x=>x.id==d.dataset.id);if(s){EL.classList.remove('ins');showCard(s)}});
 $('.smk-more').addEventListener('click',()=>EL.classList.toggle('ins'));

 // Grundkarte
 const L=B.layers,g=(d,a)=>d?`<path d="${d}" ${a}/>`:'';
 const ln=(d,c,w,ex='')=>d?`<path class="ln" d="${d}" style="stroke:var(${c});stroke-width:calc(${w}px * var(--s))" ${ex}/>`:'';
 world.html(`<rect width="${W}" height="${H}" fill="var(--bg)"/>`+
  g(L.wohn,'fill="var(--m-wohn)"')+g(L.wein,'fill="var(--m-wein)"')+g(L.wein,'fill="url(#smk-pv)"')+g(L.wald,'fill="var(--m-wald)"')+g(L.wald,'fill="url(#smk-pw)"')+g(L.wasser,'fill="var(--m-wasser)"')+
  '<g class="gTA"></g><g class="gBld"></g>'+ln(L.grenze,'--m-gr',1.4,'stroke-dasharray="7 4 2 4"')+ln(L.fluss,'--m-bach',2.4)+'<g class="gTL"></g>'+
  ln(L.r3,'--m-cas',3.4)+ln(L.r2,'--m-cas',4.2)+ln(L.r1,'--m-cas',5.4)+ln(L.r3,'--m-core',1.8)+ln(L.r2,'--m-core',2.4)+ln(L.r1,'--m-core',3.2)+
  ln(L.rail,'--m-rail',2.6)+ln(L.rail,'--m-core',1.2,'stroke-dasharray="6 6"'));
 const gTA=$('.gTA'),gBld=$('.gBld'),gTL=$('.gTL');
 const TS=B.ts,TSET=new Set(B.tiles.map(t=>t[0]+'_'+t[1])),TL={};let cur=new Set();
 function tileHTML(id,d){const [i,j]=id.split('_').map(Number),tr=`transform="translate(${i*TS} ${j*TS})"`;
  const a=g(d.a_wiese,'fill="var(--m-wiese)"')+g(d.a_park,'fill="var(--m-park)"')+g(d.a_friedhof,'fill="var(--m-fried)"')+g(d.a_wohn,'fill="var(--m-wohn)"')+g(d.a_wein,'fill="var(--m-wein)"')+g(d.a_wein,'fill="url(#smk-pv)"')+g(d.a_wald,'fill="var(--m-wald)"')+g(d.a_wald,'fill="url(#smk-pw)"')+g(d.a_wasser,'fill="var(--m-wasser)"')+g(d.a_wasser,'fill="url(#smk-pa)"');
  const l=ln(d.bach,'--m-bach',1.3)+ln(d.r7,'--m-trk',.8,'stroke-dasharray="3 3"')+ln(d.r6,'--m-min',.7)+ln(d.r5,'--m-min',.8)+ln(d.r4,'--m-cas',2.6)+ln(d.r4,'--m-core',1.2);
  return {a:`<g data-t="${id}">${a}</g>`,b:`<g data-t="${id}" ${tr}>${d.bld?`<path class="bld" d="${d.bld}"/>`:''}</g>`,l:`<g data-t="${id}" ${tr}>${l}</g>`}}
 function updTiles(t){
  const kr=t.k/KREF,on=kr>=1.25;gTA.style.display=gTL.style.display=on?'':'none';gBld.style.display=kr>=1.9?'':'none';
  if(!on)return;
  const i0=Math.floor(t.invertX(-sw*OS)/TS),i1=Math.floor(t.invertX(sw*(1+OS))/TS),j0=Math.floor(t.invertY(-sh*OS)/TS),j1=Math.floor(t.invertY(sh*(1+OS))/TS),want=new Set();
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){const id=i+'_'+j;if(!TSET.has(id))continue;want.add(id);
   if(!TL[id]){TL[id]='lädt';fetch(`${BASE}tiles/t${i}_${j}.json`).then(r=>r.json()).then(d=>{const h=tileHTML(id,d);
    gTA.insertAdjacentHTML('beforeend',h.a);gBld.insertAdjacentHTML('beforeend',h.b);gTL.insertAdjacentHTML('beforeend',h.l);
    TL[id]=[...EL.querySelectorAll(`[data-t="${id}"]`)];TL[id].forEach(e=>e.style.display=cur.has(id)?'':'none')}).catch(()=>{delete TL[id]})}}
  cur=want;for(const [id,els] of Object.entries(TL))if(Array.isArray(els))els.forEach(e=>e.style.display=want.has(id)?'':'none');
 }
 // Beschriftungen
 const PRI={city:0,town:1,village:2,suburb:3,peak:4,quarter:5,neighbourhood:6,hamlet:7};
 const LB=B.labels.filter(l=>l.n.length<26&&PRI[l.p]!=null).sort((a,b)=>PRI[a.p]-PRI[b.p]);
 const cls={city:'town',town:'town',village:'village',suburb:'village',peak:'peak'};
 const minK={city:0,town:.25,village:.8,suburb:1.1,peak:1.3,quarter:2,neighbourhood:2.6,hamlet:2.6},fs={town:19,village:14,small:12,peak:12};
 $('.smk-labs').innerHTML=LB.map(l=>`<text class="lab ${cls[l.p]||'small'}">${l.p==='peak'?'▲ ':''}${esc(l.n)}</text>`).join('');
 const labEls=[...EL.querySelectorAll('.smk-labs text')];let labOn=[];
 function chooseLabels(t){const kr=t.k/KREF,boxes=[];labOn=[];
  LB.forEach((l,i)=>{if(kr<minK[l.p])return;const c=cls[l.p]||'small',f=fs[c],w=(l.n.length+(l.p==='peak'?2:0))*f*(c==='town'?.78:.6)+8,x=l.x*t.k,y=l.y*t.k,b=[x-w/2,y-f-2,x+w/2,y+4];
   if(boxes.some(o=>b[0]<o[2]&&b[2]>o[0]&&b[1]<o[3]&&b[3]>o[1]))return;boxes.push(b);labOn.push(i)});
  const S=new Set(labOn);labEls.forEach((e,i)=>e.style.display=S.has(i)?'':'none')}
 // Wahrzeichen
 const LPRI={stephansdom:0,riesenrad:0,othmar:0,gloriette:1,franzensburg:1,casino:1,esterhazy:1,liechtenstein:1,wehrturm:1,kottingbrunn:1,wotruba:1,husaren:2,seegrotte:2,htl:2,muehle:2,warte:2,schwarzerturm:3};
 const lmList=D.lms.filter(l=>l[3]).map(l=>{const [x,y]=P(l[1],l[2]);return {n:l[0],x,y,sym:D.iso[l[3]],p:LPRI[l[3]]??2}}).sort((a,b)=>a.p-b.p);
 $('.smk-lms').innerHTML=lmList.map((l,i)=>{const v=l.sym.vb;return `<g class="lm iso" data-i="${i}" role="button" tabindex="0" aria-label="${esc(l.n)}"><g><g transform="translate(0 ${-(v[1]+v[3])+1.5})">${l.sym.svg}</g></g><text y="18">${esc(l.n)}</text></g>`}).join('');
 const lmEls=[...EL.querySelectorAll('.smk-lms .lm')];
 // Zoom
 let sw=EL.clientWidth,sh=EL.clientHeight;
 const KREF=.12,KMAX=KREF*10,cover=()=>Math.max(sw/W,sh/H);
 const isFull=()=>EL.classList.contains('full');
 const zoom=d3.zoom().scaleExtent([cover(),KMAX]).translateExtent([[0,0],[W,H]])
  .filter(e=>{if(e.button)return false;if(isFull())return true;
   if(e.type==='wheel'){if(e.ctrlKey||e.metaKey)return true;hint();return false}
   if(e.type.startsWith('touch')){if(e.touches&&e.touches.length>1)return true;return false}
   return true})
  .on('zoom',ev=>live(ev.transform)).on('end',ev=>settle(ev.transform));
 let T=d3.zoomIdentity,R=d3.zoomIdentity,lastQ=null,lastPQ=null,lastLQ=null,raf=0,ht=0,stT=0,T0=null;
 // Während der Geste nur die fertig gezeichneten Ebenen verschieben (GPU), neu zeichnen erst danach
 function live(t){T=t;if(!T0){frame(t);return}const s=t.k/T0.k,dx=t.x-T0.x*s,dy=t.y-T0.y*s;
  const tr=`translate(${dx}px,${dy}px) scale(${s})`;LAY.forEach(l=>l.style.transform=tr);clearTimeout(stT);stT=setTimeout(()=>settle(T),220)}
 function settle(t){clearTimeout(stT);frame(t||T)}
 let hinted=false;function hint(){if(hinted)return;hinted=true;const h=$('.smk-hint');h.classList.add('on');clearTimeout(ht);ht=setTimeout(()=>h.classList.remove('on'),2200)}
 if(touch)EL.querySelector('.smk-hit').addEventListener('touchmove',e=>{if(!isFull()&&e.touches.length===1)hint()},{passive:true});
 function frame(t){
  T=t;T0=t;const ox=sw*OS,oy=sh*OS,LW=sw*(1+2*OS),LH=sh*(1+2*OS);R=d3.zoomIdentity.translate(t.x+ox,t.y+oy).scale(t.k);
  LAY.forEach(l=>l.style.transform='');world.attr('transform',R);
  const kr=t.k/KREF;EL.style.setProperty('--s',Math.min(2.3,Math.max(.7,Math.pow(kr,.42))).toFixed(3));
  const pq=Math.floor(Math.log2(kr));if(pq!==lastPQ){lastPQ=pq;const f=1/Math.pow(2,pq);['smk-pw','smk-pv','smk-pa'].forEach(id=>document.getElementById(id).setAttribute('patternTransform',`scale(${f})`))}
  const lq=Math.round(Math.log2(t.k)*4);if(lq!==lastLQ){lastLQ=lq;chooseLabels(t)}
  labOn.forEach(i=>labEls[i].setAttribute('transform',`translate(${R.applyX(LB[i].x)},${R.applyY(LB[i].y)})`));
  const ls=Math.min(5.2,Math.max(1.6,2.5*Math.pow(kr,.55))),boxes=[];
  lmList.forEach((l,i)=>{const e=lmEls[i],v=l.sym.vb,X=R.applyX(l.x),Y=R.applyY(l.y),b=[X+v[0]*ls,Y-v[3]*ls,X+(v[0]+v[2])*ls,Y+20];
   const on=X>-150&&X<LW+150&&Y>-150&&Y<LH+250&&!(l.p>=3&&kr<2.4)&&!(l.p>=2&&kr<.7)&&!boxes.some(o=>b[0]<o[2]-6&&b[2]>o[0]+6&&b[1]<o[3]-6&&b[3]>o[1]+6);
   e.style.display=on?'':'none';if(!on)return;boxes.push(b);e.setAttribute('transform',`translate(${X},${Y})`);e.firstChild.setAttribute('transform',`scale(${ls})`);e.lastChild.style.display=kr>.9?'':'none'});
  const q=Math.round(Math.log2(t.k)*2);if(q!==lastQ){lastQ=q;rebuildPins()}else placePins();
  updTiles(t);
 }
 // Nadeln
 let groups=[],pinEls=[],sel=null;
 const icon=t=>t==='pv'?'<circle cx="0" cy="-23" r="3.6"/><path d="M0 -30.5v1.8M0 -17.3v1.8M-7.5 -23h1.8M5.7 -23h1.8M-5.3 -28.3l1.3 1.3M4 -19.7l1.3 1.3M-5.3 -17.7l1.3 -1.3M4 -26.3l1.3 -1.3"/>':t==='bat'?'<rect x="-3.6" y="-28" width="7.2" height="10.5" rx="1.2"/><path d="M-1.6 -29.6h3.2M0.6 -26l-2.2 3.4h2.6l-2 3.2"/>':'<path d="M1.2 -30l-4.6 7.4h4l-1.6 6.6 4.8 -8h-4z"/>';
 function rebuildPins(){
  const kr=T.k/KREF,vis=inArea.filter(match),rad=kr>=7?0:46/T.k,used=new Set(),order=[...vis].sort((a,b)=>a.y-b.y);groups=[];
  const cen=g=>{g.x=g.m.reduce((a,o)=>a+o.x,0)/g.m.length;g.y=g.m.reduce((a,o)=>a+o.y,0)/g.m.length};
  for(const s of order){if(used.has(s))continue;const gp={m:[s]};used.add(s);
   if(rad>0)for(const o of order){if(!used.has(o)&&Math.hypot(o.x-s.x,o.y-s.y)<rad){gp.m.push(o);used.add(o)}}cen(gp);groups.push(gp)}
  if(rad>0){let ch=true;while(ch){ch=false;for(let i=0;i<groups.length&&!ch;i++)for(let j=i+1;j<groups.length;j++){const A=groups[i],Bq=groups[j],lim=(A.m.length>1||Bq.m.length>1?44:26)/T.k;
   if(Math.hypot(A.x-Bq.x,A.y-Bq.y)<lim){A.m.push(...Bq.m);cen(A);groups.splice(j,1);ch=true;break}}}}
  groups.sort((a,b)=>a.y-b.y);
  $('.smk-pins').innerHTML=groups.map((g,i)=>{
   if(g.m.length>1){const r=g.m.length>9?19:16,pv=g.m.filter(s=>s.t==='pv').length/g.m.length,C=2*Math.PI*(r+3);
    return `<g class="cl" data-g="${i}" role="button" tabindex="0" aria-label="${g.m.length} Anlagen, hineinzoomen"><circle class="c2" r="${r+3}" stroke-dasharray="${C*pv} ${C}" transform="rotate(-90)"/><circle class="c1" r="${r}"/><text>${g.m.length}</text></g>`}
   const s=g.m[0];
   return `<g class="pin${sel===s?' on':''}" data-g="${i}" role="button" tabindex="0" aria-label="${esc(TY[s.t].l)} in ${esc(s.ort)}"><ellipse class="sh" rx="7" ry="2.6"/><path class="dr" fill="${TY[s.t].c}" d="M0 0C-3 -6 -12 -13 -12 -23a12 12 0 0 1 24 0c0 10 -9 17 -12 23z"/><circle cy="-23" r="8.4" fill="var(--pinin)"/><g class="ic">${icon(s.t)}</g></g>`}).join('');
  pinEls=[...EL.querySelectorAll('.smk-pins > g')];placePins();
 }
 function placePins(){groups.forEach((g,i)=>pinEls[i]?.setAttribute('transform',`translate(${R.applyX(g.x)},${R.applyY(g.y)})`))}
 function zoomTo(pts,maxKa=8){
  const xs=pts.map(p=>p.x),ys=pts.map(p=>p.y),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const k=Math.max(cover(),Math.min(KREF*maxKa,KMAX,.7*Math.min(sw/Math.max(x1-x0,60),sh/Math.max(y1-y0,60))));
  svg.transition().duration(RM?0:650).call(zoom.transform,d3.zoomIdentity.translate(sw/2,sh/2).scale(k).translate(-(x0+x1)/2,-(y0+y1)/2));
 }
 // Vollbild
 function setFull(on,push=true){
  if(on===isFull())return;const c=[T.invertX(sw/2),T.invertY(sh/2)],k=T.k;
  EL.classList.toggle('full',on);document.documentElement.classList.toggle('smk-lock',on);
  if(!on){$('.smk-card').hidden=true;EL.classList.remove('open','ins');sel=null}
  sw=EL.clientWidth;sh=EL.clientHeight;zoom.scaleExtent([cover(),KMAX]);
  svg.call(zoom.transform,d3.zoomIdentity.translate(sw/2,sh/2).scale(Math.max(cover(),k)).translate(-c[0],-c[1]));
  if(on&&push){try{history.pushState({smk:1},'')}catch(e){}}
  if(!on&&push&&history.state&&history.state.smk){try{history.back()}catch(e){}}
  if(on)$('.smk-x').focus({preventScroll:true});
 }
 addEventListener('popstate',()=>{if(isFull())setFull(false,false)});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&isFull())setFull(false)});
 $('.smk-open').addEventListener('click',()=>setFull(true));$('.smk-tag').addEventListener('click',()=>setFull(true));
 $('.smk-x').addEventListener('click',()=>setFull(false));
 function setHead(c){EL.classList.toggle('hc',c);$('.smk-hx').setAttribute('aria-expanded',String(!c));if(EL.classList.contains('open'))fitCard();(c?$('.smk-hb'):$('.smk-hx')).focus({preventScroll:true})}
 $('.smk-hx').addEventListener('click',()=>setHead(true));$('.smk-hb').addEventListener('click',()=>setHead(false));
 function act(e){
  const c=e.target.closest('.cl');if(c){const g=groups[+c.dataset.g];if(!isFull())setFull(true);zoomTo(g.m,Math.max(T.k/KREF*2.2,3));return}
  const p=e.target.closest('.pin');if(p){sel=groups[+p.dataset.g].m[0];if(!isFull())setFull(true);showCard(sel);rebuildPins();return}
  const l=e.target.closest('.lm');if(l){if(!isFull())setFull(true);showLm(lmList[+l.dataset.i])}
 }
 EL.querySelector('.smk-ov').addEventListener('click',act);
 EL.querySelector('.smk-ov').addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();act(e)}});
 function fitCard(){const h=$(EL.classList.contains('hc')?'.smk-hb':'.smk-head').getBoundingClientRect(),e=EL.getBoundingClientRect();EL.style.setProperty('--hb',Math.round(h.bottom-e.top)+'px')}
 function openCard(html){const c=$('.smk-card');c.hidden=false;EL.classList.add('open');fitCard();c.innerHTML='<button class="x" type="button" aria-label="Schließen">×</button>'+html}
 function showLm(l){
  const near=SITES.filter(s=>s.near===l.n);
  openCard(`<div class="tag">Wahrzeichen</div><h3>${esc(l.n)}</h3><p class="near">${near.length?`${near.length} ${near.length===1?'Anlage':'Anlagen'} von uns in der Nähe.`:'Hier haben wir noch nichts gebaut. Noch.'}</p>
  ${near.length?`<p class="note"><button class="go" type="button">Anlagen in der Nähe zeigen</button></p>`:''}`);
  const g=$('.smk-card .go');if(g)g.onclick=()=>zoomTo([...near,l],7);
 }
 function showCard(s){
  if(!isFull())setFull(true);
  const big=[s.kwp?`<div><b>${nf(s.kwp)}</b><span>kWp</span></div>`:'',s.kwh?`<div><b>${nf(s.kwh,1)}</b><span>kWh Speicher</span></div>`:'',s.mod?`<div><b>${nf(s.mod,0)}</b><span>Module</span></div>`:''].join('');
  const rows=[['Module',s.mt],['Wechselrichter',s.wr],['Speicher',s.bt],['Notstrom',s.ns?'ja, Ersatzstrom im Haus':null],['Montage',s.ma]].filter(r=>r[1]);
  const title=(s.gw?'Gewerbe · ':'')+(s.t==='pv'?'Photovoltaik-Anlage':s.t==='bat'?'Batteriespeicher':'Netzanschluss für PV');
  openCard(`<div class="tag"><i style="background:${TY[s.t].c}"></i>${esc(title)}</div>
  <h3>${esc(s.ort)}</h3><p class="near">${s.near?'in der Nähe: '+esc(s.near)+' · ':''}seit ${s.years[0]}</p>
  ${big?`<div class="big">${big}</div>`:''}
  ${rows.length?`<dl>${rows.map(r=>`<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join('')}</dl>`:''}
  <div class="h4">Was wir dort gemacht haben</div>
  <ul class="tl">${s.e.map(e=>{const m=+e.d.slice(5,7);return `<li><time>${m?MON[m-1]+' ':''}${e.d.slice(0,4)}</time><span>${ELB[e.k]}${e.kwp?' · '+nf(e.kwp)+' kWp':''}${e.kwh?' · '+nf(e.kwh,1)+' kWh':''}</span></li>`}).join('')}</ul>
  <p class="note">Standort absichtlich ungefähr, auf rund 400 m genau.</p>`);
 }
 $('.smk-card').addEventListener('click',e=>{if(e.target.closest('.x')){$('.smk-card').hidden=true;EL.classList.remove('open');sel=null;rebuildPins()}});
 $('.smk-zb .zi').onclick=()=>svg.transition().duration(300).call(zoom.scaleBy,1.6);
 $('.smk-zb .zo').onclick=()=>svg.transition().duration(300).call(zoom.scaleBy,1/1.6);
 svg.call(zoom).on('dblclick.zoom',null);
 const md=B.labels.find(l=>l.n==='Mödling')||{x:W/2,y:H/2};
 svg.call(zoom.transform,d3.zoomIdentity.translate(sw/2,sh*.5).scale(Math.max(cover(),KREF*(sw<500?.75:1))).translate(-md.x,-md.y));
 new ResizeObserver(()=>{const nw=EL.clientWidth,nh=EL.clientHeight;if(Math.abs(nw-sw)<2&&Math.abs(nh-sh)<2)return;const c=[T.invertX(sw/2),T.invertY(sh/2)];sw=nw;sh=nh;zoom.scaleExtent([cover(),KMAX]);svg.call(zoom.transform,d3.zoomIdentity.translate(sw/2,sh/2).scale(Math.max(cover(),T.k)).translate(-c[0],-c[1]))}).observe(EL);
 $('.smk-load').remove();EL.classList.add('ready');
 // Hinweis zum Ausprobieren: einmal zeigen, wenn die Karte im Bild ist
 const gest=$('.smk-gest');let gDone=false;const gOff=()=>{if(gDone)return;gDone=true;gest.classList.remove('on');setTimeout(()=>gest.remove(),400)};
 ['touchstart','pointerdown','wheel'].forEach(ev=>EL.addEventListener(ev,gOff,{passive:true,once:true}));
 const gio=new IntersectionObserver(es=>{if(es[0].isIntersecting){gio.disconnect();setTimeout(()=>{if(!gDone&&!isFull()){gest.classList.add('on');setTimeout(gOff,RM?5000:6400)}},700)}},{threshold:.6});gio.observe(EL);
}
})();
