/* ============================================================
   range-req.js — range changes need an Admin's approval (Nov 2026, Merchsmith User Roles.html).
   Only an Admin (MSPEOPLE.can('manageRange')) changes the store's product range directly.
   Studio (can('requestRange')) can still add and remove products in Settings › Store range, but
   each change becomes a request; an Admin approves or declines it from the panel at the top of
   Store range. Others see the range but can't change it.
   Wraps MSCAT.distToggle and MSCAT.setDistMode, so every place that changes the range goes through it.
   Store: localStorage 'ms-range-req-v1' {items:[{id,pid,name,action:'add'|'remove',by,at,status,decidedBy,decidedAt}]}
   window.MSRANGEREQ: all() · pending() · decide(id,ok)
   ============================================================ */
window.MSRANGEREQ=window.MSRANGEREQ||(function(){
  if(!window.MSCAT) return null;
  const KEY='ms-range-req-v1';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const db=()=>{ let o=null; try{ o=JSON.parse(localStorage.getItem(KEY)||'null'); }catch(e){} o=o||{}; o.items=o.items||[]; return o; };
  const put=o=>{ try{ localStorage.setItem(KEY,JSON.stringify(o)); }catch(e){} };
  const me=()=>((window.MSID&&MSID.get&&MSID.get())||{}).who||'Someone';
  const can=k=>!window.MSPEOPLE||!MSPEOPLE.can||MSPEOPLE.can(k);
  const isDist=()=>!window.MSID||!MSID.current||MSID.current()==='distributor';
  const fd=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short'});
  const all=()=>db().items.slice().sort((a,b)=>new Date(b.at)-new Date(a.at));
  const pending=()=>all().filter(x=>x.status==='pending');
  // say it in the page's own toast, after the range page has shown its own message
  const say=t=>setTimeout(()=>{ const el=document.getElementById('toast'); if(el){ const sp=el.querySelector('span'); (sp||el).textContent=t; el.classList.add('on','show'); clearTimeout(el._rq); el._rq=setTimeout(()=>el.classList.remove('on','show'),2800); } },30);

  const realToggle=MSCAT.distToggle, realMode=MSCAT.setDistMode;
  let batch=0, batchT;
  MSCAT.distToggle=function(id){ if(!isDist()||can('manageRange')) return realToggle.apply(this,arguments);
    if(!can('requestRange')){ say('Only an Admin can change the product range'); return; }
    const p=MSCAT.get(id); if(!p) return; const action=MSCAT.distInRange(id)?'remove':'add', o=db();
    if(o.items.some(x=>x.status==='pending'&&x.pid===id)){ o.items=o.items.filter(x=>!(x.status==='pending'&&x.pid===id)); put(o); say('Request withdrawn'); draw(); return; }
    o.items.push({id:'rr'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),pid:id,name:p.name||id,action,by:me(),at:new Date().toISOString(),status:'pending'}); put(o);
    batch++; clearTimeout(batchT); batchT=setTimeout(()=>{ const n=batch; batch=0;
      if(window.MSNOTIF&&MSNOTIF.push) try{ MSNOTIF.push('distributor',{ev:'range_request',title:me()+' asked for '+n+' range change'+(n===1?'':'s'),body:'Approve or decline in Settings › Store range',href:'Merchsmith Distributor Settings.html'}); }catch(e){}
      say(n===1?'Sent to an Admin to approve':n+' changes sent to an Admin to approve'); draw(); },40); };
  MSCAT.setDistMode=function(){ if(!isDist()||can('manageRange')) return realMode.apply(this,arguments); say('Only an Admin can change how the store is stocked'); };

  function decide(id,ok){ const o=db(), r=o.items.find(x=>x.id===id); if(!r||r.status!=='pending') return;
    if(ok){ if(MSCAT.distConfig().mode==='curated'&&r.action==='add') realMode.call(MSCAT,'edited');
      const inNow=MSCAT.distInRange(r.pid); if((r.action==='add'&&!inNow)||(r.action==='remove'&&inNow)) realToggle.call(MSCAT,r.pid); }
    r.status=ok?'approved':'declined'; r.decidedBy=me(); r.decidedAt=new Date().toISOString(); put(o); }

  // the panel at the top of Settings › Store range
  function html(){ const P=pending(), mine=P.filter(x=>x.by===me()), admin=can('manageRange');
    if(admin){ if(!P.length) return '';
      return `<div class="rq-box"><div class="rq-h"><b>Range changes waiting for you</b><span>${P.length} from Studio. Approving adds or removes the product straight away.</span>${P.length>1?'<button type="button" class="rq-b go" data-rqall>Approve all</button>':''}</div>
        <ul>${P.map(r=>`<li><span class="rq-t ${r.action}">${r.action==='add'?'Add':'Remove'}</span><b>${esc(r.name)}</b><em>${esc(r.by)} · ${esc(fd(r.at))}</em><button type="button" class="rq-b go" data-rqok="${esc(r.id)}">Approve</button><button type="button" class="rq-b" data-rqno="${esc(r.id)}">Decline</button></li>`).join('')}</ul></div>`; }
    if(!can('requestRange')) return `<div class="rq-box info"><div class="rq-h"><b>View only</b><span>Only an Admin changes the product range.</span></div></div>`;
    const done=all().filter(x=>x.by===me()&&x.status!=='pending').slice(0,3);
    return `<div class="rq-box info"><div class="rq-h"><b>Your changes go to an Admin</b><span>Add or remove products as normal; each one is sent for approval. Click it again to withdraw the request.</span></div>
      ${mine.length?`<ul>${mine.map(r=>`<li><span class="rq-t ${r.action}">${r.action==='add'?'Add':'Remove'}</span><b>${esc(r.name)}</b><em>Waiting since ${esc(fd(r.at))}</em></li>`).join('')}</ul>`:''}
      ${done.length?`<ul class="rq-done">${done.map(r=>`<li><span class="rq-t ${r.status}">${r.status==='approved'?'Approved':'Declined'}</span><b>${esc(r.name)}</b><em>${esc(r.decidedBy)} · ${esc(fd(r.decidedAt))}</em></li>`).join('')}</ul>`:''}</div>`; }
  function draw(){ const p=document.getElementById('panel-storerange'); if(!p||!isDist()) return; let el=p.querySelector('.rq-host');
    const h=html(); if(!h){ if(el) el.remove(); return; }
    if(!el){ el=document.createElement('div'); el.className='rq-host'; p.prepend(el); } if(el._h!==h){ el.innerHTML=h; el._h=h; } }
  document.addEventListener('click',e=>{ const b=e.target.closest('[data-rqok],[data-rqno],[data-rqall]'); if(!b) return;
    if(b.dataset.rqok) decide(b.dataset.rqok,true); else if(b.dataset.rqno) decide(b.dataset.rqno,false); else pending().forEach(r=>decide(r.id,true));
    say(b.dataset.rqno?'Declined':'Range updated'); if(!b.dataset.rqno&&window.MSDistRange&&MSDistRange.render) MSDistRange.render(); draw(); });
  // the range panel re-renders itself often: put the box back whenever it does
  function watch(){ const p=document.getElementById('panel-storerange'); if(!p) return; draw(); new MutationObserver(()=>{ if(!p.querySelector('.rq-host')) draw(); }).observe(p,{childList:true}); }
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',watch):watch();
  const st=document.createElement('style'); st.textContent=`
  .rq-box{background:#fff;border:1.5px solid #f1d39a;border-radius:16px;padding:14px 18px;margin:0 0 16px;} .rq-box.info{border-color:var(--line-soft);background:var(--paper,#f7f6f2);}
  .rq-h{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;} .rq-h b{font-size:15px;} .rq-h span{flex:1;font-size:13px;color:var(--ink-2);min-width:220px;}
  .rq-box ul{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-direction:column;} .rq-box li{display:flex;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--paper-2,#efeee9);font-size:13.5px;flex-wrap:wrap;}
  .rq-box li b{flex:1;min-width:160px;} .rq-box li em{font-style:normal;font-size:12px;color:var(--muted);}
  .rq-t{font-size:11px;font-weight:800;border-radius:999px;padding:3px 9px;background:var(--paper-2,#efeee9);color:var(--ink-3);} .rq-t.add,.rq-t.approved{background:var(--tint-green,#e6f4ea);color:var(--green-deep,#1e6b3a);} .rq-t.remove,.rq-t.declined{background:#fdecec;color:#b42318;}
  .rq-b{font:inherit;font-size:12.5px;font-weight:800;border-radius:9px;padding:6px 12px;cursor:pointer;border:1.5px solid var(--line-soft);background:#fff;color:var(--ink);} .rq-b.go{background:var(--periwinkle-deep);color:#fff;border-color:transparent;}
  .rq-done{opacity:.8;}`; document.head.appendChild(st);
  return {all,pending,decide};
})();
