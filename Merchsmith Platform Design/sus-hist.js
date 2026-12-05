/* ============================================================
   sus-hist.js — sustainability over time + printable report (Nov 2026)
   Sales history: in production this is every order line (date, customer, supplier, product, value),
   valued at the product's score when it was sold. The prototype generates a deterministic monthly
   history (Jan 2025 → this month) from each product's usage totals, with buying drifting towards
   higher-scoring products, and uses today's scores. Clearly labelled "sample history".
   window.MSSUSHIST:
     rows({cust, supplier, pids})        → [{m:'2026-03', pid, cust, supplier, units, value, p, s}]
     PERIODS · periodRange(key)          → {cur:[from,to], prev:[from,to], label:{cur,prev}}
     stats(rows,[from,to])               → {value, goodValue, goodShare, score, units, byBand}
     compare(rows,key)                   → {cur, prev, label}
     statements(cmp,{who})               → [plain-English lines for advertising]
     chartSVG(rows,{months})             → monthly bars by score band + Good-or-better share line
     report({title, org, who, rows, period, extraHTML})  → printable report overlay (Print / Save as PDF)
     CUSTOMERS
   ============================================================ */
window.MSSUSHIST=window.MSSUSHIST||(function(){
  const M=()=>window.MSSUS;
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const gbp=n=>'£'+Math.round(n).toLocaleString('en-GB');
  const CUSTOMERS={citrix:'Citrix',northwind:'Northwind Ltd',volt:'Volt Studios',fernlea:'Fernlea Farm Foods',brightpath:'Brightpath Learning',meridian:'Meridian Capital',oakhill:'Oakhill School',lumio:'Lumio Tech'};
  const CK=Object.keys(CUSTOMERS);
  const NOW=new Date(); const NY=NOW.getFullYear(), NM=NOW.getMonth()+1;
  const mk=(y,m)=>y+'-'+String(m).padStart(2,'0');
  // comparisons only use COMPLETE months: END is last month, so a part-month never skews a year-on-year figure
  const addM=(m,n)=>{ let y=+m.slice(0,4), mo=+m.slice(5)+n; while(mo<1){ mo+=12; y--; } while(mo>12){ mo-=12; y++; } return mk(y,mo); };
  const END=addM(mk(NY,NM),-1), START=mk(NY-2,1);
  const MONTHS=(()=>{ const a=[]; for(let m=START;m<=END;m=addM(m,1)) a.push(m); return a; })();
  const MLBL=m=>new Date(m+'-01T00:00:00').toLocaleDateString('en-GB',{month:'short'});
  function rng(s){ let h=2166136261; for(const c of String(s)) h=Math.imul(h^c.charCodeAt(0),16777619); return ()=>{ h=Math.imul(h^(h>>>15),2246822507); h=Math.imul(h^(h>>>13),3266489909); return ((h^=h>>>16)>>>0)/4294967296; }; }

  let CACHE=null, CKEY='';
  function all(){ const key=JSON.stringify(M().rules().weights)+(localStorage.getItem('ms-sus-edits')||'').length;
    if(CACHE&&CKEY===key) return CACHE; CKEY=key; const out=[];
    let P=[]; try{ P=MSCAT.all().filter(p=>p.usage&&p.usage.units>0); }catch(e){}
    P.forEach(p=>{ const s=M().score(p), r=rng('hist-'+p.id), U=p.usage.units*2.2, tilt=(s.total-50)/50;
      // customers for this product (Citrix buys more of everything)
      const cs=CK.filter((c,i)=>c==='citrix'?r()>.25:r()>.62); if(!cs.length) cs.push(CK[Math.floor(r()*CK.length)]);
      const w=MONTHS.map((m,i)=>{ const t=i/(MONTHS.length-1); const season=1+.35*Math.sin((+m.slice(5)-3)/12*2*Math.PI); return Math.max(.04,season*(1+.5*t)*(1+1.5*tilt*(t-.45))*(.7+r()*.6)); });
      const W=w.reduce((a,b)=>a+b,0);
      MONTHS.forEach((m,i)=>{ const units=Math.round(U*w[i]/W); if(!units) return;
        cs.forEach((c,k)=>{ const share=c==='citrix'?.45:(.55/Math.max(1,cs.length-(cs.includes('citrix')?1:0))); const u=Math.round(units*(cs.length===1?1:share)); if(u>0) out.push({m,pid:p.id,cust:c,supplier:p.supplier,units:u,value:u*(p.priceFrom||0),p,s}); }); }); });
    CACHE=out; return out; }
  window.addEventListener('ms-sus-change',()=>{ CACHE=null; });
  function rows(f){ f=f||{}; return all().filter(r=>(!f.cust||r.cust===f.cust)&&(!f.supplier||r.supplier===f.supplier)&&(!f.pids||f.pids.has(r.pid))); }

  const PERIODS=[['12m','Last 12 months vs the 12 months before'],['ytd','Year to date vs same months last year'],['q','Last 3 months vs same months last year'],['m','Last month vs same month last year'],['custom','Choose dates…']];
  const MLONG=m=>new Date(m+'-01T00:00:00').toLocaleDateString('en-GB',{month:'long',year:'numeric'});
  const fmtR=(a,b)=>a===b?MLONG(a):(a.slice(0,4)===b.slice(0,4)?MLBL(a)+'–'+MLBL(b)+' '+b.slice(0,4):MLBL(a)+' '+a.slice(0,4)+' – '+MLBL(b)+' '+b.slice(0,4));
  // per: '12m' | 'ytd' | 'q' | 'm' | {key:'custom', from:'YYYY-MM', to:'YYYY-MM'} — always compared with the same months a year earlier
  function periodRange(per){ const key=per&&per.key||per; let a,b=END;
    if(key==='custom'){ a=per.from; b=per.to; if(!a||!b) { a=addM(END,-11); b=END; } if(a>b){ const t=a; a=b; b=t; } if(b>END) b=END; if(a<addM(START,12)) a=addM(START,12); }
    else if(key==='12m') a=addM(END,-11); else if(key==='q') a=addM(END,-2); else if(key==='m') a=END; else a=END.slice(0,4)+'-01';
    const cur=[a,b], prev=[addM(a,-12),addM(b,-12)]; return {cur,prev,label:{cur:fmtR(...cur),prev:fmtR(...prev)},key}; }
  const MIN_FROM=()=>addM(START,12);
  function stats(R,[from,to]){ const top=(M().rules().labels.slice().sort((a,b)=>b[0]-a[0])[1]||[60])[0];
    const X=R.filter(r=>r.m>=from&&r.m<=to), value=X.reduce((s,r)=>s+r.value,0), good=X.filter(r=>r.s.shown>=top), goodValue=good.reduce((s,r)=>s+r.value,0);
    const byBand={}; X.forEach(r=>{ byBand[r.s.label]=(byBand[r.s.label]||0)+r.value; });
    const pill=M().PILLARS.map((P,i)=>value?X.reduce((s,r)=>s+r.s.pillars[i].score*r.value,0)/value:0);
    return {value,goodValue,goodShare:value?goodValue/value:0,score:value?X.reduce((s,r)=>s+r.s.total*r.value,0)/value:0,units:X.reduce((s,r)=>s+r.units,0),byBand,pillars:pill,n:X.length}; }
  function compare(R,per){ const P=periodRange(per); return {cur:stats(R,P.cur),prev:stats(R,P.prev),label:P.label,key:P.key,range:P}; }
  const pctCh=(a,b)=>b?Math.round((a-b)/b*100):null;
  // Statements are rebuilt from the data every time (nothing is typed in): they roll forward each month as a new month completes.
  // A line only appears when both periods have enough orders to compare (MIN_LINES), and each is tagged up/down.
  const MIN_LINES=8;
  function statementList(c,o){ o=o||{}; const money=o.money!==false, L=[], we=o.who==='customer'?'our':o.who==='supplier'?'our products’':'our', enough=c.cur.n>=MIN_LINES&&c.prev.n>=MIN_LINES;
    if(!enough) return [{t:'Not enough orders in both periods to make a fair comparison yet.',dir:'info'}];
    const top=(M().rules().labels.slice().sort((a,b)=>b[0]-a[0])[1]||[60,'Good'])[1]+'-or-better';
    const gv=pctCh(c.cur.goodValue,c.prev.goodValue), share=[Math.round(c.prev.goodShare*100),Math.round(c.cur.goodShare*100)], sc=[Math.round(c.prev.score),Math.round(c.cur.score)];
    const noun=o.who==='customer'?'spend on':'sales of', what=o.who==='customer'?'spend':'sales';
    if(gv!=null&&gv!==0) L.push({dir:gv>0?'up':'down',t:`${cap(noun)} ${top} products ${gv>0?'rose':'fell'} ${Math.abs(gv)}% in ${c.label.cur}, compared with ${c.label.prev}${money?` (${gbp(c.prev.goodValue)} → ${gbp(c.cur.goodValue)})`:''}.`});
    if(share[1]!==share[0]) L.push({dir:share[1]>share[0]?'up':'down',t:`${top.charAt(0).toUpperCase()+top.slice(1)} products made up ${share[1]}% of ${we} ${what}, ${share[1]>share[0]?'up':'down'} from ${share[0]}%.`});
    if(sc[1]!==sc[0]) L.push({dir:sc[1]>sc[0]?'up':'down',t:`The average sustainability score of what ${o.who==='customer'?'we bought':'we sold'} ${sc[1]>sc[0]?'rose':'fell'} from ${sc[0]} to ${sc[1]} out of 100.`});
    if(!L.length) L.push({dir:'info',t:'No change worth reporting between these periods.'});
    return L; }
  function statements(c,o){ return statementList(c,o).map(x=>x.t); }
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);

  const BANDCOL=['#1d7c4d','#6aa84f','#d9a441','#e3846f','#c0392b'];
  function chartSVG(R,o){ o=o||{}; const ms=o.months||MONTHS, B=M().rules().labels.slice().sort((a,b)=>b[0]-a[0]);
    const data=ms.map(m=>{ const X=R.filter(r=>r.m===m), v=X.reduce((s,r)=>s+r.value,0); return {m,v,b:B.map(([min],i)=>X.filter(r=>r.s.shown>=min&&(i===0||r.s.shown<B[i-1][0])).reduce((s,r)=>s+r.value,0)),g:v?X.filter(r=>r.s.shown>=B[1][0]).reduce((s,r)=>s+r.value,0)/v:0}; });
    const pct=o.money===false; if(pct) data.forEach(d=>{ if(d.v){ d.b=d.b.map(x=>x/d.v); } d.v=d.v?1:0; });
    const W=760,H=230,pl=46,pr=40,pt=12,pb=28, mx=pct?1:Math.max(1,...data.map(d=>d.v)), bw=(W-pl-pr)/data.length;
    const y=v=>pt+(H-pt-pb)*(1-v/mx), yg=g=>pt+(H-pt-pb)*(1-g);
    let s=`<svg class="sh-chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Monthly sales by sustainability band">`;
    [0,.5,1].forEach(f=>{ const yy=pt+(H-pt-pb)*(1-f); s+=`<line x1="${pl}" x2="${W-pr}" y1="${yy}" y2="${yy}" stroke="#e3e5ee"/><text x="${pl-6}" y="${yy+4}" text-anchor="end" font-size="10" fill="#7a7f93">${pct?Math.round(f*100)+'%':f?gbp(mx*f):'0'}</text>${pct?'':`<text x="${W-pr+6}" y="${yy+4}" font-size="10" fill="#1d7c4d">${Math.round(f*100)}%</text>`}`; });
    if(o.split){ const i=ms.indexOf(o.split); if(i>0){ const x=pl+i*bw; s+=`<line x1="${x}" x2="${x}" y1="${pt}" y2="${H-pb}" stroke="#9aa0b4" stroke-dasharray="3 3"/>`; } }
    data.forEach((d,i)=>{ let acc=0; const x=pl+i*bw+bw*.18;
      d.b.slice().reverse().forEach((v,j)=>{ const bi=B.length-1-j; if(!v) return; const y0=y(acc), y1=y(acc+v); s+=`<rect x="${x}" y="${y1}" width="${bw*.64}" height="${y0-y1}" fill="${BANDCOL[bi]}"><title>${esc(B[bi][1])}: ${pct?Math.round(v*100)+'%':gbp(v)}</title></rect>`; acc+=v; });
      if(i%(data.length>28?3:data.length>14?2:1)===0||i===data.length-1) s+=`<text x="${x+bw*.32}" y="${H-10}" text-anchor="middle" font-size="10" fill="#7a7f93">${MLBL(d.m)}${d.m.endsWith('-01')?' '+d.m.slice(2,4):''}</text>`; });
    if(!pct) s+=`<polyline fill="none" stroke="#1d7c4d" stroke-width="2" points="${data.map((d,i)=>(pl+i*bw+bw/2)+','+yg(d.g)).join(' ')}"/>`;
    if(!pct) data.forEach((d,i)=>{ s+=`<circle cx="${pl+i*bw+bw/2}" cy="${yg(d.g)}" r="2.6" fill="#1d7c4d"><title>${MLBL(d.m)} ${d.m.slice(0,4)}: ${Math.round(d.g*100)}% ${esc(B[1][1])} or better</title></circle>`; });
    return s+`</svg><div class="sh-leg">${B.map(([,l],i)=>`<span><i style="background:${BANDCOL[i]}"></i>${esc(l)}</span>`).join('')}${pct?'':`<span><i class="ln"></i>Share ${esc(B[1][1])} or better</span>`}${pct?'<span>Bars show each month’s share by score band</span>':''}</div>`; }

  // comparison cards
  function cardsHTML(c,o){ o=o||{}; const top=(M().rules().labels.slice().sort((a,b)=>b[0]-a[0])[1]||[60,'Good'])[1], w=o.who==='customer'?'spend':'sales';
    const pc=v=>v==null?'—':(v>=0?'+':'')+v+'%';
    const K=o.money===false?[
      ['Change in '+w,pc(pctCh(c.cur.value,c.prev.value)),'vs '+c.label.prev,null,''],
      ['Change in '+top+' or better '+w,pc(pctCh(c.cur.goodValue,c.prev.goodValue)),'vs '+c.label.prev,null,''],
      ['Share '+top+' or better',Math.round(c.cur.goodShare*100)+'%',c.label.prev+': '+Math.round(c.prev.goodShare*100)+'%',Math.round((c.cur.goodShare-c.prev.goodShare)*100),' pts'],
      ['Average score of '+(o.who==='customer'?'purchases':'sales'),Math.round(c.cur.score)+'',c.label.prev+': '+Math.round(c.prev.score),Math.round(c.cur.score-c.prev.score),' pts']]
     .map(([l,a,sub,ch,u])=>[l,a,null,ch,u,sub]):[[o.who==='customer'?'Spend':'Sales',gbp(c.cur.value),gbp(c.prev.value),pctCh(c.cur.value,c.prev.value),'%'],
      [top+' or better '+(o.who==='customer'?'spend':'sales'),gbp(c.cur.goodValue),gbp(c.prev.goodValue),pctCh(c.cur.goodValue,c.prev.goodValue),'%'],
      ['Share '+top+' or better',Math.round(c.cur.goodShare*100)+'%',Math.round(c.prev.goodShare*100)+'%',Math.round((c.cur.goodShare-c.prev.goodShare)*100),' pts'],
      ['Average score of '+(o.who==='customer'?'purchases':'sales'),Math.round(c.cur.score)+'',Math.round(c.prev.score)+'',Math.round(c.cur.score-c.prev.score),' pts']];
    return `<div class="sh-cards">${K.map(([l,a,b,ch,u,sub])=>`<div class="sh-card"><span>${esc(l)}</span><b>${a}</b><small>${sub?esc(sub):esc(c.label.prev)+': '+b}</small>${ch==null?'':`<em class="${ch>=0?'up':'down'}">${ch>=0?'▲ +':'▼ '}${ch}${u}</em>`}</div>`).join('')}</div>`; }

  // ---- printable report ----
  function report(o){ const per=o.period||'12m', c=compare(o.rows,per), money=o.money!==false, st=statementList(c,{who:o.who,money}).filter(x=>x.dir!=='info'), T=M().theme(o.who==='admin'?'admin':'dist'), PR=periodRange(per);
    const topProds=Object.values(o.rows.reduce((a,r)=>{ if(r.m<PR.cur[0]||r.m>PR.cur[1]) return a; const k=r.pid; (a[k]=a[k]||{p:r.p,s:r.s,v:0}).v+=r.value; return a; },{})).sort((a,b)=>b.v-a.v).slice(0,8);
    const months=MONTHS.filter(m=>(m>=PR.prev[0]&&m<=PR.prev[1])||(m>=PR.cur[0]&&m<=PR.cur[1]));
    const w=document.createElement('div'); w.className='sh-rep';
    w.innerHTML=`<div class="sh-bar"><b>Sustainability report</b><span></span><button class="sh-btn" data-print>Print / Save as PDF</button><button class="sh-btn ghost" data-close>Close</button></div>
      <article class="sh-doc">
        <header class="sh-dh" style="background:${T.bg};color:${T.text}"><div><small>${esc(o.org||'')}</small><h1>${esc(o.title||'Sustainability report')}</h1><p>${esc(c.label.cur)} compared with ${esc(c.label.prev)}</p></div><span class="sh-logo" style="color:${T.muted}">${M().LOGO||'Evermerch'}</span></header>
        <section><h2>Highlights</h2><ul class="sh-st">${st.map(x=>`<li class="${x.dir}">${esc(x.t)}</li>`).join('')||'<li>No change worth reporting between these periods.</li>'}</ul></section>
        <section>${cardsHTML(c,{who:o.who,money})}</section>
        <section><h2>Month by month</h2>${chartSVG(o.rows,{months,money,split:PR.cur[0]})}</section>
        <section class="sh-two"><div><h2>Pillars (${o.who==='customer'?'spend':'sales'}-weighted, ${esc(c.label.cur)})</h2>${M().PILLARS.map((P,i)=>`<div class="sh-pr"><span>${esc(P.t)}</span><i><u style="width:${c.cur.pillars[i]/5*100}%;background:${T.bars[i]}"></u></i><b>${c.cur.pillars[i].toFixed(1)}/5</b></div>`).join('')}</div>
          <div><h2>Top products</h2>${topProds.map(x=>`<div class="sh-tp"><span>${esc(x.p.name)}</span><b>${x.s.shown} · ${esc(x.s.label)}</b><small>${money?gbp(x.v):Math.round(x.v/(c.cur.value||1)*100)+'% of '+(o.who==='customer'?'spend':'sales')}</small></div>`).join('')}</div></section>
        ${o.extraHTML||''}
        <footer class="sh-foot">Scores by Evermerch rules v${esc(M().rules().version)} (${esc(M().rules().epiEdition)}): five pillars scored 0–5 and weighted to 100; missing data scores 0. Figures compare the same months in each year. Figures use complete months only, to the end of ${esc(MLONG(END))}. Prototype: sample sales history valued at today’s scores. Generated ${new Date().toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}.</footer>
      </article>`;
    document.body.appendChild(w); document.body.classList.add('sh-open');
    w.addEventListener('click',e=>{ if(e.target.closest('[data-close]')){ w.remove(); document.body.classList.remove('sh-open'); } if(e.target.closest('[data-print]')){ if(window.MSDOCNAME) MSDOCNAME.print(window,MSDOCNAME.make({co:o.org||'',type:o.title||'Sustainability Report',ver:MSDOCNAME.day()})); else window.print(); } }); }

  const css=`.sh-chart{width:100%;height:auto;display:block;} .sh-leg{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--ink-2);margin-top:6px;} .sh-leg span{display:flex;align-items:center;gap:6px;} .sh-leg i{width:10px;height:10px;border-radius:3px;display:inline-block;} .sh-leg i.ln{height:2px;width:16px;background:#1d7c4d;border-radius:0;}
  .sh-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;} .sh-card{background:#fff;border:1px solid var(--line-soft);border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:3px;}
  .sh-card span{font-size:12.5px;font-weight:700;color:var(--ink-2);} .sh-card b{font-family:var(--serif);font-weight:500;font-size:30px;line-height:1.1;} .sh-card small{font-size:12px;color:var(--muted);} .sh-card em{font-style:normal;font-size:13px;font-weight:800;} .sh-card em.up{color:var(--green-deep,#1d7c4d);} .sh-card em.down{color:#b3261e;}
  .sh-rep{position:fixed;inset:0;z-index:2100;background:#e9ebf2;overflow:auto;font-family:var(--sans);color:var(--ink);}
  .sh-bar{position:sticky;top:0;display:flex;align-items:center;gap:10px;background:#fff;border-bottom:1px solid var(--line-soft);padding:12px 22px;z-index:2;} .sh-bar span{flex:1;}
  .sh-btn{font:inherit;font-size:14px;font-weight:700;border:0;border-radius:11px;padding:9px 16px;cursor:pointer;background:var(--periwinkle-deep);color:#fff;} .sh-btn.ghost{background:#fff;color:var(--ink);border:1.5px solid var(--line-soft);}
  .sh-doc{background:#fff;width:min(900px,100%);margin:24px auto;border-radius:14px;overflow:hidden;box-shadow:0 10px 40px rgba(20,22,45,.12);}
  .sh-doc section{padding:16px 34px;} .sh-doc h2{font-family:var(--serif);font-weight:500;font-size:21px;margin:0 0 10px;}
  .sh-dh{display:flex;justify-content:space-between;align-items:flex-start;gap:20px;padding:30px 34px;} .sh-dh h1{font-family:var(--serif);font-weight:500;font-size:34px;margin:2px 0 6px;} .sh-dh p{margin:0;opacity:.85;} .sh-dh small{font-size:13px;font-weight:700;opacity:.85;}
  .sh-logo .sp-wm{height:24px;width:auto;}
  .sh-st{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px;font-size:15px;line-height:1.5;}
  .sh-st li.down{color:#8a5a00;} 
  .sh-two{display:grid;grid-template-columns:1fr 1fr;gap:26px;} .sh-pr{display:grid;grid-template-columns:110px 1fr 46px;gap:10px;align-items:center;font-size:13px;margin-bottom:8px;} .sh-pr i{height:9px;border-radius:999px;background:#eef0f5;overflow:hidden;} .sh-pr u{display:block;height:100%;}
  .sh-tp{display:grid;grid-template-columns:1fr auto;gap:0 10px;padding:7px 0;border-top:1px solid #eef0f5;font-size:13px;} .sh-tp small{grid-column:1/-1;color:var(--muted);}
  .sh-foot{padding:16px 34px 26px;font-size:11.5px;color:var(--muted);line-height:1.5;}
  @media print{ body.sh-open>*:not(.sh-rep){display:none!important;} .sh-rep{position:static;background:#fff;overflow:visible;} .sh-bar{display:none;} .sh-doc{margin:0;box-shadow:none;width:100%;border-radius:0;} .sh-dh,.sh-card,.sh-chart rect,.sh-pr u{-webkit-print-color-adjust:exact;print-color-adjust:exact;} }`;
  const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  return {rows,PERIODS,periodRange,stats,compare,statements,statementList,chartSVG,cardsHTML,report,CUSTOMERS,MONTHS,END,MIN_FROM,addM,MLONG,MIN_LINES};
})();
