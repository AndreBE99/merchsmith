/* ============================================================
   sup-work.js · the supplier's work (Dec 2026, supplier audit S1 + S3)
   window.MSSUPENQ — enquiries distributors send to suppliers: stock checks, delivery-date confirmations, quote requests.
     Store 'ms-sup-enquiries' [{id,type:'stock'|'delivery'|'quote',supplier,from (distributor),by,at,due,product,qty,variant,
       project,pid,needBy (supplier date asked for),notes,status:'open'|'answered',reply:{…,at,by},applied}]
     add(e) · list({supplier,status}) · get(id) · answer(id,reply) · forProject(pid) · markApplied(id) · open(supplier) · reply(id,onDone)
     markViewed · ask(id,q) · resume(id) · decline(id,reason,msg) · withdraw(id,why) · comment(id,t) · expired(e) · replies(sup) · setReplies(sup,L)
     status also 'asked' (waiting for the distributor) and 'declined'; reply may carry message, partial {now,restISO,restDisplay}, backISO/backDisplay, altISO/altDisplay
     The distributor's project page adds one when it asks a supplier (stock check / delivery date) and applies the reply
     when the supplier answers. reply() opens the same forms the distributor used to simulate (delivery-confirm.js).
   window.MSSUPWORK — what a supplier has to do across its orders, from 'ms-orders' + 'ms-order-ops' (order-detail.js states):
     summary(supplier) → {act:{ack,proof,start,ship,sample,reply},needs,samples,open,inProd:[…],deadlines:[…],onTime,openValue,enquiries}
   Supplier name: MSID.SUPPLIER.name (BagWorks UK in the demo).
   ============================================================ */
(function(){
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const me=()=>{ try{ return (window.MSID&&MSID.SUPPLIER&&MSID.SUPPLIER.name)||'BagWorks UK'; }catch(e){ return 'BagWorks UK'; } };
  const nowISO=()=>new Date().toISOString();
  const fD=t=>t?new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'';
  const KEY='ms-sup-enquiries';

  /* ---------- enquiries ---------- */
  const all=()=>J(KEY,null);
  // a second distributor (Dec 2026): suppliers work with several, so the demo has one enquiry from Northgate Merch (not on Mojo's projects: pid 'ng')
  const EQ5=(h,d)=>({id:'eq5',type:'quote',supplier:'BagWorks UK',from:'Northgate Merch',by:'Hannah Lowe',at:h(5),due:d(1.5),product:'Organic Shopper',variant:'Natural',qty:600,project:'Spring Fair',pid:'ng',notes:'One-colour print both sides. Delivery to Leeds.',status:'open'});
  function seed(){ const h=n=>new Date(Date.now()-n*36e5).toISOString(), d=n=>new Date(Date.now()+n*864e5).toISOString();
    if(all()){ try{ if(!localStorage.getItem('ms-sup-enq-v2')){ const L=all(); if(!L.some(e=>e.id==='eq5')){ L.push(EQ5(h,d)); P(KEY,L); } localStorage.setItem('ms-sup-enq-v2','1'); } }catch(e){} return; }
    try{ localStorage.setItem('ms-sup-enq-v2','1'); }catch(e){}
    P(KEY,[
      {id:'eq1',type:'stock',supplier:'BagWorks UK',from:'Mojo Promotions',by:'Jess Doyle',at:h(2),due:d(0.2),product:'Organic Shopper',variant:'Natural',qty:1500,project:'Winter Kit',pid:'',notes:'Can you hold 1,500 until Friday?',status:'open'},
      {id:'eq2',type:'delivery',supplier:'BagWorks UK',from:'Mojo Promotions',by:'Cara Lyon',at:h(20),due:d(1),product:'Organic Backpack',variant:'Navy',qty:120,project:'Prize Day',needBy:d(28),notes:'Express if possible; branding Front · Embroidery · 1 colour.',status:'open'},
      {id:'eq3',type:'quote',supplier:'BagWorks UK',from:'Mojo Promotions',by:'Jess Doyle',at:h(30),due:d(2),product:'Organic Hoodie',variant:'Black, Navy',qty:250,project:'Team Kit',notes:'Chest embroidery 2 colours + back print 1 colour. Best price and lead time please.',status:'open'},
      {id:'eq4',type:'stock',supplier:'BagWorks UK',from:'Mojo Promotions',by:'Raf Price',at:h(96),due:h(72),product:'Organic Backpack',variant:'Navy',qty:120,project:'Prize Day',notes:'',status:'answered',reply:{available:true,reservedUntilISO:d(4),reservedUntilDisplay:'Fri 18 Dec',by:'Tom Reed',at:h(90)}},
      EQ5(h,d)]); }
  const list=(o)=>{ o=o||{}; seed(); return (all()||[]).filter(e=>(!o.supplier||e.supplier===o.supplier)&&(!o.status||e.status===o.status)).sort((a,b)=>new Date(b.at)-new Date(a.at)); };
  const get=id=>(all()||[]).find(e=>e.id===id)||null;
  function add(e){ seed(); const L=all()||[]; const x=Object.assign({id:'eq'+Date.now().toString(36),at:nowISO(),status:'open'},e);
    // one open enquiry per product and type: asking again replaces the open one
    const i=L.findIndex(z=>z.status==='open'&&z.type===x.type&&z.product===x.product&&z.pid===x.pid&&z.supplier===x.supplier); if(i>=0) L.splice(i,1);
    // who it goes to: the supplier's Enquiries contact (Supplier Portal › Settings › Order contacts) · the email wording is Settings › Emails › Stock check / Delivery date request
    try{ const to=((J('ms-sup-settings',{})[x.supplier]||{}).contacts||{}).enq; if(to&&!x.to) x.to=to; if(window.MSEMAIL&&MSEMAIL.tpl&&(x.type==='stock'||x.type==='delivery')){ const t=MSEMAIL.tpl(x.type==='stock'?'sstock':'sdelivery',{'recipient.first':'there','recipient.org':x.supplier,'product.name':x.product,'product.colour':x.variant||'any colour','enquiry.qty':x.qty?Number(x.qty).toLocaleString('en-GB'):'the quantity','enquiry.note':x.notes?' '+x.notes:'','order.delivery':x.needBy?new Date(x.needBy).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}):'the date needed','sender.first':String(x.by||'').split(' ')[0],'sender.org':x.from||'Mojo Promotions'}); if(t&&t.enabled) x.email={subject:t.subject,body:t.body}; } }catch(err){}
    L.unshift(x); P(KEY,L);
    try{ if(window.MSNOTIF) MSNOTIF.push('supplier',{ev:'order',title:({stock:'Stock check',delivery:'Delivery date to confirm',quote:'Quote request'}[x.type]||'Enquiry')+' · '+x.product,body:x.from+(x.qty?' · '+Number(x.qty).toLocaleString('en-GB'):'')+(x.variant?' · '+x.variant:''),href:'Merchsmith Supplier Portal.html#tab=enquiries'}); }catch(err){}
    return x; }
  function answer(id,reply){ const L=all()||[]; const e=L.find(z=>z.id===id); if(!e) return null;
    const was=e.status==='answered'&&e.reply; if(was) (e.prev=e.prev||[]).push(e.reply);
    e.status='answered'; e.reply=Object.assign({at:nowISO(),by:who()},reply); e.applied=false; e.viewedAt=e.viewedAt||e.reply.at; logIt(e,was?'edited':'answered',replyText(e)+(e.reply.message?' · “'+e.reply.message+'”':'')); P(KEY,L);
    try{ if(window.MSNOTIF) MSNOTIF.push('distributor',{ev:'order',title:e.supplier+(e.prev&&e.prev.length?' changed its answer · ':' replied · ')+e.product,body:({stock:'Stock check',delivery:'Delivery date',quote:'Quote request'}[e.type]||'Enquiry')+(e.project?' · '+e.project:'')+(e.reply.message?' · “'+e.reply.message+'”':''),href:e.pid!=null?'Merchsmith Project - Autumn Giveaways.html'+(e.pid&&e.pid!=='autumn'?'#pid='+encodeURIComponent(e.pid):''):'Merchsmith Projects.html'}); }catch(err){}
    try{ window.dispatchEvent(new Event('ms-sup-enq')); }catch(err){}
    return e; }
  const forProject=pid=>(all()||[]).filter(e=>(e.pid||'autumn')===(pid||'autumn'));
  function markApplied(id){ const L=all()||[]; const e=L.find(z=>z.id===id); if(e){ e.applied=true; P(KEY,L); } }
  const openCount=s=>list({supplier:s||me(),status:'open'}).length;
  // stock reservations (supplier audit I6): every stock reply that reserved stock. Expired ones are released automatically
  // (reply.released={at,auto:true}); release(id) lets the supplier let it go early. Either way applied=false, so the
  // distributor's project picks the change up (applySupReplies) and drops the reservation.
  function sweep(){ const L=all(); if(!L) return; let ch=false; const now=Date.now();
    L.forEach(e=>{ const r=e.reply; if(e.type==='stock'&&r&&r.available&&r.reservedUntilISO&&!r.released&&new Date(r.reservedUntilISO)<now){ r.released={at:r.reservedUntilISO,auto:true}; e.applied=false; ch=true; } });
    if(ch) P(KEY,L); }
  function reservations(sup){ sweep(); return (all()||[]).filter(e=>e.type==='stock'&&e.reply&&e.reply.available&&(e.reply.reservedUntilISO||e.reply.reservedUntilDisplay)&&(!sup||e.supplier===sup))
    .map(e=>({e,until:e.reply.reservedUntilISO||null,st:e.reply.released?(e.reply.released.auto?'expired':'released'):'active'})); }
  function release(id){ const L=all()||[]; const e=L.find(z=>z.id===id); if(!e||!e.reply) return null; e.reply.released={at:nowISO(),by:(window.MSID&&MSID.get&&MSID.get().who)||'Supplier'}; e.applied=false; P(KEY,L);
    try{ if(window.MSNOTIF) MSNOTIF.push('distributor',{ev:'order',title:e.supplier+' released a stock reservation',body:e.product+(e.variant?' ('+e.variant+')':'')+(e.qty?' · '+Number(e.qty).toLocaleString('en-GB'):'')+(e.project?' · '+e.project:''),href:'Merchsmith Project - Autumn Giveaways.html'}); }catch(err){}
    try{ window.dispatchEvent(new Event('ms-sup-enq')); }catch(err){} return e; }

  /* Enquiries page (Dec 2026, sup-enquiries.js): history, viewed, questions back, declines, withdrawn answers, comments.
     e.log [{at,by,ev,t}] · e.viewedAt · e.question {t,at,by} (status 'asked' = waiting for the distributor) · e.reply.declined {reason}
     (status 'declined') · e.withdrawn {at,by,why} (answer taken back: status 'open' again) · e.comments [{at,by,t}] (the supplier's own team notes) */
  const who=()=>(window.MSID&&MSID.get&&MSID.get().who)||'Supplier';
  function logIt(e,ev,t){ (e.log=e.log||[]).push({at:nowISO(),by:who(),ev,t:t||''}); }
  const DN=['stock check','delivery date','quote request'], TN={stock:'Stock check',delivery:'Delivery date',quote:'Quote request'};
  const projHref=e=>e.pid!=null&&e.pid!=='ng'?'Merchsmith Project - Autumn Giveaways.html'+(e.pid&&e.pid!=='autumn'?'#pid='+encodeURIComponent(e.pid):''):'Merchsmith Projects.html';
  const tell=(e,title,body)=>{ try{ if(window.MSNOTIF) MSNOTIF.push('distributor',{ev:'order',title,body:(TN[e.type]||'Enquiry')+(e.project?' · '+e.project:'')+(body?' · “'+body+'”':''),href:projHref(e)}); }catch(err){} try{ window.dispatchEvent(new Event('ms-sup-enq')); }catch(err){} };
  function edit(id,fn){ const L=all()||[]; const e=L.find(z=>z.id===id); if(!e) return null; fn(e); P(KEY,L); return e; }
  const markViewed=id=>edit(id,e=>{ if(!e.viewedAt){ e.viewedAt=nowISO(); logIt(e,'viewed'); } });
  const ask=(id,q)=>{ const e=edit(id,e=>{ e.status='asked'; e.question={t:q,at:nowISO(),by:who()}; e.viewedAt=e.viewedAt||nowISO(); e.applied=false; logIt(e,'asked',q); }); if(e) tell(e,e.supplier+' has a question · '+e.product,q); return e; };
  const resume=id=>edit(id,e=>{ e.status='open'; logIt(e,'reopened','Back to To answer'); });
  const decline=(id,reason,msg)=>{ const e=edit(id,e=>{ if(e.reply&&!e.reply.declined) (e.prev=e.prev||[]).push(e.reply); e.status='declined'; e.reply={declined:true,reason,message:msg||'',at:nowISO(),by:who()}; e.viewedAt=e.viewedAt||nowISO(); e.applied=false; logIt(e,'declined',reason+(msg?' · “'+msg+'”':'')); }); if(e) tell(e,e.supplier+' declined · '+e.product,reason); return e; };
  const withdraw=(id,why)=>{ const e=edit(id,e=>{ if(e.reply) (e.prev=e.prev||[]).push(e.reply); e.withdrawn={at:nowISO(),by:who(),why:why||'',was:e.reply||null}; e.reply=null; e.status='open'; e.applied=false; logIt(e,'withdrawn',why); }); if(e) tell(e,e.supplier+' withdrew its answer · '+e.product,why); return e; };
  const comment=(id,t)=>edit(id,e=>{ (e.comments=e.comments||[]).push({at:nowISO(),by:who(),t}); });
  // open enquiries a week past their answer-by date count as expired
  const expired=e=>e.status==='open'&&e.due&&Date.now()-new Date(e.due)>7*864e5;
  // saved quick replies (Supplier Portal › Settings › Saved replies) · 'ms-sup-replies' {supplier:[{id,type:'any'|'stock'|'delivery'|'quote',title,text}]}
  const RK='ms-sup-replies', R0=[{id:'r1',type:'stock',title:'Held for you',text:'Stock is held under your name until the date shown. Let us know if you need longer.'},
    {id:'r2',type:'delivery',title:'Proof first',text:'This date works as long as the proof is approved by the date shown.'},
    {id:'r3',type:'quote',title:'Price includes',text:'Price includes branding as described and delivery to one UK address.'},
    {id:'r4',type:'any',title:'Thanks',text:'Thanks for checking with us. Any questions, just ask.'}];
  const replies=sup=>{ const A=J(RK,{}); return A[sup||me()]||R0.slice(); };
  const setReplies=(sup,L)=>{ const A=J(RK,{}); A[sup||me()]=L; P(RK,A); };

  // the supplier answers: stock and delivery use the forms in delivery-confirm.js; quotes use a short form here
  function reply(id,onDone){ const e=get(id); if(!e) return; const C=window.MSConfirm, ML=window.MSLead, NOW=new Date();
    const done=r=>{ answer(id,r); if(onDone) onDone(get(id)); };
    if(e.type==='stock'&&C&&C.openStockReply) return C.openStockReply({productName:e.product,supplierName:e.supplier,variant:e.variant||'',now:NOW,suggestUntilISO:ML?ML.isoDate(ML.addWorkingDays(NOW,10))+'T17:00':'',onReply:r=>done(r)});
    if(e.type==='delivery'&&C&&C.openReply){ const need=e.needBy?new Date(e.needBy):null;
      return C.openReply({productName:e.product,supplierName:e.supplier,supplierDeliveryDisplay:need?need.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}):'the requested date',now:NOW,
        suggestOrderISO:ML&&need?ML.isoDate(ML.subWorkingDays(need,8))+'T12:00':'',suggestProofISO:ML&&need?ML.isoDate(ML.subWorkingDays(need,9))+'T12:00':'',suggestReserveISO:ML?ML.isoDate(ML.addWorkingDays(NOW,10))+'T17:00':'',onReply:r=>done(r)}); }
    quoteForm(e,done); }
  function quoteForm(e,done){ const w=document.createElement('div'); w.className='sq-scrim';
    w.innerHTML=`<style>.sq-scrim{position:fixed;inset:0;background:rgba(16,24,40,.45);z-index:2100;display:grid;place-items:center;padding:16px;font-family:var(--sans,inherit)}
      .sq-m{background:#fff;border-radius:16px;width:min(520px,100%);padding:22px 24px;box-shadow:0 30px 80px rgba(16,24,40,.25)} .sq-m h3{margin:0 0 4px;font-size:18px} .sq-m p{margin:0 0 14px;color:#667085;font-size:13px}
      .sq-g{display:grid;grid-template-columns:1fr 1fr;gap:10px} .sq-f{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:700;color:#475467;margin-bottom:10px} .sq-f input,.sq-f textarea{font:inherit;font-size:14px;font-weight:500;border:1.5px solid #e4e7ec;border-radius:10px;padding:9px 11px}
      .sq-ft{display:flex;justify-content:flex-end;gap:8px;margin-top:6px} .sq-b{font:inherit;font-weight:800;font-size:13.5px;border-radius:10px;padding:10px 16px;cursor:pointer;border:0;background:var(--periwinkle-deep,#5860a6);color:#fff} .sq-b.g{background:#fff;color:#344054;border:1.5px solid #e4e7ec} .sq-e{color:#b42318;font-size:12.5px;font-weight:700;margin:0}</style>
      <div class="sq-m" role="dialog" aria-modal="true" aria-label="Reply to quote request"><h3>Quote · ${esc(e.product)}</h3><p>${esc(e.from)} · ${Number(e.qty||0).toLocaleString('en-GB')} × ${esc(e.variant||'')}${e.notes?' · “'+esc(e.notes)+'”':''}</p>
      <div class="sq-g"><label class="sq-f">Unit price (£, inc. branding)<input data-u type="number" min="0" step="0.01"></label><label class="sq-f">Setup (£, one-off)<input data-s type="number" min="0" step="0.01" value="0"></label>
      <label class="sq-f">Lead time (working days)<input data-l type="number" min="1" step="1" value="10"></label><label class="sq-f">Valid for (days)<input data-v type="number" min="1" step="1" value="30"></label></div>
      <label class="sq-f">Notes<textarea data-n rows="2" placeholder="Anything they should know"></textarea></label><p class="sq-e" data-e></p>
      <div class="sq-ft"><button class="sq-b g" data-x>Cancel</button><button class="sq-b" data-ok>Send quote</button></div></div>`;
    document.body.appendChild(w); const q=s=>w.querySelector(s), close=()=>w.remove();
    q('[data-x]').onclick=close; w.addEventListener('mousedown',ev=>{ if(ev.target===w) close(); }); setTimeout(()=>q('[data-u]').focus(),30);
    q('[data-ok]').onclick=()=>{ const u=+q('[data-u]').value; if(!(u>0)) return q('[data-e]').textContent='Add a unit price.'; close();
      done({unit:u,setup:+q('[data-s]').value||0,leadDays:+q('[data-l]').value||0,validDays:+q('[data-v]').value||30,notes:q('[data-n]').value.trim()}); }; }

  const replyText=e=>{ const r=e.reply||{}; if(r.declined) return 'Declined · '+(r.reason||''); if(e.type==='stock'&&r.partial) return 'Part stock · '+Number(r.partial.now||0).toLocaleString('en-GB')+' now'+(r.partial.restDisplay?', rest by '+r.partial.restDisplay:'')+(r.reservedUntilDisplay&&!r.released?' · reserved until '+r.reservedUntilDisplay:'');
    if(e.type==='stock'&&!r.available&&r.backDisplay) return 'Not in stock · back '+r.backDisplay;
    if(e.type==='delivery'&&!r.achievable&&r.altDisplay) return 'Can’t meet the date · earliest '+r.altDisplay;
    if(e.type==='stock') return r.available?('In stock'+(r.released?' · reservation '+(r.released.auto?'expired':'released'):r.reservedUntilDisplay?' · reserved until '+r.reservedUntilDisplay:'')):'Not in stock';
    if(e.type==='delivery') return r.achievable?('Date confirmed'+(r.orderRequiredDisplay?' · order by '+r.orderRequiredDisplay:'')):'Can’t meet the date';
    return r.unit?('£'+Number(r.unit).toFixed(2)+' each'+(r.setup?' + £'+Number(r.setup).toFixed(2)+' setup':'')+' · '+(r.leadDays||'?')+' working days'):'Replied'; };

  window.MSSUPENQ={add,list,get,answer,forProject,markApplied,openCount,reply,replyText,seed,me,reservations,release,sweep,markViewed,ask,resume,decline,withdraw,comment,expired,replies,setReplies,TN};

  /* ---------- the supplier's order work ---------- */
  function summary(sup){ sup=sup||me(); const O=J('ms-orders',[])||[], X=J('ms-order-ops',{})||{};
    const act={ack:0,proof:0,start:0,ship:0,sample:0,reply:0}, inProd=[], deadlines=[], lines=[]; let open=0, openValue=0, dueDone=0, onTime=0, samples=0;
    O.forEach(o=>{ const x=X[o.id]; if(!x||!x.lines) return; let mine=0;
      (o.lines||[]).forEach((l,i)=>{ const s=l.supOv||l.supplier; if(s!==sup) return; const L=x.lines[i]||{st:'received'}; if(!L||L.st==='received'||L.cancelled) return; mine++;
        const sample=l.kind==='sample', unb=sample&&/unbranded/i.test(l.branding||''), cost=(+l.cost||0)*(+l.qty||0), link='Merchsmith Orders.html#order='+o.id+'&item='+i;
        let need='';
        if(L.st==='sent') need=unb?'sample':'ack';
        else if(L.st==='ack'&&L.oa&&L.oa.checked&&!L.pf) need='proof';
        else if(L.st==='confirmed') need='start';
        else if(L.st==='prod'&&!L.tracking) need='ship';
        if(need) act[need]++;
        if(!['dispatch','delivered'].includes(L.st)){ open++; openValue+=cost; if(sample) samples++; }
        if(['prod','confirmed'].includes(L.st)) inProd.push({name:l.name,qty:+l.qty||0,st:L.st==='prod'?'In production':'Proof approved',pct:L.st==='prod'?60:35,href:link});
        if(L.st==='dispatch') inProd.push({name:l.name,qty:+l.qty||0,st:'Dispatched',pct:90,href:link});
        const label={ack:'Acknowledge order',proof:'Upload proof',start:'Start production',ship:'Dispatch',sample:'Confirm sample'}[need];
        if(label){ const disp=L.oa&&L.oa.dispatch?new Date(L.oa.dispatch):null, base=new Date(L.t&&L.t.sent||o.placedAt||Date.now()), due=need==='ship'&&disp?disp:new Date(+base+(need==='ack'||need==='sample'?1:need==='proof'?3:2)*864e5);
          deadlines.push({t:label+' · '+l.name,due:due.toISOString(),href:link,ref:o.ref}); lines.push({order:o.ref,name:l.name,need,href:link}); }
        if(L.st==='delivered'||L.st==='dispatch'){ dueDone++; const disp=L.oa&&L.oa.dispatch?new Date(L.oa.dispatch):null, sh=L.tracking&&L.tracking.at?new Date(L.tracking.at):null; if(!disp||!sh||sh<=new Date(+disp+864e5)) onTime++; } });
      // problems reported and chasers waiting for the supplier's answer (supplier audit S9)
      [['supPrb','Answer problem report'],['supChase','Answer update request']].forEach(([f,t])=>(x[f]||[]).forEach(z=>{ if(z.sup!==sup||z.reply) return; const l=(o.lines||[])[z.line]||{}, link='Merchsmith Orders.html#order='+o.id+'&item='+z.line;
        act.reply++; deadlines.push({t:t+' · '+(l.name||''),due:new Date(+new Date(z.at)+864e5).toISOString(),href:link,ref:o.ref}); lines.push({order:o.ref,name:l.name||'',need:'reply',href:link}); }));
      });
    deadlines.sort((a,b)=>new Date(a.due)-new Date(b.due));
    const needs=Object.entries(act).filter(([k])=>k!=='reply').reduce((a,[,b])=>a+b,0), enq=list({supplier:sup,status:'open'});
    return {act,needs,open,samples,openValue:Math.round(openValue),inProd:inProd.slice(0,6),deadlines,lines,onTime:dueDone?Math.round(onTime/dueDone*100):null,enquiries:enq,overdue:deadlines.filter(d=>new Date(d.due)<new Date()).length}; }
  window.MSSUPWORK={summary,fD};
  // distributor filter (Dec 2026): one choice shared by the supplier's Orders, Enquiries, Invoices, Payments and Statements
  const DK='ms-sup-dist', DIST0='Mojo Promotions';
  const distOf=o=>(o&&o.distributor)||DIST0;
  function distList(sup){ sup=sup||me(); const S=new Set(); (J('ms-orders',[])||[]).forEach(o=>{ const x=(J('ms-order-ops',{})||{})[o.id]; if(x&&(o.lines||[]).some(l=>(l.supOv||l.supplier)===sup)) S.add(distOf(o)); });
    list({supplier:sup}).forEach(e=>S.add(e.from||DIST0)); return [...S].sort(); }
  const distGet=()=>{ try{ return localStorage.getItem(DK)||''; }catch(e){ return ''; } };
  const distSet=v=>{ try{ v?localStorage.setItem(DK,v):localStorage.removeItem(DK); }catch(e){} };
  const distSelect=(sup,cls)=>{ const L=distList(sup), v=distGet(); return `<select class="${cls||'fsel'}" data-supdist aria-label="Distributor"><option value="">All distributors</option>${L.map(n=>`<option${n===v?' selected':''}>${esc(n)}</option>`).join('')}</select>`; };
  const distWire=(root,redraw)=>root.querySelectorAll('[data-supdist]').forEach(s=>s.onchange=()=>{ distSet(s.value); redraw(); });
  window.MSSUPDIST={of:distOf,list:distList,get:distGet,set:distSet,select:distSelect,wire:distWire};
})();
