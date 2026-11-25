/* ============================================================
   sus-dash.js — the Sustainability card on each user's dashboard (Nov 2026)
   Home (Merchsmith Home.html): distributor · customer (and customer team users) · supplier
   Platform Admin (Merchsmith Admin.html › Dashboard): platform-wide.
   Shows the few figures that matter most for that user, one thing to act on, and their goals,
   each linking into Sustainability. Customers only see it when the distributor shows scores.
   Needs MSSUS (sus-score.js) · MSSUSHIST (sus-hist.js) · MSCAT · MSSUSDATA.
   ============================================================ */
(function(){
  const M=window.MSSUS, H=window.MSSUSHIST, SD=window.MSSUSDATA; if(!M||!window.MSCAT) return;
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
  const avg=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
  const roleNow=()=>(window.MSID&&MSID.current&&MSID.current())||'distributor';
  const SP='Merchsmith Sustainability.html';
  const CUST='citrix';
  const bands=()=>M.rules().labels.slice().sort((a,b)=>b[0]-a[0]);
  const BANDCOL=['#1d7c4d','#6aa84f','#d9a441','#e3846f','#c0392b'];
  const colOf=n=>BANDCOL[bands().findIndex(b=>n>=b[0])]||'#999';
  const supName=()=>{ try{ const subs=MSCAT.suppliers(), pref=(window.MSID&&MSID.SUPPLIER&&MSID.SUPPLIER.name)||'BagWorks UK', hit=subs.find(s=>s.name===pref);
    if(hit&&hit.count>=10) return hit.name; return (subs.slice().sort((a,b)=>b.count-a.count)[0]||{name:pref}).name; }catch(e){ return 'BagWorks UK'; } };
  const ch=(a,b,u)=>{ if(b==null||a==null||isNaN(a-b)) return ''; const d=Math.round(a-b); return `<em class="${d>=0?'up':'down'}">${d>=0?'▲ +':'▼ '}${d}${u||''}</em>`; };
  const stat=(v,l,sub,href,extra)=>`<a class="sd-st" href="${href}"><b${extra&&extra.col?` style="color:${extra.col}"`:''}>${v}</b><span>${l}</span>${sub?`<small>${sub}</small>`:''}</a>`;

  // goals the user is tracking (kept by the Sustainability page): count, achieved, next deadline
  function goalsLine(who,link){ const G=J('ms-sus-goals-'+who,[]), act=G.filter(g=>g.status==='active'), done=G.filter(g=>g.status==='achieved');
    if(!G.length) return `<a class="sd-goal" href="${link}"><b>No goals yet</b><span>Adopt a suggested goal to track your progress →</span></a>`;
    const next=act.filter(g=>g.deadline).sort((a,b)=>a.deadline.localeCompare(b.deadline))[0]||act[0];
    const late=next&&next.deadline&&next.deadline<new Date().toISOString().slice(0,10);
    return `<a class="sd-goal" href="${link}"><b>${act.length} goal${act.length===1?'':'s'} in progress${done.length?' · '+done.length+' achieved':''}</b>${next?`<span>${late?'Overdue':'Next'}: ${esc(next.title)}${next.deadline?' · '+(late?'was due ':'by ')+new Date(next.deadline+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'}):''} →</span>`:'<span>See your goals →</span>'}</a>`; }
  const cmp12=rows=>H?H.compare(rows,'12m'):null;

  function distributor(){ let R=[]; try{ R=(MSCAT.distRange?MSCAT.distRange():[]); if(!R.length) R=MSCAT.all(); }catch(e){}
    const S=R.map(p=>({p,s:M.score(p),u:p.usage||{}})), a=avg(S.map(x=>x.s.total)), top=bands()[1]||[60,'Good'];
    const c=H?cmp12(H.rows({pids:new Set(R.map(p=>p.id))})):null, na=S.filter(x=>x.s.pillars.some(y=>y.na)).length;
    const lim=(bands()[2]||[40])[0], low=S.filter(x=>x.u.orders>0&&x.s.shown<lim).sort((x,y)=>(y.u.units*(y.p.priceFrom||0))-(x.u.units*(x.p.priceFrom||0)));
    const act=low.length?{t:`${low.length} products scoring under ${lim} are still being ordered`,s:`Biggest: ${esc(low[0].p.name)} (${low[0].s.shown}). Offer a higher-scoring alternative when quoting.`,h:SP+'#tab=activity'}
      :{t:`${na} products have missing sustainability data`,s:'Missing data scores 0. Ask suppliers to fill the gaps.',h:SP+'#tab=range'};
    return card('Your range',`
      ${stat(Math.round(a),'Range average score',esc(M.labelFor(Math.round(a))),SP+'#tab=overview',{col:colOf(a)})}
      ${c?stat(Math.round(c.cur.goodShare*100)+'%',`Sales rated ${esc(top[1])} or better`,'last 12 months '+ch(c.cur.goodShare*100,c.prev.goodShare*100,' pts'),SP+'#tab=progress'):''}
      ${c?stat(Math.round(c.cur.score),'Average score of sales','last 12 months '+ch(c.cur.score,c.prev.score,' pts'),SP+'#tab=progress',{col:colOf(c.cur.score)}):''}
      ${stat(na,'Products with Data NA','of '+R.length+' in your range',SP+'#tab=range')}`,act,goalsLine('distributor',SP+'#tab=overview'),SP); }

  function customer(){ if(!M.dist().show) return ''; const rows=H?H.rows({cust:CUST}):[]; if(!rows.length) return '';
    const c=cmp12(rows), top=bands()[1]||[60,'Good'], sp={}; const P=H.periodRange('12m').cur;
    rows.filter(r=>r.m>=P[0]&&r.m<=P[1]).forEach(r=>{ sp[r.pid]=(sp[r.pid]||0)+r.value; });
    let range=[]; try{ range=(MSCAT.distRange?MSCAT.distRange():MSCAT.all()).map(p=>({p,s:M.score(p)})); }catch(e){}
    const bought=Object.keys(sp).map(id=>{ const p=MSCAT.get(id); return p?{p,s:M.score(p),v:sp[id]}:null; }).filter(Boolean).filter(x=>x.s.shown<top[0]).sort((a,b)=>b.v-a.v);
    let swap=null; for(const x of bought){ const alt=range.filter(y=>y.p.dept===x.p.dept&&y.p.id!==x.p.id&&y.s.shown>=Math.max(top[0],x.s.shown+15)).sort((a,b)=>b.s.total-a.s.total)[0]; if(alt){ swap={x,alt}; break; } }
    const act=swap?{t:`Greener swap: ${esc(swap.x.p.name)} → ${esc(swap.alt.p.name)}`,s:`${swap.x.s.shown} → ${swap.alt.s.shown} out of 100, in the same category.`,h:'Merchsmith Store.html#product='+encodeURIComponent(swap.alt.p.id)}
      :{t:'Everything you buy scores '+top[0]+'+ or has no better match',s:'See the full list of what you buy.',h:SP+'#tab=products'};
    return card('What you buy',`
      ${stat(Math.round(c.cur.score),'Average score of what you buy','last 12 months '+ch(c.cur.score,c.prev.score,' pts'),SP+'#tab=overview',{col:colOf(c.cur.score)})}
      ${stat(Math.round(c.cur.goodShare*100)+'%',`Spend on ${esc(top[1])} or better`,'last 12 months '+ch(c.cur.goodShare*100,c.prev.goodShare*100,' pts'),SP+'#tab=progress')}
      ${stat(Object.keys(sp).length,'Products bought','scored by Evermerch',SP+'#tab=products')}`,act,goalsLine('customer',SP+'#tab=overview'),SP,'Create your sustainability report',SP+'#tab=progress'); }

  function supplier(){ const sup=supName(), R=MSCAT.all().filter(p=>p.supplier===sup), S=R.map(p=>({p,s:M.score(p)})), mine=avg(S.map(x=>x.s.total)), plat=avg(MSCAT.all().map(p=>M.score(p).total));
    const comp=S.filter(x=>x.s.completeness==='Complete').length, req=SD&&SD.requests?SD.requests().filter(r=>r.supplier===sup):[], pend=req.filter(r=>r.status==='pending').length, rej=req.filter(r=>r.status==='rejected').length;
    const fix=S.filter(x=>x.s.pillars.some(y=>y.na)).sort((a,b)=>a.s.known-b.s.known);
    const act=rej?{t:`${rej} change${rej===1?' was':'s were'} not approved`,s:'See the reason and resubmit with evidence.',h:SP+'#tab=products'}
      :fix.length?{t:`${fix.length} products are missing data`,s:`Start with ${esc(fix[0].p.name)} — missing ${fix[0].s.pillars.filter(y=>y.na).map(y=>y.t.replace(' (EPI)','').toLowerCase()).join(', ')}.`,h:SP+'#tab=products'}
      :{t:'All your products have complete data',s:'Keep evidence up to date to hold your scores.',h:SP+'#tab=products'};
    const c=H?cmp12(H.rows({supplier:sup})):null;
    return card('Your products',`
      ${stat(Math.round(mine),'Your average score','platform average '+Math.round(plat),SP+'#tab=overview',{col:colOf(mine)})}
      ${stat(Math.round(comp/(R.length||1)*100)+'%','Complete evidence',(R.length-comp)+' products need data',SP+'#tab=products')}
      ${stat(pend,'Changes in review','with Merchsmith',SP+'#tab=products')}
      ${c?stat(Math.round(c.cur.goodShare*100)+'%','Sales rated '+esc((bands()[1]||[0,'Good'])[1])+' or better','last 12 months '+ch(c.cur.goodShare*100,c.prev.goodShare*100,' pts'),SP+'#tab=progress'):''}`,act,goalsLine('supplier',SP+'#tab=overview'),SP); }

  function admin(){ const SA=SP+'?scope=platform', A=MSCAT.all().map(p=>({p,s:M.score(p)})), a=avg(A.map(x=>x.s.total)), pend=SD&&SD.pending?SD.pending().length:0;
    const comp=A.filter(x=>x.s.completeness==='Complete').length, c=H?cmp12(H.rows()):null;
    let nologo=0; try{ const n=new Set(); A.forEach(x=>(x.s.certs||[]).forEach(cc=>{ const k=M.matchCert(cc.name); if(!k||!(M.certLogo(k.id)||{}).img) n.add(cc.name); })); nologo=n.size; }catch(e){}
    const act=pend?{t:`${pend} supplier change${pend===1?' is':'s are'} waiting for review`,s:'Scores don’t update until you approve or reject them.',h:SA+'#tab=review'}
      :nologo?{t:`${nologo} certification${nologo===1?'':'s'} without a logo`,s:'They show as text on the panel until a logo is uploaded.',h:SA+'#tab=certs'}
      :{t:'Nothing waiting',s:'Review queue is clear and every certification has a logo.',h:SA+'#tab=overview'};
    return card('Across the platform',`
      ${stat(Math.round(a),'Platform average score',A.length+' products',SA+'#tab=overview',{col:colOf(a)})}
      ${stat(pend,'Supplier changes to review',pend?'action needed':'all clear',SA+'#tab=review',pend?{col:'#9a6b1f'}:null)}
      ${stat(Math.round(comp/(A.length||1)*100)+'%','Complete evidence',(A.length-comp)+' products need data',SA+'#tab=quality')}
      ${c?stat(Math.round(c.cur.goodShare*100)+'%','Sales rated '+esc((bands()[1]||[0,'Good'])[1])+' or better','last 12 months '+ch(c.cur.goodShare*100,c.prev.goodShare*100,' pts'),SA+'#tab=progress'):''}`,act,goalsLine('admin',SA+'#tab=overview'),SA); }

  function card(sub,stats,act,goals,href,ctaL,ctaH){
    return `<section class="sd-card" id="susDash"><div class="sd-h"><span class="sd-logo">${M.SYMBOL||''}</span><div><h3>Sustainability</h3><span>${esc(sub)}</span></div><a href="${ctaH||href}" class="sd-all">${esc(ctaL||'Open Sustainability')} ›</a></div>
      <div class="sd-stats">${stats}</div>
      <div class="sd-foot"><a class="sd-act" href="${act.h}"><i>!</i><div><b>${act.t}</b><span>${act.s}</span></div></a>${goals}</div></section>`; }

  const css=`.sd-card{background:#fff;border:1px solid var(--line-soft);border-radius:16px;padding:18px 20px;box-shadow:0 4px 14px rgba(40,44,80,.04);margin:0 0 16px;}
  .sd-h{display:flex;align-items:center;gap:12px;margin-bottom:14px;} .sd-h h3{font-family:var(--serif);font-weight:500;font-size:20px;margin:0;line-height:1.1;} .sd-h>div{flex:1;} .sd-h>div span{font-size:12.5px;color:var(--muted);}
  .sd-logo{width:36px;height:36px;border-radius:50%;background:var(--tint-green,#e7f5ec);color:var(--green-deep,#1d7c4d);display:grid;place-items:center;flex:none;} .sd-logo svg{width:20px;height:20px;}
  .sd-all{font-size:12.5px;font-weight:700;color:var(--periwinkle-deep);text-decoration:none;white-space:nowrap;}
  .sd-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;}
  .sd-st{display:flex;flex-direction:column;gap:2px;background:var(--paper);border-radius:12px;padding:12px 14px;text-decoration:none;color:inherit;transition:background .12s;} .sd-st:hover{background:var(--tint-peri,#eceefb);}
  .sd-st b{font-family:var(--serif);font-weight:500;font-size:28px;line-height:1.1;color:var(--ink);} .sd-st span{font-size:12.5px;font-weight:700;color:var(--ink-2);} .sd-st small{font-size:11.5px;color:var(--muted);}
  .sd-st em{font-style:normal;font-weight:800;margin-left:4px;} .sd-st em.up{color:var(--green-deep,#1d7c4d);} .sd-st em.down{color:#b3261e;}
  .sd-foot{display:grid;grid-template-columns:1.4fr 1fr;gap:10px;margin-top:10px;} @media(max-width:800px){.sd-foot{grid-template-columns:1fr;}}
  .sd-act,.sd-goal{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line-soft);border-radius:12px;padding:11px 14px;text-decoration:none;color:inherit;} .sd-act:hover,.sd-goal:hover{border-color:var(--periwinkle);}
  .sd-act i{flex:none;width:20px;height:20px;border-radius:50%;background:#fbeccd;color:#9a6b1f;font-style:normal;font-weight:800;font-size:12px;display:grid;place-items:center;margin-top:1px;}
  .sd-act b,.sd-goal b{display:block;font-size:13.5px;} .sd-act span,.sd-goal span{display:block;font-size:12.5px;color:var(--text-soft);margin-top:2px;}
  .sd-goal{flex-direction:column;gap:0;}`;
  const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);

  const html=()=>{ const r=roleNow(); try{ return r==='admin'?admin():r==='supplier'?supplier():r==='customer'||r==='user'?customer():distributor(); }catch(e){ return ''; } };
  // Home: after the KPI row (home-page.js re-renders on identity change, so watch it)
  function mountHome(){ const main=document.getElementById('main'); if(!main||document.getElementById('panel-overview')) return;
    const put=()=>{ if(main.querySelector('#susDash')) return; const k=main.querySelector('.kpis'); if(!k) return; const h=html(); if(h) k.insertAdjacentHTML('afterend',h); };
    put(); new MutationObserver(put).observe(main,{childList:true}); }
  // Platform Admin console: under the first row of the Dashboard
  function mountAdmin(){ const pnl=document.getElementById('panel-overview'); if(!pnl||pnl.querySelector('#susDash')) return; const g=pnl.querySelector('.ovgrid2')||pnl.querySelector('.ovgrid'); const h=admin(); if(g&&h) g.insertAdjacentHTML('afterend',h); }
  const go=()=>{ mountHome(); mountAdmin(); };
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',()=>setTimeout(go,30)):setTimeout(go,30);
  window.addEventListener('ms-sus-change',()=>{ const el=document.getElementById('susDash'); if(el){ const h=document.getElementById('panel-overview')?admin():html(); if(h) el.outerHTML=h; } });
})();
