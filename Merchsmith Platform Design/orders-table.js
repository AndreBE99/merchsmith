/* orders-table.js — the Orders list (Sep 2026 rebuild), styled and behaving like the Distributor Projects table.
   MSORDTBL.render(root, orders, role, opts)  role: distributor | admin | customer | supplier
   Per order it summarises the order page's live data (ms-order-ops, ms-order-comments, flags, MSTWO):
   stage + per-product dots, deliver-by, value / profit, payment, suppliers, last activity.
   KPI cards and chips are filters; search + dropdowns; sortable columns; expandable product rows;
   bulk select (Export CSV · Flag · Chase suppliers · Send customer update · Chase payment); filters kept in sessionStorage 'ms-ordtbl'.
   Nov 2026: saved views (built-in + personal, shareable with the team; localStorage 'ms-ord-views' [{id,name,owner,role,shared,state,at}]),
   column picker (localStorage 'ms-ordcols' {role:[hidden column keys]}), Next action column (distributor; sum().nx from nextOf(),
   button runs the step in the order via #order=<id>&item=<i>&do=<action>, or opens a chase / reminder composer),
   critical delivery date filter (sum().crit: any open product with a Critical date in ms-pm-spec, or l.nofail).
   Suppliers only see orders with work for them, costed at their cost, with no customer names. */
window.MSORDTBL=window.MSORDTBL||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const gbp=n=>'£'+(+n||0).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
  const gbp0=n=>'£'+Math.round(+n||0).toLocaleString('en-GB');
  const r2=n=>Math.round((+n||0)*100)/100;
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const DAY=86400000, TODAY=(()=>{ const d=new Date(); d.setHours(0,0,0,0); return d; })();
  const FL=['received','sent','ack','proof','confirmed','prod','dispatch','delivered'];
  const IMGFIX={tshirt:'clothing',tee:'clothing',shirt:'clothing',hoodie:'clothing'};
  const isUS=l=>l&&l.kind==='sample'&&/unbranded/i.test(l.branding||'');
  function normL(l){ if(!l||!l.grid||typeof l.grid!=='object') return l; const G=l.grid, ks=Object.keys(G).filter(k=>Object.values(G[k]||{}).some(q=>+q>0)); if(!ks.length) return l;
    return Object.assign({},l,{colours:ks.map(k=>{ const sz=Object.fromEntries(Object.entries(G[k]).filter(([,q])=>+q>0).map(([a,q])=>[a,+q])); return {c:k,qty:Object.values(sz).reduce((a,b)=>a+b,0),sizes:sz}; })}); }
  const UNTR=c=>/untracked|hand delivered|collected|own delivery|own transport/i.test(String(c||''));
  const trkTxt=T=>{ if(!T) return ''; const c=String(T.courier||''); if(UNTR(c)){ const base=c.replace(/\s*\(untracked\)\s*/i,'').trim(); return /untracked/i.test(c)?base+' · untracked':base; } return c+(T.no?' · '+T.no:''); }; const FIDX=Object.fromEntries(FL.map((k,i)=>[k,i])); FIDX.revision=4; FIDX.ok=4; FIDX.tous=5; FIDX.atus=5;
  const fromStatus=s=>({placed:'received',approval:'received',ack:'ack',production:'prod',dispatched:'dispatch',delivered:'delivered',cancelled:'received'})[s]||'received';
  const costOf=l=>l.cost!=null?l.cost:Math.round((l.unit||0)/1.42*100)/100;
  const dimOn=()=>{ try{ return localStorage.getItem('ms-ox-dim')==='1'; }catch(e){ return false; } };
  let SPEC_=null, SPECt=0; const SPECX=()=>{ if(!SPEC_||Date.now()-SPECt>2000){ try{ SPEC_=JSON.parse(localStorage.getItem('ms-pm-spec')||'{}'); }catch(e){ SPEC_={}; } SPECt=Date.now(); } return SPEC_; };
  const pDate=(s,ref)=>{ if(!s) return null; if(s instanceof Date) return s; if(/asap/i.test(String(s))) return null; const t=String(s).replace(/Sept/g,'Sep').replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\w*\.?,?\s*/i,'').replace(/(\d+)(st|nd|rd|th)/g,'$1').trim(); if(!/\d/.test(t)) return null;
    let d; if(/\b\d{4}\b/.test(t)) d=new Date(t); else { const y=(ref||TODAY).getFullYear(); d=new Date(t+' '+y); if(!isNaN(d)&&ref&&d<ref) d=new Date(t+' '+(y+1)); } return isNaN(d)?null:d; };
  const fD=d=>d?d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
  const fDs=d=>d?d.toLocaleDateString('en-GB',{day:'numeric',month:'short'}):'—';
  const ago=d=>{ if(!d) return '—'; const n=Math.round((TODAY-new Date(new Date(d).setHours(0,0,0,0)))/DAY); return n<=0?'today':n===1?'yesterday':n<31?n+'d ago':fD(d); };
  const ic=(p,s)=>`<svg viewBox="0 0 24 24" width="${s||16}" height="${s||16}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
  const I={search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',chev:'<path d="m9 6 6 6-6 6"/>',flag:'<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',dl:'<path d="M12 4v10M8 10.5l4 3.8 4-3.8M5 19.5h14"/>',check:'<path d="M4 12.5 9.5 18 20 6.5"/>',arr:'<path d="M5 12h14M13 6l6 6-6 6"/>',box:'<path d="M3 8 12 3l9 5v8l-9 5-9-5z"/><path d="m3 8 9 5 9-5M12 13v8"/>'};
  Object.assign(I,{plus:'<path d="M12 5v14M5 12h14"/>',star:'<path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4 7.2 18.9l.9-5.4L4.2 9.7l5.4-.8z"/>',team:'<circle cx="9" cy="8" r="3.2"/><path d="M3 19c.6-3.2 3-5 6-5s5.4 1.8 6 5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14c2.6.2 4.4 1.9 5 5"/>',cols:'<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M9.5 4.5v15M14.5 4.5v15"/>',mail:'<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',pound:'<path d="M16 6.5A4 4 0 0 0 9 9v9M6.5 13h7M6 18h11"/>',chat:'<path d="M20 14a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z"/>'});
  const hue=s=>[...String(s)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7)%360;
  const ini=s=>String(s||'?').split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
  const logo=(n,sz)=>{ sz=sz||26; if(window.MSLOGOS&&MSLOGOS.has&&MSLOGOS.has(n)) return `<span class="ox-logo" style="width:${sz}px;height:${sz}px">${MSLOGOS.svg(n,sz)}</span>`; return `<span class="ox-logo ini" style="width:${sz}px;height:${sz}px;background:hsl(${hue(n)} 45% 42%)">${esc(ini(n))}</span>`; };
  const av=(n,sz)=>{ sz=sz||26; if(window.MSPEOPLE&&MSPEOPLE.avHTML){ try{ const h=MSPEOPLE.avHTML({n},sz); if(/<img/i.test(h)) return `<span class="ox-av" style="width:${sz}px;height:${sz}px">${h}</span>`; }catch(e){} } return `<span class="ox-av ini" style="width:${sz}px;height:${sz}px;background:hsl(${hue(n)} 40% 48%)">${esc(ini(n))}</span>`; };
  const supTile=n=>`<span class="ox-sup ox-lk" data-osupp="${esc(n)}" role="button" tabindex="0" title="${esc(n)}" style="background:hsl(${hue(n)} 42% 44%)">${esc(ini(n))}</span>`;
  const custName=o=>o.customerName||(o.billing&&(o.billing.org||o.billing.company))||'Citrix';
  const twoOf=l=>{ if(l.twoOv===false) return null; if(l.twoOv) return l.twoOv; try{ return window.MSTWO&&l.kind!=='sample'?MSTWO.get(l.name,(l.project||'').toLowerCase().includes('autumn')?'autumn':undefined):null; }catch(e){ return null; } };
  const supOfL=l=>{ const t=twoOf(l); if(t) return /unbranded/i.test(l.branding||'')&&l.kind==='sample'?t.blank:t.brand; return l.supOv||l.supplier||'Supplier'; };

  const SLBL={received:'Order received',sent:sup0()?'New order':'Checked & sent',ack:'Acknowledged',proof:'Proof received',confirmed:'Proof approved',prod:'In production',dispatch:'Dispatched',delivered:'Delivered',tous:'To us',atus:'At our warehouse'};
  function sup0(){ try{ return (window.MSID&&MSID.current&&MSID.current())==='supplier'; }catch(e){ return false; } }
  const fDT=v=>{ const d=new Date(v); if(isNaN(d)) return String(v); const t=d.getHours()||d.getMinutes()?' · '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):''; return d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})+t; };
  /* ---------- one summary per order ---------- */
  function sum(o,role,me){ const OPS=J('ms-order-ops',{}), x=OPS[o.id]||{}, C=J('ms-order-comments',{})[o.id]||{}, VR=o.vatRate!=null?+o.vatRate:0.2;
    const lines=(o.lines||[]).map((l0,i)=>{ const l=normL(l0); const L=(x.lines&&x.lines[i])||{st:fromStatus(o.status),t:{}}; const st0=L.cancelled?'cancelled':L.st||'received'; const vr=window.MSVIA?MSVIA.route(o,i,l,L):null, via=!!(vr&&vr.via), vsub=via&&role!=='customer'?MSVIA.sub(L,true):null; const st=vsub||st0;
      const probs=(x.problems||[]).filter(q=>q.line===i&&!q.resolved).length;
      let who='wait'; if(L.cancelled||st==='delivered') who='done';
      else if(role==='customer') who=st==='revision'&&!(L.rev&&L.rev.custOk)?'act':'wait';
      else if(role==='supplier') who=['sent'].includes(st)||(st==='ack'&&!L.pf)||(st==='confirmed')||(st0==='prod'&&!(via?(L.via&&L.via.inTrk):L.tracking))?'act':'wait';
      else who=probs||st==='received'||(st==='ack'&&L.oa&&!L.oa.checked)||(st==='proof'&&L.pf&&!L.pf.checked)||(st==='revision'&&L.rev&&L.rev.custOk)||st==='atus'?'act':'wait';
      const cusD=((L&&L.dates&&L.dates.cus)||((l.spec||SPECX()[l.name]||{}).supply||{}).cusDisplay||l.deliveryDate||''); const d=pDate(cusD,pDate(o.placed)); const two=twoOf(l); const sup=supOfL(l);
      return {l,i,L,st,via,hub:vr&&vr.hub,who,d,two,sup,probs,dispatched:!!L.tracking||st==='dispatch'||st==='delivered'}; });
    // blank-stock lines only count for the blank supplier once its blank PO has been sent
    const laneOf=k=>{ try{ return window.MSTWO&&MSTWO.lane?MSTWO.lane(o.id,k.i)||{}:{}; }catch(e){ return {}; } };
    const mine=role==='supplier'?lines.filter(k=>k.sup===me||(k.two&&k.two.blank===me&&k.two.brand!==me&&laneOf(k).sentAt)).map(k=>k.sup===me?k:Object.assign({},k,{blankOnly:true,lane:laneOf(k)})):lines;
    if(role==='supplier') mine.forEach(k=>{ if(k.blankOnly){ const s=k.lane.st; k.who=s==='sent'||(s==='ack'&&!k.lane.trk)?'act':s==='booked'?'done':'wait'; } });
    const act=lines.filter(k=>k.st!=='cancelled'), allCx=lines.length&&!act.length;
    const minI=act.length?Math.min(...act.map(k=>FIDX[k.st]??0)):0, anyRev=act.some(k=>k.st==='revision');
    const nDisp=act.filter(k=>k.dispatched).length, nDel=act.filter(k=>k.st==='delivered').length;
    let stage, cls;
    if(allCx||o.status==='cancelled'||x.cancelled){ stage='Cancelled'; cls='red'; }
    else if(o.status==='approval'){ stage='Awaiting approval'; cls='amber'; }
    else if(anyRev){ stage=role==='customer'?'Please reconfirm':'Changes to confirm'; cls='amber'; }
    else if(act.length&&nDel===act.length){ stage='Delivered'; cls='green'; }
    else if(act.length&&nDisp===act.length){ stage='Dispatched'; cls='sky'; }
    else if(nDisp){ stage='Part dispatched'; cls='sky'; }
    else if(minI>=FIDX.prod){ stage='In production'; cls='violet'; }
    else if(minI>=FIDX.proof){ stage=role==='customer'?'With production':'Proof stage'; cls='peri'; }
    else if(minI>=FIDX.sent){ stage=role==='customer'?'With production':'With supplier'; cls='peri'; }
    else { stage=role==='customer'?'Order placed':role==='supplier'?'New order':'Order received'; cls='peri'; }
    if(role==='supplier'&&mine.length&&mine.every(k=>k.blankOnly)){ const s=Math.min(...mine.map(k=>['sent','ack','shipped','booked'].indexOf(k.lane.st)));
      [stage,cls]=[['New blank stock order','peri'],['Acknowledged','peri'],['Shipped to decorator','sky'],['Booked in at decorator','green']][Math.max(0,s)]; }
    const open=!['Cancelled','Delivered','Booked in at decorator'].includes(stage);
    let needs=open&&(act.some(k=>k.who==='act')||(role==='customer'&&o.status==='approval'));
    const waitSup=role!=='customer'&&role!=='supplier'&&open&&act.some(k=>['sent','ack','proof','confirmed','prod'].includes(k.st)&&k.who==='wait');
    const ds=act.map(k=>k.d).filter(Boolean).sort((a,b)=>a-b), last=ds[ds.length-1]||null, first=ds[0]||null, asap=act.some(k=>!k.d);
    const overdue=open&&act.some(k=>k.d&&k.d<TODAY&&!k.dispatched), soon=open&&!overdue&&act.some(k=>k.d&&!k.dispatched&&k.d-TODAY<=7*DAY);
    const gross0=o.gross!=null&&+o.gross>0?+o.gross:r2((o.lines||[]).reduce((a,l)=>a+(l.qty||0)*(l.unit||0)+(+l.deliveryCost||0),0)*(1+VR));
    const credits=r2((x.credits||[]).reduce((a,c)=>a+(+c.gross||0),0)), extra=r2((x.invX||[]).reduce((a,c)=>a+(+c.gross||0),0)), total=r2(gross0+extra-credits);
    const profit=r2(act.reduce((a,k)=>a+(k.l.qty||0)*((k.l.unit||0)-costOf(k.l)),0));
    const sups=[...new Set(act.flatMap(k=>k.two?[k.two.brand,k.two.blank]:[k.sup]))];
    const SPC=J('ms-pm-spec',{}), crit=act.some(k=>{ const y=(k.l.spec||SPC[k.l.name]||{}).supply||{}; return !!(y.nofail||k.l.nofail); }), express=act.some(k=>!!(((k.l.spec||SPC[k.l.name]||{}).supply||{}).express));
    const myCost=r2(mine.filter(k=>k.st!=='cancelled'&&!k.blankOnly).reduce((a,k)=>a+(k.l.qty||0)*costOf(k.l),0));
    const refund=(x.balance||[]).find(b=>b.type==='refund'&&b.status==='open'), due=(x.balance||[]).find(b=>b.type!=='refund'&&b.status==='open');
    const bank=/bank|bacs/i.test(o.payment||''), card=/card/i.test(o.payment||'');
    const pay=o.noCharge?['No charge','green','Paid by '+((o.onBehalf&&o.onBehalf.org)||'Mojo')]:refund?['Refund due','red',gbp(refund.amount)]:due?['Payment due','amber',gbp(due.amount)]:x.paid||card?['Paid','green',card?'Card':'Received']:bank?(()=>{ const crit=o.payCrit!=null?o.payCrit:(window.MSBACS?MSBACS.critical(o.lines||[]):false), by=o.payBy?new Date(o.payBy):null, late=by&&by<new Date(); return [crit?'Payment due · Critical':'Payment due',crit||late?'red':'amber',by?(late?'Overdue · was due ':'Pay by ')+(window.MSBACS?MSBACS.label(by):by.toLocaleString('en-GB')):'Bank transfer']; })():o.onAccount||/days/i.test(o.payment||'')?['On account','peri',(String(o.payment||'').match(/\d+\s*days[^·]*/)||['30 days'])[0].trim()]:['—','',''];
    // a customer's payment due on this order is also their action
    if(role==='customer'&&open&&/^Payment due/.test(pay[0])) needs=true;
    const times=[o.placed&&pDate(o.placed),...(x.activity||[]).map(a=>a.at&&new Date(a.at)),...act.flatMap(k=>Object.values(k.L.t||{}).map(t=>new Date(t)))].filter(d=>d&&!isNaN(d));
    const lastAct=times.length?new Date(Math.max(...times)):null;
    const cm=Object.values(C).flat().filter(m=>role==='customer'?m.aud==='customer':role==='supplier'?m.aud==='supplier'&&m.sup===me:true).length;
    const fl=role==='distributor'||role==='admin'?(window.MSOSOC&&MSOSOC.orderFlagState?MSOSOC.orderFlagState(o):{level:null}):{level:null};
    const myPO=role==='supplier'?(x.lpo?(o.lines||[]).map((l,i)=>supOfL(l)===me&&x.lpo[i]?x.lpo[i].no:null).filter(Boolean).join(', ')||null:null)||Object.entries(x.pos||{}).filter(([s])=>s===me).map(([,p])=>p.no)[0]||(mine.some(k=>k.blankOnly)?'Blank stock PO':''):'';
    let team={dist:[],cust:[]}; try{ if(window.MSOSOC&&MSOSOC.teamFor&&role!=='supplier') team=MSOSOC.teamFor(o,o.project||'')||team; }catch(e){}
    const nx=role==='customer'?null:role==='supplier'?nextSup(o,x,mine,me,stage):nextOf(o,x,act,pay,stage);
    return {team,crit,express,nx,o,x,lines,act,mine,stage,cls,open,needs,waitSup,first,last,asap,overdue,soon,total,gross0,credits,profit,sups,myCost,pay,lastAct,cm,fl,nDisp,nDel,myPO,placed:pDate(o.placed),cust:custName(o),cxN:lines.length-act.length}; }

  /* ---------- next action (distributor) ----------
     One per order, worked out from its products, payment and approval. Tiers: 0 problem · 1 our step · 2 late (waiting too long,
     past the deliver-by date, payment overdue / critical) · 3 waiting on someone · 4 soon · 5-6 nothing to do yet.
     a = what the button does: an order-page action (send, oaChk, pfChk, reproc, track, viaGin, deliv), open, chase, remind or pay. */
  const NXV={send:'Check & send',oaChk:'Check',pfChk:'Check',reproc:'Re-process',track:'Dispatch',viaGin:'Book in',deliv:'Confirm',chase:'Chase',remind:'Remind',pay:'Chase',open:'Open',
    oaUp:'Acknowledge',quickAck:'Confirm',pfUp:'Upload proof',pfAck:'Start',reply:'Reply',inv:'Invoice'};
  const NXDO=['send','oaChk','pfChk','reproc','track','viaGin','deliv','oaUp','quickAck','pfUp','pfAck'];
  /* ---------- next action (supplier, Dec 2026) ----------
     The same column for the supplier: one per order, from the supplier's own products on it, using the supplier's steps on the
     order page (order-detail.js sup actions): acknowledge (oaUp / quickAck for unbranded samples), upload proof (pfUp), start
     production (pfAck), add tracking (track), reply to a problem report or update request (reply), send the invoice once shipped (inv).
     Tiers as for distributors: 0 reply owed · 1 your step · 2 late · 3 waiting on the distributor · 5-6 nothing to do yet. */
  function nextSup(o,x,mine,me,stage){ if(stage==='Cancelled'||stage==='Delivered') return null; const C=[], now=Date.now(), days=t=>t&&!isNaN(new Date(t))?Math.max(0,Math.floor((now-new Date(t))/DAY)):null, DN=o.distributor||'Mojo Promotions';
    const add=(tier,t,a,k,since,sla,extra)=>{ const age=days(since); C.push(Object.assign({tier,t,a,k,age,late:sla!=null&&age!=null&&age>sla},extra||{})); };
    [['supPrb','Reply to a problem report'],['supChase','Reply to an update request']].forEach(([f,t])=>(x[f]||[]).forEach(z=>{ if(z.sup!==me||z.reply) return; const k=mine.find(m=>m.i===z.line); add(0,t,'reply',k||null,z.at,1); }));
    mine.forEach(k=>{ if(k.st==='cancelled') return; const L=k.L||{}, t=L.t||{};
      if(k.blankOnly){ const s=k.lane.st; if(s==='sent') return add(1,'Acknowledge the blank stock order','open',k,k.lane.sentAt,1); if(s==='ack'&&!k.lane.trk) return add(1,'Ship the blanks to the decorator','open',k,k.lane.ackAt,3); return; }
      switch(k.st){
        case 'sent': if(L.reOA) return add(1,'Send a revised acknowledgement','oaUp',k,L.reOAAt||t.sent,1); return isUS(k.l)?add(1,'Confirm the sample','quickAck',k,t.sent,1):add(1,'Acknowledge the order','oaUp',k,t.sent,1);
        case 'ack': if(L.oa&&L.oa.mismatch) return add(1,'Revise your acknowledgement','oaUp',k,L.oa.mismatchAt||t.ack,1);
          if(L.oa&&L.oa.checked&&!L.pf) return add(1,'Upload your proof','pfUp',k,L.oa.checkedAt||t.ack,2);
          return add(3,'Waiting for '+DN+' to check your acknowledgement',null,k,(L.oa&&L.oa.at)||t.ack,null);
        case 'proof': return add(3,L.pf&&L.pf.checked?'Waiting for the customer to approve the proof':'Waiting for '+DN+' to check your proof',null,k,t.proof,null);
        case 'revision': return add(3,'Waiting for the change to be agreed',null,k,L.rev&&L.rev.at,null);
        case 'confirmed': return add(1,'Start production','pfAck',k,t.confirmed,1);
        case 'prod': { if(L.tracking) return; const disp=L.oa&&L.oa.dispatch?new Date(L.oa.dispatch):null, left=disp&&!isNaN(disp)?Math.round((+disp-now)/DAY):null;
          return add(left!=null&&left<=2?1:5,isUS(k.l)?'Dispatch the sample':'Dispatch and add tracking','track',k,t.prod,null,{left}); }
        case 'dispatch': return add(6,'With '+((L.tracking&&L.tracking.courier)||'the courier'),null,k,L.tracking&&L.tracking.at,null);
      } });
    // shipped and not invoiced yet: send the invoice from Finance › Invoices
    const pos=x.lpo?mine.filter(k=>!k.blankOnly&&x.lpo[k.i]).map(k=>({po:x.lpo[k.i],ks:[k]})):Object.entries(x.pos||{}).filter(([s])=>s===me).map(([,po])=>({po,ks:mine.filter(k=>!k.blankOnly)}));
    pos.forEach(({po,ks})=>{ if(!po||!po.no||po.invoice||!ks.length) return; if(ks.every(k=>['dispatch','delivered'].includes(k.st))) add(1,'Send your invoice for '+po.no,'inv',ks[0],Math.max(...ks.map(k=>+new Date((k.L.tracking&&k.L.tracking.at)||0))),14); });
    if(!C.length) return null;
    C.forEach(c=>{ if(c.late&&c.tier>2) c.tier=2; if(c.left!=null&&c.left<0){ c.tier=2; c.late=true; } });
    C.sort((a,b)=>a.tier-b.tier||((b.age||0)-(a.age||0)));
    const top=C[0], same=C.filter(c=>c!==top&&c.k&&c.a===top.a&&c.tier===top.tier).length;
    return Object.assign({},top,{same,more:C.filter(c=>c!==top&&c.tier<=2&&!(c.a===top.a&&c.tier===top.tier)).length}); }
    // the action a product row needs from us right now (same rules as Next action), or null
    const lineDo=k=>{ const L=k.L||{}, st=k.st, T=L.tracking||{}; if(k.probs) return 'open';
      if(st==='received') return 'send'; if(st==='ack'&&L.oa&&!L.oa.mismatch&&!L.oa.checked) return 'oaChk'; if(st==='proof'&&!(L.pf&&L.pf.checked)) return 'pfChk';
      if(st==='revision'&&L.rev&&L.rev.custOk) return 'reproc'; if(st==='atus') return 'track'; if(st==='dispatch'&&UNTR(T.courier)) return 'deliv'; return null; };
  function nextOf(o,x,act,pay,stage){ if(stage==='Cancelled'||stage==='Delivered') return null; const C=[], now=Date.now(), days=t=>t&&!isNaN(new Date(t))?Math.max(0,Math.floor((now-new Date(t))/DAY)):null;
    const add=(tier,t,a,k,since,sla,extra)=>{ const age=days(since); C.push(Object.assign({tier,t,a,k,age,late:sla!=null&&age!=null&&age>sla},extra||{})); };
    if(o.status==='approval') add(3,'Waiting for the customer to approve','remind',null,o.placedAt||o.placed,2);
    act.forEach(k=>{ const L=k.L||{}, st=k.st, S=k.sup, t=L.t||{}, V=L.via||{}, T=L.tracking||{};
      if(k.probs) return add(0,'Sort out '+(k.probs>1?k.probs+' problems':'a problem'),'open',k,null,null);
      switch(st){
        case 'received': return add(1,'Check & send to '+S,'send',k,t.received||o.placedAt||o.placed,1);
        case 'sent': return add(3,L.reOA?'Waiting for '+S+'’s revised acknowledgement':'Waiting for '+S+' to acknowledge','chase',k,t.sent,2);
        case 'ack': if(L.oa&&L.oa.mismatch) return add(3,'Waiting for '+S+'’s corrected acknowledgement','chase',k,L.oa.mismatchAt||t.ack,2);
          if(L.oa&&!L.oa.checked) return add(1,'Check the acknowledgement','oaChk',k,L.oa.at||t.ack,1);
          return add(3,isUS(k.l)?'Waiting for '+S+' to dispatch the sample':'Waiting for '+S+'’s proof','chase',k,(L.oa&&L.oa.checkedAt)||t.ack,3);
        case 'proof': return L.pf&&L.pf.checked?add(3,'Waiting for '+S+' to start production','chase',k,t.proof,3):add(1,'Check the supplier’s proof','pfChk',k,(L.pf&&L.pf.at)||t.proof,1);
        case 'revision': return L.rev&&L.rev.custOk?add(1,'Re-process the order','reproc',k,L.rev.okAt||L.rev.at,1):add(3,'Waiting for the customer to reconfirm','remind',k,L.rev&&L.rev.at,2);
        case 'confirmed': return add(3,'Waiting for '+S+' to acknowledge the proof','chase',k,t.confirmed,2);
        case 'tous': return add(4,'On its way to us · book it in on arrival','viaGin',k,V.inTrk&&V.inTrk.at,null);
        case 'atus': return add(1,'Dispatch to the customer','track',k,V.gin&&V.gin.at,1);
        case 'prod': { const left=k.d?Math.round((k.d-TODAY)/DAY):null; return add(left!=null&&left<=5?3:5,k.via?'Waiting for '+S+' to ship to us':'In production with '+S,'chase',k,t.prod,null,{left}); }
        case 'dispatch': return UNTR(T.courier)?add(4,'Confirm it has been delivered','deliv',k,T.at,3):add(6,'With '+(T.courier||'the courier'),null,k,T.at,null);
      } });
    if(pay&&pay[0]==='Refund due') add(2,'Refund the customer','open',null,null,null);
    else if(pay&&/^Payment due/.test(pay[0])) add(pay[1]==='red'?2:4,pay[1]==='red'?'Payment overdue':'Payment due','pay',null,null,null,{late:pay[1]==='red',payTxt:pay[2]});
    if(!C.length) return null;
    // chased recently (from the order or the Orders list): not late again until the wait runs past a day
    C.forEach(c=>{ const ct=c.a==='chase'&&c.k&&c.k.L&&c.k.L.contacted; if(ct){ c.chased=days(ct); if(c.chased<=1) c.late=false; } });
    C.forEach(c=>{ if(c.late&&c.tier>2) c.tier=2; if(c.left!=null&&c.left<0){ c.tier=2; c.late=true; } });
    C.sort((a,b)=>a.tier-b.tier||((b.age||0)-(a.age||0)));
    const top=C[0], peers=C.filter(c=>c!==top&&c.k&&c.a===top.a&&c.tier===top.tier), same=peers.length;
    const label=same&&top.a==='send'&&peers.some(c=>c.k.sup!==top.k.sup)?'Check & send to suppliers':top.t;
    return Object.assign({},top,{t:label,same,more:C.filter(c=>c!==top&&c.tier<=2&&!(c.a===top.a&&c.tier===top.tier)).length}); }
  // writes from the Orders list (bulk actions): the order's activity log and its comment threads
  const nowISO=()=>new Date().toISOString();
  function logOrder(o,t,who,lineIdx){ const A=J('ms-order-ops',{}), x=A[o.id]=A[o.id]||{};
    if(!x.activity){ x.activity=[]; if(x.v!==2) x.activity.push({at:o.placedAt||o.placed,who:o.placedBy||'Customer',t:'Order placed',role:'customer'}); }
    x.activity.unshift({at:nowISO(),who,t,role:'dist'}); (lineIdx||[]).forEach(i=>{ if(x.lines&&x.lines[i]) x.lines[i].contacted=nowISO(); });
    try{ localStorage.setItem('ms-order-ops',JSON.stringify(A)); }catch(e){} }
  function postCmt(oid,aud,text,who){ const A=J('ms-order-comments',{}); A[oid]=A[oid]||{}; (A[oid].order=A[oid].order||[]).push({id:'c'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),at:nowISO(),who,role:'distributor',aud,text});
    try{ localStorage.setItem('ms-order-comments',JSON.stringify(A)); }catch(e){} }
  const notify=(to,title,body,href)=>{ try{ if(window.MSNOTIF&&MSNOTIF.push) MSNOTIF.push(to,{ev:'chat',title,body:String(body||'').slice(0,140),href}); }catch(e){} };
  function oxToast(msg,undo){ let t=document.querySelector('.ox-toast'); if(!t){ t=document.createElement('div'); t.className='ox-toast'; document.body.appendChild(t); }
    t.innerHTML=esc(msg)+(undo?' <button type="button">Undo</button>':''); if(undo) t.querySelector('button').onclick=()=>{ undo(); t.classList.remove('on'); };
    t.classList.add('on'); clearTimeout(t._t); t._t=setTimeout(()=>t.classList.remove('on'),undo?5000:2800); }
  /* message composer: one editable message per recipient. Email: From, To, Cc (with suggestions), Subject, saved replies,
     Save as a saved reply, Send me a copy. Platform chat: the message is posted in each order's supplier / customer comments.
     Group: {title,sub,text,em:{to:[{n,email}],cc:[{n,email}],sug:[{n,email,why}],subject},ctx:{first,company,project,neededBy}} */
  const addr=p=>p.n&&p.n!==p.email?p.n+' <'+p.email+'>':p.email;
  const emailsIn=v=>(String(v||'').match(/[^\s<>,;"]+@[^\s<>,;"]+\.[a-z]{2,}/gi)||[]);
  function compose(c){ if(window.MSBULK&&MSBULK.compose&&MSBULK.compose!==compose) return MSBULK.compose(c);   // shared copy in bulk-mail.js (also used by Finance)
    const w=document.createElement('div'); w.className='ox-cscrim'; const me0=c.from||{}, R=window.MSREPLIES;
    const replies=()=>R?R.all():[];
    const repSel=i=>R?`<select class="ox-crep" data-crep="${i}" aria-label="Insert a saved reply"><option value="">Saved replies…</option>${['team','mine'].map(sc=>{ const L=replies().filter(x=>x.scope===sc); return L.length?`<optgroup label="${sc==='team'?'Team replies':'Your replies'}">${L.map(x=>`<option value="${esc(x.scope+':'+x.id)}">${esc(x.name)}</option>`).join('')}</optgroup>`:''; }).join('')}</select>`:'';
    w.innerHTML=`<div class="ox-cm wide" role="dialog" aria-modal="true" aria-label="${esc(c.title)}"><div class="ox-cmh"><b>${esc(c.title)}</b><button type="button" class="ox-cmx" data-cx aria-label="Close">×</button></div>
      <div class="ox-cmb">${c.groups.length?`<p class="ox-cmi">${esc(c.intro)}</p><div class="ox-cmrow"><label class="ox-cmv"><span>Send by</span><select data-cvia><option value="email">Email</option><option value="chat">Platform chat · shows in each order’s comments</option></select></label>
        <span class="ox-emo ox-from">From <b>${esc(addr(me0))}</b></span><label class="ox-emo ox-cmc sm"><input type="checkbox" data-cme><span>Send me a copy</span></label></div>`:`<p class="ox-cmi">${esc(c.empty)}</p>`}
      ${c.groups.map((g,i)=>`<section class="ox-cg" data-gi="${i}"><label class="ox-cgh"><input type="checkbox" data-cg="${i}" checked><span><b>${esc(g.title)}</b><small>${esc(g.sub||'')}</small></span></label>
        <div class="ox-emo ox-ef"><label><span>To</span><input type="text" data-cto value="${esc((g.em.to||[]).map(addr).join(', '))}" placeholder="name@company.com"></label>
          <label><span>Cc</span><input type="text" data-ccc value="${esc((g.em.cc||[]).map(addr).join(', '))}" placeholder="Add people to copy in"></label>
          ${(g.em.sug||[]).length?`<div class="ox-csug"><span>Add to Cc:</span>${g.em.sug.map((p,k)=>`<button type="button" data-csug="${k}" title="${esc(p.email)}">+ ${esc(p.n)}${p.why&&!String(p.n).toLowerCase().includes(String(p.why).toLowerCase())?` <em>${esc(p.why)}</em>`:''}</button>`).join('')}</div>`:''}
          <label><span>Subject</span><input type="text" data-csub value="${esc(g.em.subject||'')}"></label></div>
        <textarea rows="${Math.min(14,g.text.split('\n').length+1)}" data-ct="${i}" aria-label="Message to ${esc(g.title)}">${esc(g.text)}</textarea>
        <div class="ox-ctools">${repSel(i)}<button type="button" class="ox-lkb" data-csave="${i}">Save as a saved reply</button><span class="ox-cerr" data-cerr></span></div></section>`).join('')}
      ${c.skipped&&c.skipped.length?`<div class="ox-cskip"><b>Not included</b>${c.skipped.map(z=>`<span>${esc(z)}</span>`).join('')}</div>`:''}</div>
      <div class="ox-cmf"><button type="button" class="ox-cb" data-cx>${c.groups.length?'Cancel':'Close'}</button>${c.groups.length?`<button type="button" class="ox-cb go" data-csend>Send ${c.groups.length} message${c.groups.length>1?'s':''}</button>`:''}</div></div>`;
    document.body.appendChild(w); const close=()=>{ w.remove(); document.removeEventListener('keydown',esk); }, esk=e=>{ if(e.key==='Escape') close(); };
    document.addEventListener('keydown',esk); w.addEventListener('mousedown',e=>{ if(e.target===w) close(); }); w.querySelectorAll('[data-cx]').forEach(b=>b.onclick=close);
    const sb=w.querySelector('[data-csend]'), via=()=>{ const v=w.querySelector('[data-cvia]'); return v?v.value:'email'; };
    const mode=()=>{ w.classList.toggle('chat',via()==='chat'); }; const vs=w.querySelector('[data-cvia]'); if(vs) vs.onchange=mode; mode();
    const sec=i=>w.querySelector('[data-gi="'+i+'"]');
    w.querySelectorAll('[data-cg]').forEach(x=>x.onchange=()=>{ x.closest('.ox-cg').classList.toggle('off',!x.checked); const n=w.querySelectorAll('[data-cg]:checked').length; sb.disabled=!n; sb.textContent=n?'Send '+n+' message'+(n>1?'s':''):'Nothing selected'; });
    w.querySelectorAll('[data-csug]').forEach(b=>b.onclick=()=>{ const g=c.groups[+b.closest('[data-gi]').dataset.gi], p=g.em.sug[+b.dataset.csug], cc=b.closest('.ox-ef').querySelector('[data-ccc]');
      if(!emailsIn(cc.value).map(e=>e.toLowerCase()).includes(p.email.toLowerCase())) cc.value=(cc.value.trim()?cc.value.trim().replace(/,\s*$/,'')+', ':'')+addr(p); b.remove(); });
    // saved replies: filled with this message's details and inserted where the cursor is; a reply with a subject also sets the subject
    const onRep=s0=>{ s0.onchange=()=>{ if(!s0.value) return; const k=s0.value.indexOf(':'), sc=s0.value.slice(0,k), id=s0.value.slice(k+1), rp=replies().find(x=>x.scope===sc&&String(x.id)===id); s0.value=''; if(!rp) return;
      const i=+s0.dataset.crep, g=c.groups[i], ta=w.querySelector('[data-ct="'+i+'"]'), a=ta.selectionStart==null?ta.value.length:ta.selectionStart, b2=ta.selectionEnd==null?a:ta.selectionEnd;
      // keep the inserted reply on its own lines
      const pre=ta.value.slice(0,a), post=ta.value.slice(b2), txt=(pre&&!/\n\n$/.test(pre)?(/\n$/.test(pre)?'\n':'\n\n'):'')+R.fill(rp.body,g.ctx||{})+(post&&!/^\n/.test(post)?'\n\n':'');
      ta.value=ta.value.slice(0,a)+txt+ta.value.slice(b2); ta.focus(); ta.setSelectionRange(a+txt.length,a+txt.length); ta.rows=Math.min(18,ta.value.split('\n').length+1);
      if(rp.subject){ const su=sec(i).querySelector('[data-csub]'); if(su) su.value=R.fill(rp.subject,g.ctx||{}); } }; };
    w.querySelectorAll('[data-crep]').forEach(onRep);
    w.querySelectorAll('[data-csave]').forEach(b=>b.onclick=()=>{ if(!R) return; const i=+b.dataset.csave, ta=w.querySelector('[data-ct="'+i+'"]'), su=sec(i).querySelector('[data-csub]'), t=b.parentNode;
      if(t.querySelector('.ox-csv')) return; const f=document.createElement('span'); f.className='ox-csv'; f.innerHTML='<input type="text" placeholder="Name this reply" maxlength="50" aria-label="Name this reply"><button type="button" class="ox-vbtn go">Save</button><button type="button" class="ox-lkb">Cancel</button>'; t.appendChild(f);
      const inp=f.querySelector('input'); inp.value=su&&su.value?su.value:''; inp.focus(); inp.select();
      const ok=()=>{ const n=inp.value.trim(); if(!n){ inp.focus(); return; } R.saveMine(R.mine().concat({id:'r'+Date.now().toString(36),name:n,body:ta.value,subject:su?su.value:''})); f.remove();
        w.querySelectorAll('[data-crep]').forEach(x=>{ const d=document.createElement('div'); d.innerHTML=repSel(+x.dataset.crep); const nx=d.firstElementChild; x.replaceWith(nx); onRep(nx); }); oxToast('Saved to your replies'); };
      f.querySelector('.go').onclick=ok; f.querySelector('.ox-lkb').onclick=()=>f.remove(); inp.onkeydown=e=>{ if(e.key==='Enter') ok(); }; });
    if(sb) sb.onclick=()=>{ const v=via(); let bad=false;
      const G=c.groups.map((g,i)=>{ const S0=sec(i), on=S0.querySelector('[data-cg]').checked, text=S0.querySelector('[data-ct="'+i+'"]').value.trim();
        const to=S0.querySelector('[data-cto]').value.trim(), cc=S0.querySelector('[data-ccc]').value.trim(), subject=S0.querySelector('[data-csub]').value.trim(), er=S0.querySelector('[data-cerr]'); er.textContent='';
        if(on&&v==='email'&&!emailsIn(to).length){ er.textContent='Add an email address to send to'; S0.querySelector('[data-cto]').classList.add('bad'); bad=true; }
        if(on&&!text){ er.textContent='Write a message'; bad=true; }
        return Object.assign({},g,{on,text,to,cc,subject}); }).filter(g=>g.on&&g.text);
      if(bad||!G.length) return; const copy=!!(w.querySelector('[data-cme]')||{}).checked; c.send(G,v,copy); close(); oxToast(c.done(G,v)+(v==='email'&&copy?' · a copy is in your inbox':'')); };
    const f=w.querySelector('textarea,select'); if(f) setTimeout(()=>f.focus(),30); }
  /* small anchored menu (column picker, view menu) */
  function popup(anchor,html,wire){ document.querySelectorAll('.ox-pop').forEach(p=>p.remove()); const p=document.createElement('div'); p.className='ox-pop'; p.innerHTML=html; document.body.appendChild(p);
    const place=()=>{ const r=anchor.getBoundingClientRect(), w=p.offsetWidth; p.style.top=Math.round(r.bottom+6)+'px'; p.style.left=Math.round(Math.max(12,Math.min(r.right-w,innerWidth-w-12)))+'px'; }; place();
    const off=e=>{ if(!p.contains(e.target)&&!anchor.contains(e.target)) close(); }, esk=e=>{ if(e.key==='Escape') close(); };
    const close=()=>{ p.remove(); document.removeEventListener('mousedown',off,true); document.removeEventListener('keydown',esk); };
    setTimeout(()=>{ document.addEventListener('mousedown',off,true); document.addEventListener('keydown',esk); },0); wire(p,close,place); return p; }

  /* ---------- state ---------- */
  const SK='ms-ordtbl';
  const loadS=()=>Object.assign({fexp:false,kpi:'',chip:'open',pst:'',smp:'',sst:'',route:'',dfld:'placed',dfrom:'',dto:'',q:'',cust:'',proj:'',sup:'',pay:'',contact:'',dcrit:'',dexp:'',view:'',sort:'placed',dir:-1,exp:[],all:false,sel:[]},J2(sessionStorage.getItem(SK)));
  function J2(s){ try{ return JSON.parse(s||'{}')||{}; }catch(e){ return {}; } }
  const saveS=S=>{ try{ sessionStorage.setItem(SK,JSON.stringify(Object.assign({},S,{sel:[]}))); }catch(e){} };

  document.addEventListener('keydown',e=>{ if((e.key==='Enter'||e.key===' ')&&e.target.closest&&e.target.closest('[data-oxroot] .ox-lk')){ e.preventDefault(); e.target.click(); } });
  document.addEventListener('mouseover',e=>{ const i=e.target.closest&&e.target.closest('.ox-steps i[data-oxtip]'); const p=i&&i.closest('.ox-sprog'); document.querySelectorAll('.ox-sprog.tipon').forEach(x=>{ if(x!==p) x.classList.remove('tipon'); }); if(!p) return; const tip=p.querySelector('.ox-steptip'); const [a,b]=i.dataset.oxtip.split(' · '); tip.innerHTML='<b>'+esc(a)+'</b><span style="color:var(--ink-3,#5b5f77);font-weight:600">'+esc(b||'')+'</span>'; p.classList.add('tipon'); });
  document.addEventListener('mouseleave',()=>document.querySelectorAll('.ox-sprog.tipon').forEach(x=>x.classList.remove('tipon')));
  /* customer view (Dec 2026): five steps in the customer's words, not the distributor's eight. "Production" covers the
     distributor and their suppliers: customers never see the word supplier. */
  const CFL=[['placed','Order placed'],['prep','With production'],['prod','In production'],['dispatch','Dispatched'],['delivered','Delivered']];
  const CSTEP={received:0,sent:1,ack:1,proof:1,confirmed:1,revision:1,prod:2,tous:2,atus:2,dispatch:3,delivered:4};
  const CSTL={received:'Order placed',sent:'With production',ack:'With production',proof:'With production',confirmed:'With production',revision:'Please reconfirm a change',prod:'In production',tous:'In production',atus:'In production',dispatch:'Dispatched',delivered:'Delivered',cancelled:'Cancelled'};
  function stDetailCust(k){ const L=k.L||{}, T=L.tracking, fd=d=>{ try{ return d?new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short'}):''; }catch(e){ return ''; } };
    if(L.cancelled) return 'Cancelled '+fd(L.cancelled.at);
    if(k.st==='delivered') return T&&T.pod?(T.pod.cust?'Confirmed by ':'Signed for by ')+esc(T.pod.by)+' · '+fd(T.pod.at):'Delivered '+fd(L.t&&L.t.delivered);
    if(k.st==='dispatch'&&T) return `<span title="${esc((T.courier||'')+(T.no?' '+T.no:''))}">${esc(trkTxt(T))}</span>`;
    if(k.st==='revision') return L.rev&&L.rev.custOk?'Reconfirmed, thank you':'';
    if(['prod','tous','atus'].includes(k.st)) return 'Being made';
    if(['sent','ack','proof','confirmed'].includes(k.st)) return 'Being set up for production';
    return ''; }
  function custProg(k,r,st,dot,li){ const ci=st==='cancelled'?-1:(CSTEP[st]??0), T=(k.L&&k.L.t)||{};
    const steps=CFL.map(([s0,lab],j)=>{ const ts=s0==='placed'?(T.received||r.o.placed):s0==='prod'?T.prod:s0==='dispatch'?T.dispatch:s0==='delivered'?T.delivered:null;
      const done=j<ci||(j===ci&&s0==='delivered'), tip=lab+' · '+(ci<0?'Cancelled':done?(ts?fDT(ts):'Done'):j===ci?(ts?'Since '+fDT(ts):'Now'):'Not yet');
      return `<i class="${ci<0?'x':done?'done':j===ci?(dot==='red'?'act':'cur'):''}" data-oxtip="${esc(tip)}" aria-label="${esc(tip)}"></i>`; }).join('');
    const d=stDetailCust(k);
    return `<span class="ox-sprog"><span class="ox-steptip" aria-live="polite"></span><span class="ox-steps c5">${steps}</span><small><i class="ox-sdot c-${dot}"></i>${esc(CSTL[st]||st)}${k.probs?` · <b class="over">${k.probs} problem${k.probs>1?'s':''}</b>`:''}</small>${k.who==='act'?`<a class="ox-pnext ox-pact" href="#order=${esc(r.o.id)}&item=${li}" title="Go to this action">Reconfirm the change →</a>`:d?`<small class="ox-sstx ox-pnext">${d}</small>`:''}</span>`; }
  function stDetail(k){ const L=k.L||{}, T=L.tracking, V=L.via||{}, fd=d=>{ try{ return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short'}); }catch(e){ return ''; } };
    if(L.cancelled) return 'Cancelled '+fd(L.cancelled.at);
    if(k.st==='delivered'||L.st==='delivered') return T&&T.pod?(T.pod.cust?'Confirmed by ':'Signed for by ')+esc(T.pod.by)+' · '+fd(T.pod.at):'Delivered '+fd(L.t&&L.t.delivered);
    if(L.st==='dispatch'&&T) return `<span title="${esc((T.courier||'')+(T.no?' '+T.no:''))}">${esc(trkTxt(T))}</span>`;
    if(k.st==='atus') return 'Booked in '+fd(V.gin&&V.gin.at)+(V.gin&&(V.gin.short||V.gin.dmg)?' · <b class="over">'+[V.gin.short?V.gin.short+' short':'',V.gin.dmg?V.gin.dmg+' damaged':''].filter(Boolean).join(', ')+'</b>':'');
    if(k.st==='tous') return esc(trkTxt(V.inTrk));
    if(L.st==='prod') return isUS(k.l)?'Awaiting dispatch':(L.oa&&L.oa.dispatch?'Dispatch due '+fd(L.oa.dispatch):'In production');
    if(L.st==='confirmed') return 'Waiting for the supplier to start';
    if(L.st==='proof') return L.pf&&L.pf.checked?'Proof checked':'Proof to check';
    if(L.st==='ack') return L.oa&&L.oa.mismatch?'<b class="over">Doesn’t match the PO</b>':L.oa&&L.oa.checked?'Checked · awaiting proof':'Acknowledgement to check';
    if(L.st==='sent') return L.reOA?'Revised acknowledgement needed':'Sent '+fd(L.t&&L.t.sent);
    if(L.st==='revision') return L.rev&&L.rev.custOk?'Customer reconfirmed':'Waiting for the customer';
    return 'To check &amp; send'; }
  const SMPST=[['send','To check & send'],['sup','With supplier'],['prod','In production'],['disp','Awaiting dispatch'],['wh','At our warehouse'],['out','Dispatched'],['fb','Feedback due'],['done','Reviewed']];
  function smpSt(k){ const L=k.L||{}; if(L.cancelled) return 'cx'; const st=L.st||'received';
    if(st==='received') return 'send'; if(['sent','ack','proof','confirmed','revision'].includes(st)) return 'sup';
    if(st==='prod'){ if(k.st==='atus') return 'wh'; if(k.st==='tous') return 'disp'; return isUS(k.l)?'disp':'prod'; }
    if(st==='dispatch') return 'out';
    if(st==='delivered'){ let M={}; try{ M=JSON.parse(localStorage.getItem('ms-sample-delivered')||'{}'); }catch(e){} const d=M[k.l.name+'|'+(isUS(k.l)?'unbranded':'branded')]; return d&&d.done?'done':'fb'; }
    return 'sup'; }
  // costs and margin: every distributor role except Studio (MSPEOPLE.can('margin'), Merchsmith User Roles.html Nov 2026)
  const canMargin=()=>!window.MSPEOPLE||!MSPEOPLE.can||MSPEOPLE.can('margin');
  function render(root,orders,role,opts){ opts=opts||{}; role=role==='admin'?'distributor':role; const dist=role==='distributor', cust=role==='customer', sup=role==='supplier', me=opts.me||'BagWorks UK';

    const S=loadS(); if(S.chip==='flag') S.chip='open'; { const hq=(location.hash.match(/(?:^#|&)q=([^&]+)/)||[])[1]; if(hq){ S.q=decodeURIComponent(hq); S.chip='all'; S.kpi=''; } } /* deep link: Orders.html#q=<product> (from Sustainability) */ const routeOf=r=>{ const L0=r.lines.filter(k=>!(k.L&&k.L.cancelled)), n=L0.filter(k=>k.via).length; return {n,of:L0.length,kind:!n?'direct':n===L0.length?'via':'mixed',hubs:[...new Set(L0.filter(k=>k.via&&k.hub).map(k=>k.hub.id))]}; }; if(S.pst==='pflag') S.pst='';
    let all=orders.map(o=>sum(o,role,me)); if(sup) all=all.filter(r=>r.mine.length&&(r.mine.some(k=>k.blankOnly)||r.mine.some(k=>FIDX[k.st]>=FIDX.sent)));
    // the distributor's person on an order: the account manager for that customer (acct-manager.js), else the distributor's main contact
    const dPerson=o=>{ if((o.distributor||'Mojo Promotions')!=='Mojo Promotions') return ''; try{ const a=window.MSAM&&MSAM.get?MSAM.get(o.customer||'citrix'):null; if(a&&a.n) return a.n; }catch(e){} return 'Jess Doyle'; };
    const T=r=>({placed:+(r.placed||0),ref:r.o.ref,cust:r.cust,dcust:(r.o.distributor||'Mojo Promotions')+' '+dPerson(r.o),proj:r.o.project||'',items:r.act.length,value:sup?r.myCost:r.total,profit:r.profit,deliv:+(r.last||0)||(r.asap?1:9e15),stage:r.stage,pay:r.pay[0],last:+(r.lastAct||0),by:r.o.placedBy||'',next:r.nx?r.nx.tier*1000-Math.min(999,r.nx.age||0):9e9,cact:r.needs?0:1});
    const KPIS=dist?[['open','Open orders',r=>r.open],['act','Need your action',r=>r.needs],['sup','Waiting on suppliers',r=>r.waitSup],['week','Due in the next 7 days',r=>r.soon],['late','Overdue',r=>r.overdue,1],['value','Open order value',r=>r.open,0,rs=>gbp0(rs.reduce((a,r)=>a+r.total,0))]]
      :cust?[['open','Open orders',r=>r.open],['act','Need your action',r=>r.needs],['disp','On the way',r=>r.stage==='Dispatched'||r.stage==='Part dispatched'],['del','Delivered',r=>r.stage==='Delivered'],['value','Total spend',r=>r.stage!=='Cancelled',0,rs=>gbp0(rs.reduce((a,r)=>a+r.total,0))]]
      :[['open','Open POs',r=>r.open],['act','Need your action',r=>r.needs],['prod','In production',r=>r.stage==='In production'],['late','Overdue',r=>r.overdue,1],['value','Open PO value',r=>r.open,0,rs=>gbp0(rs.reduce((a,r)=>a+r.myCost,0))]];
    const ofl=r=>{ const f=window.MSFLAG&&MSFLAG.get('order:'+r.o.id); return f&&f.level||''; }, pfl=r=>(r.o.lines||[]).map((l,i)=>{ const f=window.MSFLAG&&MSFLAG.get('oline:'+r.o.id+':'+i); return f&&f.level||''; }).filter(Boolean);
    const CHIPS=[['all','All',()=>true],['open','Open',r=>r.open],['act','Needs action',r=>r.needs],['prod','In production',r=>r.stage==='In production'],['disp','Dispatched',r=>/dispatched/i.test(r.stage)],['del','Delivered',r=>r.stage==='Delivered'],['cx','Cancelled',r=>r.stage==='Cancelled'],...(sup?[['smp','Samples',r=>r.lines.some(k=>k.l&&k.l.kind==='sample')]]:[]),...(dist?[['warn','Warning',r=>(r.fl&&r.fl.level)==='amber'],['actn','Action needed',r=>(r.fl&&r.fl.level)==='red']]:[])];
    // supplier: filter by distributor (Dec 2026) — the same choice as their Enquiries and Finance (localStorage ms-sup-dist, MSSUPDIST in sup-work.js)
    const DSUP=()=>{ try{ return localStorage.getItem('ms-sup-dist')||''; }catch(e){ return ''; } };
    const distsSup=()=>[...new Set(all.map(r=>r.o.distributor||'Mojo Promotions').concat(window.MSSUPDIST?MSSUPDIST.list(me):[]))].sort();
    const contacts=[...new Set(all.flatMap(r=>r.team.dist.map(u=>u.n)))].sort(), custs=[...new Set(all.map(r=>r.cust))].sort(), projs=[...new Set(all.map(r=>r.o.project).filter(Boolean))].sort(), suppl=[...new Set(all.flatMap(r=>r.sups))].sort(), pays=[...new Set(['Payment due','Payment due · Critical',...all.map(r=>r.pay[0]).filter(p=>p&&p!=='—')])];
    // product rows shown inside an expanded order: only those matching the active product / sample / route filters
    const lineMatch=k=>{ if(!k||!k.l) return false;
      if(S.smp||S.sst){ if(k.l.kind!=='sample') return false; if(S.smp&&(S.smp==='un'?!isUS(k.l):isUS(k.l))) return false; if(S.sst&&smpSt(k)!==S.sst) return false; }
      if(S.pst){ if(S.pst==='pwarn'||S.pst==='pactn'||S.pst==='pflag'){ const fl=k.oid&&window.MSFLAG?((MSFLAG.get('oline:'+k.oid+':'+k.i)||{}).level||''):''; if(S.pst==='pwarn'&&fl!=='amber') return false; if(S.pst==='pactn'&&fl!=='red') return false; if(S.pst==='pflag'&&!fl) return false; } else if(!(k.st===S.pst||(S.pst==='confirmed'&&k.st==='ok'))) return false; }
      if(S.route&&('via' in k)){ if(S.route==='via'&&!k.via) return false; if(S.route==='direct'&&k.via) return false; }
      return true; };
    const filtering=()=>!!(S.smp||S.sst||S.pst||S.route);
    function rows(){ const kf=KPIS.find(k=>k[0]===S.kpi), cf=CHIPS.find(c=>c[0]===S.chip)||CHIPS[0], q=S.q.trim().toLowerCase();
      const DF=sup?DSUP():''; let L=all.filter(r=>(!DF||(r.o.distributor||'Mojo Promotions')===DF)&&(!kf||kf[2](r))&&cf[2](r)&&(!S.cust||r.cust===S.cust)&&(!S.proj||r.o.project===S.proj)&&(!S.sup||r.sups.includes(S.sup))&&(!(S.dfrom||S.dto)||(()=>{ const d=S.dfld==='deliv'?r.last:r.placed; if(!d||!+d) return false; const v=new Date(d); v.setHours(12,0,0,0); if(S.dfrom&&v<new Date(S.dfrom+'T00:00:00')) return false; if(S.dto&&v>new Date(S.dto+'T23:59:59')) return false; return true; })())&&(!S.pay||r.pay[0]===S.pay)&&(!S.route||(()=>{ const ro=routeOf(r); if(S.route==='direct') return ro.kind==='direct'; if(S.route==='mixed') return ro.kind==='mixed'; if(S.route==='via') return ro.n>0; if(S.route.startsWith('via:')) return ro.hubs.includes(S.route.slice(4)); return true; })())&&(!S.contact||r.team.dist.some(u=>u.n===S.contact))&&(!S.dcrit||(S.dcrit==='crit'?r.crit:!r.crit))&&(!S.dexp||r.express)&&(!(S.smp||S.sst)||(sup?r.mine:r.lines).some(k=>k.l&&k.l.kind==='sample'&&(!S.smp||(S.smp==='un'?isUS(k.l):!isUS(k.l)))&&(!S.sst||smpSt(k)===S.sst)))&&(!S.pst||(S.pst==='pflag'?pfl(r).length>0:S.pst==='pwarn'?pfl(r).includes('amber'):S.pst==='pactn'?pfl(r).includes('red'):(sup?r.mine:r.lines).some(k=>k.st===S.pst||(S.pst==='confirmed'&&k.st==='ok'))))
        &&(!q||[r.o.ref,r.o.po,r.o.project,sup?(r.o.distributor||'Mojo Promotions')+' '+dPerson(r.o):r.cust,r.o.placedBy,...r.lines.map(k=>k.l.name),...r.sups].join(' ').toLowerCase().includes(q)));
      const k=S.sort; L.sort((a,b)=>{ const A=T(a)[k], B=T(b)[k]; return (typeof A==='number'?A-B:String(A).localeCompare(String(B)))*S.dir; }); return L; }
    const COLS0=[...(sup?[]:[['sel','','',0]]),['chev','','',0],...(dist?[['cust','Customer','cust']]:[]),...(sup?[['dcust','Distributor','dcust']]:[]),['placed',sup?'Placed':'Placed · Team','placed'],['ref',sup?'Order / PO':'Order','ref'],['proj','Project','proj'],['value',sup?'Your value':'Value','value','num'],['stage','Progress','stage'],...(dist||sup?[['next','Next action','next']]:[]),...(cust?[['cact','Your action','cact']]:[]),['deliv','Deliver by','deliv'],...(sup?[]:[['pay','Payment','pay']]),['social',dist?'Flag · comments':'Comments','']];
    // column picker: hidden columns per role (localStorage 'ms-ordcols'); Order, select and expand always show
    const CK='ms-ordcols', FIXED=['sel','chev','ref'], CLBL={team:'Team',social:dist?'Flag · comments':'Comments'};
    const hidden=()=>{ const h=(J(CK,{})||{})[role]; return Array.isArray(h)?h:[]; };
    const setHidden=h=>{ const A=J(CK,{})||{}; A[role]=h; try{ localStorage.setItem(CK,JSON.stringify(A)); }catch(e){} };
    let COLS=COLS0; const setCols=()=>{ const h=hidden(); COLS=COLS0.filter(c=>FIXED.includes(c[0])||!h.includes(c[0])); };
    // saved views: built-in, your own, and (distributors) views shared with the team
    const VK='ms-ord-views', VKEYS=['kpi','chip','pst','smp','sst','route','dfld','dfrom','dto','q','cust','proj','sup','pay','contact','dcrit','dexp','sort','dir'];
    const DEF={kpi:'',chip:'open',pst:'',smp:'',sst:'',route:'',dfld:'placed',dfrom:'',dto:'',q:'',cust:'',proj:'',sup:'',pay:'',contact:'',dcrit:'',dexp:'',sort:'placed',dir:-1};
    const meN=()=>((window.MSID&&MSID.get&&MSID.get())||{}).who||(cust?'Sara Kemp':sup?me:'Jess Doyle');
    const isAdm=()=>{ try{ return !!(dist&&window.MSPEOPLE&&MSPEOPLE.viewerRoles&&MSPEOPLE.viewerRoles().includes('Admin')); }catch(e){ return false; } };
    const BUILT=(dist?[['b:act','Needs action',{chip:'act'}],['b:late','Overdue',{kpi:'late',chip:'all'}],['b:week','Due in 7 days',{kpi:'week',chip:'all'}],['b:crit','No-fail dates',{dcrit:'crit'}],['b:sup','Waiting on suppliers',{kpi:'sup',chip:'all'}],['b:proof','Proofs to check',{pst:'proof',chip:'all'}]]
      :cust?[['b:act','Needs action',{chip:'act'}],['b:disp','On the way',{kpi:'disp',chip:'all'}]]:[['b:act','Needs action',{chip:'act'}],['b:late','Overdue',{kpi:'late',chip:'all'}]]).map(([id,name,state])=>({id,name,state,builtin:true}));
    const vStore=()=>{ const A=J(VK,[]); return Array.isArray(A)?A:[]; }, vAll=()=>vStore().filter(v=>v.role===role);
    const vPut=L=>{ try{ localStorage.setItem(VK,JSON.stringify(vStore().filter(v=>v.role!==role).concat(L))); }catch(e){} };
    const vMine=()=>vAll().filter(v=>v.owner===meN()), vTeam=()=>dist?vAll().filter(v=>v.shared&&v.owner!==meN()):[];
    const vGet=id=>BUILT.find(v=>v.id===id)||vMine().concat(vTeam()).find(v=>v.id===id)||null;
    const vState=()=>Object.assign(Object.fromEntries(VKEYS.map(k=>[k,S[k]])),{cols:hidden()});
    const vMod=v=>{ const st=Object.assign({},DEF,v.state); return VKEYS.some(k=>String(S[k])!==String(st[k]))||(!!v.state.cols&&JSON.stringify(v.state.cols)!==JSON.stringify(hidden())); };
    function applyView(id){ const v=id?vGet(id):null; Object.assign(S,DEF); if(v){ VKEYS.forEach(k=>{ if(k in v.state) S[k]=v.state[k]; }); if(Array.isArray(v.state.cols)) setHidden(v.state.cols); } S.view=v?v.id:''; draw(); }
    if(S.view&&!vGet(S.view)) S.view='';
    function nameView(opt){ const w=document.createElement('div'); w.className='ox-cscrim';
      w.innerHTML=`<div class="ox-cm sm" role="dialog" aria-modal="true" aria-label="${esc(opt.title)}"><div class="ox-cmh"><b>${esc(opt.title)}</b><button type="button" class="ox-cmx" data-cx aria-label="Close">×</button></div>
        <div class="ox-cmb"><label class="ox-cmv col"><span>Name</span><input type="text" data-vn maxlength="40" value="${esc(opt.name||'')}" placeholder="e.g. My late orders"></label>
        ${opt.share!=null?`<label class="ox-cmc"><input type="checkbox" data-vsh${opt.share?' checked':''}><span>Share with the team<small>Everyone on your team can use it. Only you can change or delete it.</small></span></label>`:''}
        ${opt.note?`<p class="ox-cmi">${esc(opt.note)}</p>`:''}</div>
        <div class="ox-cmf"><button type="button" class="ox-cb" data-cx>Cancel</button><button type="button" class="ox-cb go" data-vok>${esc(opt.ok||'Save')}</button></div></div>`;
      document.body.appendChild(w); const close=()=>w.remove(), inp=w.querySelector('[data-vn]'); w.querySelectorAll('[data-cx]').forEach(b=>b.onclick=close); w.addEventListener('mousedown',e=>{ if(e.target===w) close(); });
      const ok=()=>{ const n=inp.value.trim(); if(!n){ inp.focus(); inp.classList.add('bad'); return; } const sh=w.querySelector('[data-vsh]'); close(); opt.done(n,sh?sh.checked:false); };
      w.querySelector('[data-vok]').onclick=ok; inp.onkeydown=e=>{ if(e.key==='Enter') ok(); if(e.key==='Escape') close(); }; setTimeout(()=>{ inp.focus(); inp.select(); },30); }
    const stagePill=r=>`<span class="ox-pill c-${r.cls}">${esc(r.stage)}</span>`;
    const dots=r=>{ const L=sup?r.mine:r.lines; return `<span class="ox-dots">${L.map(k=>`<i class="c-${k.st==='cancelled'?'x':k.who==='act'?'red':k.who==='done'?'green':'amber'}" title="${esc(k.l.name)} · ${k.st==='cancelled'?'Cancelled':k.who==='act'?'Action required':k.who==='done'?'Done':'Waiting'}"></i>`).join('')}</span>`; };
    const progSub=r=>{ const n=r.act.length; if(!n) return ''; if(r.nDel===n) return 'All delivered'; if(r.nDisp) return `${r.nDisp} of ${n} dispatched`; const a=(sup?r.mine:r.act).filter(k=>k.who==='act').length; return a?`${a} need${a===1?'s':''} action`:`${n} item${n>1?'s':''}`; };
    const delivCell=r=>{ if(r.stage==='Cancelled') return '<span class="ox-mut">—</span>'; if(r.stage==='Delivered') return `<span class="ox-ok">${ic(I.check,13)}Delivered</span>`; const d=r.last; if(!d) return (r.asap?'<b class="ox-d">ASAP</b>':'<span class="ox-mut">—</span>')+(dist&&(r.crit||r.express)?`<span class="ox-dchips">${r.crit?'<span class="ox-nf">No-fail</span>':''}${r.express?'<span class="ox-xp">Express</span>':''}</span>`:'');
      return `<b class="ox-d${r.overdue?' over':r.soon?' soon':''}">${fD(d)}</b>${r.first&&+r.first!==+d?`<small>from ${fDs(r.first)}</small>`:''}${r.overdue?'<small class="over">Overdue</small>':''}${dist&&(r.crit||r.express)?`<span class="ox-dchips">${r.crit?'<span class="ox-nf">No-fail</span>':''}${r.express?'<span class="ox-xp">Express</span>':''}</span>`:''}`; };
    const payCell=r=>r.pay[0]==='—'?'<span class="ox-mut">—</span>':`<span class="ox-pay c-${r.pay[1]}">${esc(r.pay[0])}</span>${r.pay[2]?`<small>${esc(r.pay[2])}</small>`:''}`;
    const socialCell=r=>{ if(window.MSOSOC&&MSOSOC.heroHTML) return `<span class="ox-social ox-socb">${MSOSOC.heroHTML(r.o,sup?[me]:r.sups)}</span>`; const fl=dist&&r.fl.level?`<span class="ox-ic flag l-${r.fl.level}" title="Flagged">${ic(I.flag,15)}</span>`:dist?`<span class="ox-ic" title="Not flagged">${ic(I.flag,15)}</span>`:''; return `<span class="ox-social">${fl}<span class="ox-ic${r.cm?' has':''}" title="${r.cm} comment${r.cm===1?'':'s'}"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14a2 2 0 0 1-2 2H8l-4 4V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2z"/></svg>${r.cm?`<b>${r.cm}</b>`:''}</span></span>`; };
    const cell={sel:r=>`<td class="ox-selc"><span class="ox-chk${S.sel.includes(r.o.id)?' on':''}" data-sel="${esc(r.o.id)}" role="checkbox" aria-checked="${S.sel.includes(r.o.id)}" aria-label="Select ${esc(r.o.ref)}">${ic(I.check,12)}</span></td>`,
      chev:r=>`<td class="ox-chevc"><button type="button" class="ox-chev${S.all||S.exp.includes(r.o.id)?' on':''}" data-exp="${esc(r.o.id)}" aria-label="Show products">${ic(I.chev,14)}</button></td>`,
      // supplier: the distributor who sent the order and their person on it, as the distributor sees the customer (Dec 2026)
      dcust:r=>{ const d=r.o.distributor||'Mojo Promotions', p=dPerson(r.o); return `<td><span class="ox-by">${logo(d)}<span><b>${esc(d)}</b>${p?`<small class="ox-lk ox-lkt" data-operson="${esc(p)}" data-oporg="${esc(d)}" role="button" tabindex="0">${esc(p)}</small>`:''}</span></span></td>`; },
      cust:r=>`<td><span class="ox-cust ox-lk" data-ocust="${esc(r.o.customer||r.cust)}" role="button" tabindex="0" title="View ${esc(r.cust)}">${logo(r.cust)}<b>${esc(r.cust)}</b></span></td>`,
      ref:r=>`<td><b class="ox-ref"><a class="ox-reflk" href="#order=${esc(r.o.id)}" title="Open order ${esc(r.o.ref)}">${esc(r.o.ref)}</a>${r.o.onBehalf&&!sup?`<span title="Placed by ${esc(r.o.placedBy||'')} (${esc(r.o.onBehalf.org||'Mojo Promotions')}) for ${esc(r.o.onBehalf.customerName||'the customer')}" style="margin-left:6px;font-size:10px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;padding:1px 6px;border-radius:999px;background:var(--paper-2,#f1f2f7);color:var(--ink-3,#4a4f63);vertical-align:1px">By ${esc(r.o.onBehalf.org||'Mojo Promotions')}</span>`:''}${r.o.sampleOrder?`<span style="margin-left:4px;font-size:10px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;padding:1px 6px;border-radius:999px;background:#eef0ff;color:var(--periwinkle-deep,#4b4fb8);vertical-align:1px">Sample</span>`:''}${dist&&window.MSVIA?(ro=>ro.n?`<span class="ox-viaic" title="Via us · ${ro.n} of ${ro.of} item${ro.of===1?'':'s'}">${ic(I.truck||'<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="1.6"/><circle cx="17" cy="17" r="1.6"/>',14)}</span>`:'')(routeOf(r)):''}</b><small>${sup?esc(r.myPO||''):r.o.po?'PO '+esc(r.o.po):''}</small></td>`,
      proj:r=>{ const P=[...new Set([r.o.project,...(r.o.lines||[]).map(l=>l.project)].filter(Boolean))]; if(!P.length) return '<td class="ox-proj"><span class="ox-mut">—</span></td>'; const url=p=>/autumn giveaways/i.test(p)?'Merchsmith Project - Autumn Giveaways.html':'Merchsmith Distributor Projects.html?q='+encodeURIComponent(p);
        return `<td class="ox-proj"><a class="ox-plk" href="${esc(url(P[0]))}" title="Open ${esc(P[0])}">${esc(P[0])}</a>${window.MSPREF&&MSPREF.of(P[0])?'<br>'+MSPREF.tag(P[0]):''}${P.length>1?` <span class="ox-pmore" title="${esc(P.join('\n'))}">+${P.length-1} more</span>`:''}</td>`; },
      team:r=>{ const P=[...r.team.dist.map(u=>Object.assign({},u,{side:'d'})),...r.team.cust.map(u=>Object.assign({},u,{side:'c'}))]; if(!P.length) return '<td><span class="ox-mut">—</span></td>';
        return `<td><span class="ox-team" title="${esc(P.map(u=>u.n+(u.prole?' · '+u.prole:'')).join('\n'))}">${P.slice(0,4).map(u=>`<span class="ox-tm ${u.side} ox-lk" data-operson="${esc(u.n)}" data-opem="${esc(u.email||'')}" data-oporg="${esc(u.side==='d'?'Mojo Promotions':r.cust)}" role="button" tabindex="0" title="${esc(u.n)}">${av(u.n,26)}</span>`).join('')}${P.length>4?`<span class="ox-tm more">+${P.length-4}</span>`:''}</span></td>`; },
      placed:r=>sup?`<td><span class="ox-by">${sup||!r.o.placedBy?'':`<span class="ox-lk" data-operson="${esc(r.o.placedBy)}" data-oporg="${esc(r.cust)}" role="button" tabindex="0" title="${esc(r.o.placedBy)}">${av(r.o.placedBy,24)}</span>`}<span><b>${fD(r.placed)}</b>${sup||!r.o.placedBy?'':`<small class="ox-lk ox-lkt" data-operson="${esc(r.o.placedBy)}" data-oporg="${esc(r.cust)}" role="button" tabindex="0">${esc(r.o.placedBy)}</small>`}</span></span></td>`:(()=>{ const P=[...r.team.dist.map(u=>Object.assign({},u,{side:'d'})),...r.team.cust.map(u=>Object.assign({},u,{side:'c'}))];
        return `<td class="ox-pt">${P.length?`<span class="ox-team" title="${esc(P.map(u=>u.n+(u.prole?' · '+u.prole:'')).join('\n'))}">${P.slice(0,4).map(u=>`<span class="ox-tm ${u.side} ox-lk" data-operson="${esc(u.n)}" data-opem="${esc(u.email||'')}" data-oporg="${esc(u.side==='d'?'Mojo Promotions':r.cust)}" role="button" tabindex="0" title="${esc(u.n)}">${av(u.n,26)}</span>`).join('')}${P.length>4?`<span class="ox-tm more">+${P.length-4}</span>`:''}</span>`:''}<small class="ox-ptd"><b>${fD(r.placed)}</b>${r.o.placedBy?` · <span class="ox-lk ox-lkt" data-operson="${esc(r.o.placedBy)}" data-oporg="${esc(r.cust)}" role="button" tabindex="0">${esc(r.o.placedBy)}</span>`:''}</small></td>`; })(),
      items:r=>`<td class="num">${(sup?r.mine:r.act).length}${r.cxN&&!sup?`<small class="over">${r.cxN} cancelled</small>`:''}</td>`,
      value:r=>`<td class="num ox-valc"><b>${sup&&!r.myCost&&r.mine.some(k=>k.blankOnly)?'See PO':gbp(sup?r.myCost:r.total)}</b>${!sup&&r.credits?`<small>was ${gbp(r.gross0)}</small>`:''}<small>${(sup?r.mine:r.act).length} item${(sup?r.mine:r.act).length===1?'':'s'}${r.cxN&&!sup?` · <span class="over">${r.cxN} cancelled</span>`:''}</small>${dist&&canMargin()&&r.stage!=='Cancelled'?`<span class="ox-pchip" title="Profit">${gbp0(r.profit)} profit</span>`:''}</td>`,
      profit:r=>`<td class="num ox-profit">${r.stage==='Cancelled'?'<span class="ox-mut">—</span>':gbp0(r.profit)}</td>`,
      stage:r=>`<td><div class="ox-prog">${stagePill(r)}<span class="ox-progr">${dots(r)}<small>${esc(progSub(r))}</small></span></div></td>`,
      deliv:r=>`<td class="ox-delc">${delivCell(r)}</td>`,
      // customer: what they need to do on this order (approve, reconfirm a change, pay), with a button straight to it
      cact:r=>{ const o=r.o, rev=r.act.filter(k=>k.who==='act'), due=/^Payment due/.test(r.pay[0]);
        const A=o.status==='approval'&&r.open?['Approve this order','Waiting for your approval before it goes ahead','Review','#order='+o.id]
          :rev.length?['Reconfirm a change',rev.length+' product'+(rev.length>1?'s':'')+' changed since you ordered','Review','#order='+o.id+'&item='+rev[0].i]
          :due&&r.open?[r.pay[1]==='red'?'Payment overdue':'Payment due',(r.pay[2]||'')+'','Pay now','Merchsmith Pay.html']:null;
        if(!A) return `<td class="ox-nxc"><span class="ox-mut">${r.stage==='Delivered'||r.stage==='Cancelled'?'—':'Nothing needed'}</span></td>`;
        return `<td class="ox-nxc"><div class="ox-nx ${r.pay[1]==='red'&&A[2]==='Pay now'?'red':'amber'}"><span class="ox-nxt"><b>${esc(A[0])}</b><small>${esc(A[1])}</small></span><a class="ox-nxb go" href="${esc(A[3])}">${esc(A[2])}</a></div></td>`; },
      next:r=>{ const n=r.nx; if(!n) return `<td class="ox-nxc"><span class="ox-mut">${r.stage==='Delivered'?'Nothing to do':'—'}</span></td>`;
        const ours=n.tier<=1, tone=n.tier===0||(n.late&&n.tier<=2)?'late':ours?'act':n.tier>=5?'calm':'wait', A=n.age, at=A==null?'':A===0?'today':A===1?'1 day':A+' days';
        const what=n.k?n.k.l.name+(n.same?` +${n.same} more`:''):n.a==='pay'?(n.payTxt||r.pay[2]||''):'Whole order';
        const when=n.chased!=null?(n.chased===0?'Chased today':'Chased '+(n.chased===1?'yesterday':n.chased+' days ago')):n.left!=null&&n.left<0?(-n.left)+' day'+(n.left===-1?'':'s')+' past the deliver-by date':n.left!=null&&n.tier<=3?'Deliver by in '+n.left+' day'+(n.left===1?'':'s'):!at?'':!n.a?(A===0?'Dispatched today':'Dispatched '+at+' ago'):ours?(A===0?'New today':'Waiting '+at):(A===0?'Since today':at+' so far');
        return `<td class="ox-nxc"><div class="ox-nx ${tone}"><span class="ox-nxt"><b>${esc(n.t)}</b><small>${esc(what)}${when?' · '+esc(when):''}${n.late&&n.tier<=2?` · <em class="ox-late">${n.a==='pay'?'overdue':'late'}</em>`:''}</small>${n.more?`<small class="ox-nxm">+${n.more} more to do</small>`:''}</span>${n.a&&NXV[n.a]?`<button type="button" class="ox-nxb${ours?' go':''}" data-nx="${esc(r.o.id)}">${esc(NXV[n.a])}</button>`:''}</div></td>`; },
      sups:r=>`<td><span class="ox-sups">${r.sups.slice(0,3).map(supTile).join('')}${r.sups.length>3?`<span class="ox-sup more">+${r.sups.length-3}</span>`:''}</span></td>`,
      pay:r=>`<td class="ox-payc">${payCell(r)}</td>`,
      social:r=>`<td>${socialCell(r)}${r.lastAct?`<small class="ox-lastu">Updated ${esc(ago(r.lastAct))}</small>`:''}</td>`,
      last:r=>`<td class="ox-last">${esc(ago(r.lastAct))}</td>`};
    // expanded product rows: same room + information as the Projects table's product rows
    const SPEC=J('ms-pm-spec',{});
    const STL={received:'Order received',sent:sup?'New order':'Checked & sent',ack:'Acknowledged',proof:sup?'Proof sent':'Proof received',confirmed:'Proof approved',ok:'Proof approved',prod:'In production',tous:'To us',atus:'At our warehouse',dispatch:'Dispatched',delivered:'Delivered',revision:'Revision',cancelled:'Cancelled'};
    const STC=s=>s==='delivered'?'green':s==='dispatch'||s==='tous'?'sky':s==='atus'?'amber':s==='prod'?'violet':s==='revision'?'amber':s==='cancelled'?'red':'peri';
    const tidy=v=>String(v||'').replace(/^asap$/i,'ASAP').replace(/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\./,'$1').replace(/\b(\d{1,2})(st|nd|rd|th)\b/,'$1');
    const SUBH=[['Product'],['Progress'],...(cust?[]:[['Supplier date']]),...(sup?[]:[[cust?'Delivery':'Customer date']]),['Price','r'],...(dist?[['Suppliers']]:[]),['']];
    const subCols=(sup?'380px minmax(440px,1fr) 170px 150px':cust?'380px minmax(440px,1fr) 170px 150px':'380px minmax(440px,1fr) 170px 170px 170px 130px')+' 96px';   // Progress takes any spare width (its steps stretch)   // product sized for a thumbnail + a two-line name; progress fits 8 half-width steps
    const sub=r=>{ (r.lines||[]).forEach(k=>{ k.oid=r.o.id; }); const L0=sup?r.mine:r.lines, L=filtering()?L0.filter(lineMatch):L0, hid=L0.length-L.length;
      return `<tr class="ox-subtr"><td colspan="${COLS.length}"><div class="ox-subs" style="--oxc:${subCols}"><div class="ox-subh">${SUBH.map(h=>`<span${h[1]?' class="r"':''}>${h[0]}</span>`).join('')}</div>${L.map(k=>{ const l=k.l, y=(l.spec||SPEC[l.name]||{}).supply||{}, st=k.st, qty=l.qty||0, unit=sup?costOf(l):(l.unit||0), tot=qty*unit, cost=qty*costOf(l);
          const idx=st==='cancelled'?-1:(FIDX[st]??0), dot=st==='cancelled'?'x':k.who==='act'?'red':k.who==='done'?'green':'amber';
          const wdN=(a,b)=>{ if(!a||!b) return null; const d=new Date(a); d.setHours(0,0,0,0); const e=new Date(b); e.setHours(0,0,0,0); if(e<=d) return 0; let n=0; while(d<e){ d.setDate(d.getDate()+1); if(d.getDay()%6) n++; } return n; };
          // agreed dates (captured when the order was placed) vs current dates (changed on the order) · LT chips stay fixed at the agreed lead time
          const LD=(k.L&&k.L.dates)||{}, isoD=v=>v?new Date(String(v).length<=10?v+'T00:00':v):null;
          const origSup=isoD(y.supISO)||pDate(y.supDisplay,r.placed), origCus=isoD(y.cusISO)||pDate(y.cusDisplay||l.deliveryDate,r.placed);
          const curSup=LD.sup?pDate(LD.sup,r.placed):origSup, curCus=LD.cus?pDate(LD.cus,r.placed):origCus;
          const LTs=y.supLead!=null?y.supLead:wdN(r.placed,origSup), LTc=y.custLead!=null?y.custLead:wdN(r.placed,origCus);
          const sgn=(a,b)=>!a||!b?null:(b>=a?wdN(a,b):-wdN(b,a)), fmtD=d=>d?d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}).replace(',',''):'';
          const vS=LD.sup&&origSup?sgn(origSup,curSup):null, vC=LD.cus&&origCus?sgn(origCus,curCus):null, buf=curSup&&curCus?sgn(curSup,curCus):null;
          const vChip=(v,o,c,who,lt)=>!v?'':`<span class="ox-lv ${v<0?'g':who==='sup'&&!(curCus&&c>curCus)?'a':'r'}" title="${who==='sup'?'Supplier':'Customer'}: agreed ${lt!=null?lt+' working days ':''}(${fmtD(o)}), now ${fmtD(c)}, ${Math.abs(v)} working day${Math.abs(v)===1?'':'s'} ${v>0?'later':'earlier'}${who==='sup'&&v>0&&curCus&&c>curCus?' · now after the customer date':''}">${v>0?'+':'−'}${Math.abs(v)}d</span>`;
          const bufChip=buf==null?'':`<span class="ox-buf ${buf<=0?'r':buf===1?'a':''}" title="${buf<0?'Supplier date is '+Math.abs(buf)+' working day'+(buf===-1?'':'s')+' after the customer date':'Buffer: '+buf+' working day'+(buf===1?'':'s')+' between the supplier date and the customer date'}">${buf===0?'No buffer':buf<0?'−'+Math.abs(buf)+'d buffer':buf+'d buffer'}</span>`;
          const supD=tidy(LD.sup||y.supDisplay||''), cusD=tidy((k.L&&k.L.dates&&k.L.dates.cus)||y.cusDisplay||l.deliveryDate||'ASAP'), agreed=(y.agreedWith||[]).join(', ');
          const two=k.two&&!cust, li=k.i!=null?k.i:l.i!=null?l.i:(r.o.lines||[]).indexOf(l);
          return `<div class="ox-sub">
            <span class="ox-sp"><a class="ox-th" href="#order=${esc(r.o.id)}&item=${li}" title="Open ${esc(l.name)} in the order"><img src="${esc(l.visual||('assets/products/'+(IMGFIX[l.img]||l.img||'clothing')+'.png'))}" alt="" loading="lazy" onerror="this.onerror=null;this.src='assets/products/clothing.png'"></a><span class="ox-sn"><b><a class="ox-snl" href="#order=${esc(r.o.id)}&item=${li}">${esc(l.name)}</a>${l.kind==='sample'?`<em class="ox-smp${isUS(l)?' un':''}">${isUS(l)?'Unbranded sample':'Branded sample'}</em>`:''}${!cust&&k.via?`<em class="ox-via" title="Via us · ${esc(k.hub?k.hub.name+' · '+(k.hub.lines||[]).join(', '):'')}">Via us</em>`:''}</b><small>${cust?esc(l.kind==='sample'?'':(l.branding||'')):two?`<span class="ox-lk ox-lkt" data-osupp="${esc(k.two.blank)}" role="button" tabindex="0">${esc(k.two.blank)}</span> → <span class="ox-lk ox-lkt" data-osupp="${esc(k.two.brand)}" role="button" tabindex="0">${esc(k.two.brand)}</span>`:`<span class="ox-lk ox-lkt" data-osupp="${esc(k.sup)}" role="button" tabindex="0">${esc(k.sup)}</span>`}</small>${(l.colours||[]).length?`<small class="ox-scol">${(l.colours||[]).slice(0,3).map(c=>{ c=typeof c==='string'?{name:c}:c; const nm=c.name||c.c||c.colour||c.label||''; const HX={black:'#1e1e1e',white:'#fff',navy:'#1f2b4d',grey:'#9aa0a6',gray:'#9aa0a6',natural:'#e9dfc9',red:'#c62828',blue:'#1f5fbf',green:'#2e7d32',pink:'#f48fb1',yellow:'#f2c230',orange:'#ef6c00',purple:'#6a3fa0',brown:'#6d4c41',terracotta:'#c8643b',silver:'#c0c0c0'}; const hx=c.hex||HX[String(nm).toLowerCase().split(/\s+/).pop()]||HX[String(nm).toLowerCase()]||'#ccc'; return `<i style="background:${esc(hx)}"></i>${esc(nm)}${c.qty?' '+c.qty:''}${c.sizes?' <span class="ox-szs">('+Object.entries(c.sizes).map(([a,q])=>esc(a)+' '+q).join(', ')+')</span>':''}`; }).join(' · ')}</small>`:''}</span></span>
            ${cust?custProg(k,r,st,dot,li):''}<span class="ox-sprog"${cust?' hidden':''}><span class="ox-steptip" aria-live="polite"></span><span class="ox-steps">${FL.map((s,j)=>{ const ts=(k.L&&k.L.t&&k.L.t[s])||(s==='received'?r.o.placed:null), dn=idx>=0&&j<=idx&&ts; const tip=(SLBL[s]||s)+' · '+(idx<0?'Cancelled':j<idx||(j===idx&&s==='delivered')?(dn?fDT(ts):'Done'):j===idx?(dn?'Since '+fDT(ts):'In progress'):'Not yet'); return `<i class="${idx<0?'x':j<idx?'done':j===idx?(dot==='red'?'act':'cur'):''}" data-oxtip="${esc(tip)}" aria-label="${esc(tip)}"></i>`; }).join('')}</span><small><i class="ox-sdot c-${dot}"></i>${esc(STL[st]||st)}${k.probs?` · <b class="over">${k.probs} problem${k.probs>1?'s':''}</b>`:''}</small>${(t2=>{ if(!t2) return ''; const da=dist?lineDo(k):null; return da?`<a class="ox-pnext ox-pact" href="#order=${esc(r.o.id)}&item=${li}${da==='open'?'':'&do='+da}" title="Go to this action">${t2} →</a>`:`<small class="ox-sstx ox-pnext">${t2}</small>`; })(stDetail(k))}</span>
            ${cust?'':`<span class="ox-sdt"><span class="ox-dl sup"><em>Sup</em><b>${esc(supD||'Not agreed')}</b></span>${dist&&(LTs!=null||vS)?`<span class="ox-ltl"><span class="ox-lt sup" title="Supplier lead time agreed: ${LTs} working days">LT ${LTs}d</span>${vChip(vS,origSup,curSup,'sup',LTs)}</span>`:''}${agreed&&!sup?`<small>Agreed with <span class="ox-lk ox-lkt" data-operson="${esc(agreed)}" data-oporg="${esc(k.sup||'')}" role="button" tabindex="0">${esc(agreed)}</span></small>`:''}</span>`}
            ${sup?'':`<span class="ox-sdt"><span class="ox-dl cus"><em>${cust?'Due':'Cus'}</em><b>${esc(cusD)}</b></span>${cust?'':`<span class="ox-ltl">${dist&&LTc!=null?`<span class="ox-lt cus" title="Customer lead time agreed: ${LTc} working days">LT ${LTc}d</span>`:''}${dist?vChip(vC,origCus,curCus,'cus',LTc)+bufChip:''}${y.nofail?'<span class="ox-nf">No-fail</span>':'<span class="ox-std">Standard</span>'}${y.express?'<span class="ox-xp" title="Express: sooner than the usual lead time">Express</span>':''}</span>`}</span>`}
            <span class="ox-spr"><b>${gbp(tot)}</b><small>${qty.toLocaleString('en-GB')} × ${gbp(unit)}</small>${dist?`<span class="ox-pm"><em>Cost ${gbp0(cost)}</em><em class="p">Profit ${gbp0(tot-cost)}</em></span>`:''}</span>
            ${dist?`<span class="ox-ssup"><span class="ox-sups">${(k.two?[k.two.blank,k.two.brand]:[k.sup||l.sup||l.supplier]).filter(Boolean).map(supTile).join('')}</span></span>`:''}
            <span class="ox-stool">${window.MSOSOC?MSOSOC.lineHTML(r.o,li,l.name,k.sup||l.sup||''):''}</span></div>`; }).join('')}${hid?`<div class="ox-subhid">${hid} other product${hid>1?'s':''} in this order ${hid>1?'are':'is'} hidden by your filters · <button type="button" class="ox-lk ox-lkt" data-clrpf>Show all</button></div>`:''}</div></td></tr>`; };

    /* ---------- bulk messages (distributor) ---------- */
    const waitFor=k=>{ const L=k.L||{}, st=k.st;
      if(st==='sent') return L.reOA?'revised acknowledgement for the new delivery address':'order acknowledgement';
      if(st==='ack') return L.oa&&L.oa.mismatch?'corrected acknowledgement':L.oa&&!L.oa.checked?null:isUS(k.l)?'dispatch and tracking for the sample':'proof';
      if(st==='proof') return L.pf&&L.pf.checked?'confirmation that production has started':null;
      if(st==='confirmed') return 'acknowledgement of the approved proof';
      if(st==='prod') return k.via?((L.via||{}).inTrk?null:'tracking for the delivery to us'):(L.tracking?null:'dispatch date and tracking');
      return null; };
    const needBy=k=>tidy((k.L&&k.L.dates&&k.L.dates.cus)||((k.l.spec||SPEC[k.l.name]||{}).supply||{}).cusDisplay||k.l.deliveryDate||'')||'ASAP';
    const poOf=(r,k)=>(r.x.lpo&&r.x.lpo[k.i]&&r.x.lpo[k.i].no)||String(r.o.ref).replace('MS-','PO-')+'-'+String(k.i+1).padStart(2,'0');
    const viaTxt=v=>v==='chat'?'chat':'email', firstN=n=>String(n||'').trim().split(/\s+/)[0]||'there';
    // who the emails go to: suppliers as on the order page (assigned contact per product, else the supplier's order contact); customers from their organisation
    const D0=()=>window.ORG_DATA||{}, slugE=n=>String(n||'').toLowerCase().replace(/[^a-z ]/g,'').trim().replace(/\s+/g,'.');
    const meP=()=>{ const n=meN(), u=(D0().mojoTeams||[]).flatMap(t=>t.users||[]).find(x=>x.n===n); return {n,email:(u&&u.email)||slugE(n)+'@mojopromotions.co.uk'}; };
    function supList(sp){ const a=J('ms-sup-contacts',{}); if(a&&a[sp]&&a[sp].length) return a[sp];
      const slug=String(sp||'supplier').toLowerCase().replace(/[^a-z0-9]+/g,''), dm=slug+'.co.uk', O=(D0().suppliers||[]).find(q=>q.name===sp), main=O&&O.contactName;
      const first=['Tom','Priya','Sam','Aisha','Ben','Hannah'][slug.length%6], last=['Reed','Shah','Carter','Khan','Walsh','Moore'][slug.charCodeAt(0)%6];
      return [{n:main||first+' '+last,role:'Account manager',email:(O&&O.contactEmail)||first.toLowerCase()+'@'+dm},{n:'Samples desk',role:'Samples',email:'samples@'+dm},{n:'Sales team',role:'Sales',email:'sales@'+dm}]; }
    const supTo=(name,sp)=>{ const A=(J('ms-pm-supcontact',{})[name]||{})[sp]; if(A&&A.email) return A; const m=J('ms-sup-order-default',{}), L=supList(sp); return L.find(c=>c.email===m[sp])||L.find(c=>/account|sales/i.test(c.role||''))||L[0]; };
    const custOrg=(cid,name)=>(D0().customers||[]).find(c=>c.id===cid)||(D0().customers||[]).find(c=>c.name===name)||null;
    const custUsers=(cid,name)=>{ const c=custOrg(cid,name); return c?(c.teams||[]).flatMap(t=>t.users||[]).filter(u=>u.email&&u.status!=='deactivated'):[]; };
    const custPerson=(cid,cname,n)=>{ const U=custUsers(cid,cname), u=U.find(x=>x.n===n), dom=(U.find(x=>/@/.test(x.email))||{email:'@'+String(cname||cid||'customer').toLowerCase().replace(/[^a-z0-9]+/g,'')+'.co.uk'}).email.split('@')[1];
      return {n:n||cname,email:(u&&u.email)||slugE(n||'accounts')+'@'+dom,u}; };
    const amSug=cid=>{ const a=window.MSAM&&MSAM.get?MSAM.get(cid):null; return a&&a.email&&a.n!==meN()?[{n:a.n,email:a.email,why:'Account manager'}]:[]; };
    const viaLog=(g,v)=>v==='chat'?'chat':'email to '+emailsIn(g.to).join(', ')+(emailsIn(g.cc).length?' (cc '+emailsIn(g.cc).join(', ')+')':'');
    function chaseSup(rs){ const G={}, skip=[], who=meN();
      rs.forEach(r=>{ let n=0; r.act.forEach(k=>{ const w=waitFor(k); if(!w) return; n++; (G[k.sup]=G[k.sup]||[]).push({r,k,w}); });
        if(!n) skip.push(r.o.ref+' · '+(/Delivered|Cancelled/.test(r.stage)?r.stage.toLowerCase():'nothing waiting on a supplier')); });
      compose({title:'Chase suppliers',from:meP(),intro:'One message per supplier, listing everything they owe you on the selected orders. Check and edit before sending.',empty:'None of the selected orders is waiting on a supplier.',skipped:skip,
        groups:Object.entries(G).map(([sp,L])=>{ const to=[...new Map(L.map(z=>supTo(z.k.l.name,sp)).filter(Boolean).map(c=>[c.email,c])).values()], pos=L.map(z=>poOf(z.r,z.k));
          return {sp,title:sp,L,sub:L.length+' product'+(L.length>1?'s':'')+' · '+[...new Set(L.map(z=>z.r.o.ref))].join(', '),
          em:{to,cc:[],sug:supList(sp).filter(c=>!to.some(t=>t.email===c.email)).map(c=>({n:c.n,email:c.email,why:c.role||''})),subject:'Update needed · '+(pos.length<=2?pos.join(', '):pos.length+' purchase orders')},
          ctx:{first:firstN((to[0]||{}).n),company:sp,project:L[0].r.o.project||'',neededBy:needBy(L[0].k)},
          text:`Hi ${sp} team,\n\nCould you give us an update on the following?\n\n${L.map(z=>`• ${poOf(z.r,z.k)} · ${z.k.l.name} · waiting for your ${z.w} · needed ${needBy(z.k)==='ASAP'?'ASAP':'for '+needBy(z.k)}`).join('\n')}\n\nThanks,\n${who}`}; }),
        send:(Gs,via)=>{ Gs.forEach(g=>{ const ids=[...new Set(g.L.map(z=>z.r.o.id))];
            ids.forEach(id=>{ const Z=g.L.filter(z=>z.r.o.id===id); if(via==='chat') postCmt(id,'supplier:'+g.sp,g.text,who); logOrder(Z[0].r.o,'Chased '+g.sp+' about '+Z.map(z=>z.k.l.name).join(', ')+' by '+viaLog(g,via),who,Z.map(z=>z.k.i)); });
            if(via==='chat') notify('supplier','Mojo Promotions chased '+g.L.length+' item'+(g.L.length>1?'s':''),g.text,'Merchsmith Orders.html#order='+ids[0]); }); re(); },
        done:(Gs,via)=>'Chased '+Gs.length+' supplier'+(Gs.length>1?'s':'')+' by '+viaTxt(via)}); }
    const CST={received:'being checked',sent:'being checked',ack:'being checked',proof:'being checked',confirmed:'approved, waiting to start production',ok:'approved, waiting to start production',revision:'waiting for you to reconfirm a change',prod:'in production',tous:'in production',atus:'in production',dispatch:'dispatched',delivered:'delivered'};
    function custUpdate(rs,remind){ const G={}, who=meN();
      rs.forEach(r=>{ const key=(r.o.customer||r.cust)+'|'+(r.o.placedBy||''); (G[key]=G[key]||{name:r.cust,to:r.o.placedBy||'',L:[]}).L.push(r); });
      const line=r=>{ const c=sum(r.o,'customer',me), lst=r.act.filter(k=>!remind||k.st==='revision'||r.o.status==='approval');
        return `• ${r.o.ref}${r.o.project?' ('+r.o.project+')':''} · ${c.stage}${r.last&&!/Delivered|Cancelled/.test(r.stage)?' · delivery by '+fD(r.last):''}${lst.length&&(lst.length>1||remind)?'\n'+lst.map(k=>`   – ${k.l.name}: ${CST[k.st]||k.st}`).join('\n'):''}`; };
      compose({title:remind?'Remind the customer':'Send customer update',from:meP(),intro:remind?'A reminder to approve or reconfirm, one message per customer contact. Check and edit before sending.':'One message per customer contact, covering the selected orders they placed. Check and edit before sending.',empty:'',skipped:[],
        groups:Object.values(G).map(g=>{ const cid=g.L[0].o.customer||'', pp=custPerson(cid,g.name,g.to), refs=g.L.map(r=>r.o.ref);
          return {title:(g.to?g.to+' · ':'')+g.name,g,sub:refs.join(', '),
          em:{to:[{n:pp.n,email:pp.email}],cc:[],sug:amSug(cid).concat(custUsers(cid,g.name).filter(u=>u.n!==g.to).slice(0,4).map(u=>({n:u.n,email:u.email,why:u.title||u.role||''}))),subject:(remind?'Action needed on your order':'Update on your order')+(refs.length>1?'s ':' ')+(refs.length<=3?refs.join(', '):'')},
          ctx:{first:firstN(g.to),company:g.name,project:g.L[0].o.project||'',neededBy:g.L[0].last?fD(g.L[0].last):''},
          text:`Hi ${firstN(g.to)},\n\n${remind?'A quick reminder that we need you to approve or reconfirm the following before we can carry on:':'Here’s an update on your order'+(g.L.length>1?'s':'')+' with us:'}\n\n${g.L.map(line).join('\n')}\n\n${remind?'You can do this from the order in Merchsmith.':'Any questions, just reply here.'}\n\nThanks,\n${who}`}; }),
        send:(Gs,via)=>{ Gs.forEach(g=>g.g.L.forEach(r=>{ if(via==='chat'){ postCmt(r.o.id,'customer',g.text,who); notify('customer',who+' sent '+(remind?'a reminder':'an update')+' on '+r.o.ref,g.text,'Merchsmith Orders.html#order='+r.o.id); }
            logOrder(r.o,(remind?'Reminder':'Update')+' sent to '+(g.g.to||g.g.name)+' by '+viaLog(g,via),who); })); re(); },
        done:(Gs,via)=>(remind?'Reminder':'Update')+' sent to '+Gs.length+' customer'+(Gs.length>1?'s':'')+' by '+viaTxt(via)}); }
    function chasePay(rs){ const G={}, who=meN(), ids=rs.map(r=>r.o.id), skip=[];
      // one reminder per customer contact (the person who placed the orders), for the unpaid documents on those orders
      rs.forEach(r=>{ const cid=r.o.customer||'citrix', key=cid+'|'+(r.o.placedBy||''); const g=G[key]=G[key]||{cid,name:r.cust,to:r.o.placedBy||'',ids:[],docs:[]}; g.ids.push(r.o.id); });
      Object.values(G).forEach(g=>{ g.docs=window.MSPAY?MSPAY.outstanding(g.cid).filter(d=>g.ids.includes(d.orderId)):[]; });
      rs.forEach(r=>{ if(!Object.values(G).some(g=>g.docs.some(d=>d.orderId===r.o.id))) skip.push(r.o.ref+' · nothing to pay'); });
      const dl=d=>`• ${d.label} ${d.doc} · order ${d.ref} · ${gbp(d.balance)}${d.paid?' (of '+gbp(d.gross)+')':''}${d.status==='overdue'?' · overdue since '+fD(new Date(d.due)):d.due?' · due '+fD(new Date(d.due)):' · due now'}`;
      compose({title:'Chase payment',from:meP(),intro:'One reminder per customer contact for the unpaid pro formas and invoices on the selected orders. Check and edit before sending.',empty:'Nothing is waiting to be paid on the selected orders.',skipped:skip,
        groups:Object.values(G).filter(g=>g.docs.length).map(g=>{ const tot=g.docs.reduce((a,d)=>a+d.balance,0), pp=custPerson(g.cid,g.name,g.to), U=custUsers(g.cid,g.name).filter(u=>u.n!==g.to), fin=U.filter(u=>/financ|account/i.test((u.role||'')+' '+(u.title||'')));
          return {title:(g.to?g.to+' · ':'')+g.name,g,sub:g.docs.length+' document'+(g.docs.length>1?'s':'')+' · '+gbp(tot),
          // the customer's finance people are copied in on payment reminders
          em:{to:[{n:pp.n,email:pp.email}],cc:fin.map(u=>({n:u.n,email:u.email})),sug:amSug(g.cid).concat(U.filter(u=>!fin.includes(u)).slice(0,4).map(u=>({n:u.n,email:u.email,why:u.title||u.role||''}))),subject:'Payment reminder · '+(g.docs.length<=2?g.docs.map(d=>d.doc).join(', '):g.name)},
          ctx:{first:firstN(g.to),company:g.name,project:'',neededBy:''},
          text:`Hi ${firstN(g.to)},\n\nA friendly reminder that ${g.docs.length>1?'these are':'this is'} still to be paid:\n\n${g.docs.map(dl).join('\n')}\n\n${g.docs.length>1?'Total '+gbp(tot)+'\n\n':''}You can pay online here: ${window.MSPAY?MSPAY.payUrl(g.cid):''}\n\nThanks,\n${who}`}; }),
        send:(Gs,via)=>{ Gs.forEach(g=>[...new Set(g.g.docs.map(d=>d.orderId))].forEach(id=>{ const r=rs.find(z=>z.o.id===id); if(!r) return; const D=g.g.docs.filter(d=>d.orderId===id);
            if(via==='chat'){ postCmt(id,'customer',g.text,who); notify('customer','Payment reminder from Mojo Promotions',g.text,'Merchsmith Orders.html#order='+id); }
            logOrder(r.o,'Payment reminder sent to '+(g.g.to||g.g.name)+' by '+viaLog(g,via)+' · '+D.map(d=>d.doc+' '+gbp(d.balance)).join(', '),who); })); re(); },
        done:(Gs,via)=>'Payment reminder sent to '+Gs.length+' customer'+(Gs.length>1?'s':'')+' by '+viaTxt(via)}); }
    function draw(){ saveS(S); setCols(); const L=rows(), DFb=sup?DSUP():'', base=DFb?all.filter(r=>(r.o.distributor||'Mojo Promotions')===DFb):all;
      const kpiHTML=KPIS.map(k=>{ const rs=base.filter(k[2]), v=k[4]?k[4](rs):rs.length; return `<button type="button" class="ox-kpi${S.kpi===k[0]?' on':''}${k[3]&&rs.length?' warn':''}" data-kpi="${k[0]}"><b>${v}</b><span>${k[1]}</span></button>`; }).join('');
      const PST=[['received','Order received'],['sent',sup?'New order':'Checked & sent'],['ack','Acknowledged'],['proof','Proof received'],['confirmed','Proof approved'],['revision','Revision'],['prod','In production'],...(dist?[['tous','To us'],['atus','At our warehouse']]:[]),['dispatch','Dispatched'],['delivered','Delivered'],['cancelled','Cancelled']].filter(p=>!(cust&&['sent','ack','proof'].includes(p[0])));
      const pstHTML=PST.map(p=>{ const n=base.filter(r=>(sup?r.mine:r.lines).some(k=>k.st===p[0]||(p[0]==='confirmed'&&k.st==='ok'))).length; return `<button type="button" class="fchip${S.pst===p[0]?' on':''}${n?'':' zero'}" data-pst="${p[0]}">${p[1]} <span class="n">${n}</span></button>`; }).join('');
      const smpLines=r=>(sup?r.mine:r.lines).filter(k=>k.l&&k.l.kind==='sample'), smpN=f=>base.filter(r=>smpLines(r).some(f)).length;
      const smpAny=base.some(r=>smpLines(r).length);
      const smpRow=dist&&smpAny?`</div><div class="frow ox-smprow"><span class="fgrp">Samples</span><button type="button" class="fchip${!S.smp&&!S.sst?' on':''}" data-smp="">All</button><button type="button" class="fchip${S.smp==='un'?' on':''}" data-smp="un">Unbranded <span class="n">${smpN(k=>isUS(k.l))}</span></button><button type="button" class="fchip${S.smp==='br'?' on':''}" data-smp="br">Branded <span class="n">${smpN(k=>!isUS(k.l))}</span></button><span class="ox-fsep"></span>${SMPST.map(([v,lb])=>{ const n=smpN(k=>smpSt(k)===v&&(!S.smp||(S.smp==='un'?isUS(k.l):!isUS(k.l)))); return `<button type="button" class="fchip${S.sst===v?' on':''}${n?'':' zero'}${v==='fb'&&n?' urg':''}" data-sst="${v}">${lb} <span class="n">${n}</span></button>`; }).join('')}`:'';
      const chipHTML=CHIPS.map(c=>`<button type="button" class="fchip${S.chip===c[0]?' on':''}${/^(flag|warn|actn)$/.test(c[0])?' urg fl-'+c[0]:''}" data-chip="${c[0]}">${/^(flag|warn|actn)$/.test(c[0])?ic(I.flag,13):''}${c[1]} <span class="n">${base.filter(c[2]).length}</span></button>`).join('');
      const sel=(id,lab,list,v)=>`<select class="fsel" data-f="${id}" aria-label="${lab}"><option value="">${lab}</option>${list.map(x=>`<option${x===v?' selected':''}>${esc(x)}</option>`).join('')}</select>`;
      const extraN=(S.pst?1:0)+(S.pay?1:0)+(S.route?1:0)+(S.dfrom||S.dto?1:0)+(S.dcrit?1:0)+(S.dexp?1:0);
      const any=(sup&&DSUP())||S.q||S.cust||S.proj||S.sup||S.pay||S.contact||S.pst||S.route||S.dfrom||S.dto||S.smp||S.sst||S.dcrit||S.dexp||S.kpi||S.chip!=='open';
      const DCL={crit:'Critical dates',std:'Standard dates'};
      const critRow=dist?`<div class="frow"><span class="fgrp">Delivery</span><button type="button" class="fchip${S.dcrit||S.dexp?'':' on'}" data-dcrit="">Any</button>${[['crit','No-fail dates',r=>r.crit],['std','Standard dates',r=>!r.crit]].map(([k,l,f])=>{ const n=base.filter(r=>r.open&&f(r)&&(!S.dexp||r.express)).length; return `<button type="button" class="fchip${k==='crit'?' urg':''}${S.dcrit===k?' on':''}${n?'':' zero'}" data-dcrit="${k}">${l} <span class="n">${n}</span></button>`; }).join('')}${(n=>`<button type="button" class="fchip${S.dexp?' on':''}${n?'':' zero'}" data-dexp title="Combine with No-fail or Standard">Express dates <span class="n">${n}</span></button>`)(base.filter(r=>r.open&&r.express&&(!S.dcrit||(S.dcrit==='crit'?r.crit:!r.crit))).length)}</div>`:'';
      const cur=S.view?vGet(S.view):null, mod=cur&&vMod(cur), mine=vMine(), team=vTeam();
      const vChip=(v,icn,title)=>{ const on=S.view===v.id; return `<button type="button" class="fchip ox-vw${on?' on':''}${on&&mod?' mod':''}" data-view="${esc(v.id)}"${title?` title="${esc(title)}"`:''}>${icn?ic(icn,13):''}${esc(v.name)}${on&&mod?'<span class="ox-vmod">edited</span>':''}</button>`; };
      const viewsHTML=`<div class="filterchips ox-views"><div class="frow"><span class="fgrp">Views</span><button type="button" class="fchip ox-vw${S.view?'':' on'}${!S.view&&any?' mod':''}" data-view="">All orders${!S.view&&any?'<span class="ox-vmod">filtered</span>':''}</button>${BUILT.map(v=>vChip(v)).join('')}${mine.length?'<span class="ox-fsep"></span>'+mine.map(v=>vChip(v,v.shared?I.team:I.star,v.shared?'Your view · shared with the team':'Your view')).join(''):''}${team.length?'<span class="ox-fsep"></span>'+team.map(v=>vChip(v,I.team,'Shared by '+v.owner)).join(''):''}
        <span class="ox-vacts">${cur&&!cur.builtin&&cur.owner===meN()&&mod?'<button type="button" class="ox-vbtn go" data-vsave="upd">Save changes</button>':''}${(!S.view&&any)||mod||!cur?`<button type="button" class="ox-vbtn" data-vsave="new">${ic(I.plus,13)}Save as view</button>`:''}${cur&&!cur.builtin&&(cur.owner===meN()||isAdm())?`<button type="button" class="ox-vbtn" data-vmenu aria-haspopup="menu">Manage view ▾</button>`:''}</span></div></div>`;
      const head=COLS.map(c=>c[0]==='sel'?`<th class="ox-selc"><span class="ox-chk${L.length&&L.every(r=>S.sel.includes(r.o.id))?' on':''}" data-selall role="checkbox" aria-label="Select all">${ic(I.check,12)}</span></th>`:c[0]==='chev'?'<th class="ox-chevc"></th>':`<th class="ox-h-${c[0]}${c[2]?' sortable':''}${c[3]?' num':''}${S.sort===c[2]?' on':''}"${c[2]?` data-sort="${c[2]}"`:''}>${c[1]}${S.sort===c[2]?`<span class="dir">${S.dir>0?'▲':'▼'}</span>`:''}</th>`).join('');
      const isOpen=r=>S.all||S.exp.includes(r.o.id);
      const body=L.length?L.map((r,i)=>`<tr class="ox-tr${isOpen(r)?' ox-open':''}${S.sel.includes(r.o.id)?' sel':''}${r.stage==='Cancelled'?' cx':''}${r.fl.level?' fl-'+r.fl.level:''}" data-open="${esc(r.o.id)}">${COLS.map(c=>cell[c[0]](r)).join('')}</tr>${isOpen(r)?sub(r):''}`).join('')
        :`<tr><td colspan="${COLS.length}"><div class="ox-empty">${ic(I.box,28)}<b>${all.length?'No orders match these filters':sup?'No orders for you yet':'No orders yet'}</b><span>${all.length?'Try clearing the filters or searching for something else.':sup?'Orders appear here once a distributor sends you a purchase order.':'Orders appear here once they’re placed from a project or the store.'}</span>${all.length&&any?'<button type="button" class="ox-link" data-clear>Clear filters</button>':''}</div></td></tr>`;
      const tv=L.reduce((a,r)=>a+(sup?r.myCost:r.total),0), tp=L.reduce((a,r)=>a+(r.stage==='Cancelled'?0:r.profit),0);
      root.querySelector('[data-oxbody]').innerHTML=`${viewsHTML}<div class="ox-kpis" style="grid-template-columns:repeat(${KPIS.length},minmax(0,1fr))">${kpiHTML}</div>
        <div class="filterchips"><div class="frow"><span class="fgrp">Orders</span>${chipHTML}<button type="button" class="fchip ftog" data-fexp>${S.fexp?'Hide filters':'More filters'}${extraN?` <span class="fbadge">${extraN}</span>`:''}<svg class="icn" viewBox="0 0 24 24" style="stroke:currentColor;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round"><path d="${S.fexp?'m6 15 6-6 6 6':'m6 9 6 6 6-6'}"/></svg></button>${S.fexp?smpRow:''}</div>
          ${S.fexp?`<div class="frow"><span class="fgrp">Products</span><button type="button" class="fchip${S.pst?'':' on'}" data-pst="">All</button>${pstHTML}${dist?[['pwarn','Warning',r=>pfl(r).includes('amber')],['pactn','Action needed',r=>pfl(r).includes('red')]].map(([k,l,f])=>{ const n=base.filter(f).length; return `<button type="button" class="fchip urg fl-${k}${S.pst===k?' on':''}${n?'':' zero'}" data-pst="${k}">${ic(I.flag,13)}${l} <span class="n">${n}</span></button>`; }).join(''):''}</div>${critRow}${sup?'':`<div class="frow"><span class="fgrp">Payment</span><button type="button" class="fchip${S.pay?'':' on'}" data-pay="">Any</button>${pays.map(p=>`<button type="button" class="fchip${S.pay===p?' on':''}${/critical/i.test(p)?' urg':''}" data-pay="${esc(p)}">${esc(p)} <span class="n">${base.filter(r=>r.pay[0]===p).length}</span></button>`).join('')}</div>`}`
            :(extraN?`<div class="frow ftokens"><span class="fgrp">Applied</span>${S.pst?`<button type="button" class="ftok" data-tok="pst">${esc((PST.find(p=>p[0]===S.pst)||[0,S.pst])[1])} <span class="x">&times;</span></button>`:''}${S.pay?`<button type="button" class="ftok" data-tok="pay">${esc(S.pay)} <span class="x">&times;</span></button>`:''}${S.dcrit?`<button type="button" class="ftok" data-tok="dcrit">${esc(DCL[S.dcrit]||S.dcrit)} <span class="x">&times;</span></button>`:''}${S.dexp?`<button type="button" class="ftok" data-tok="dexp">Express dates <span class="x">&times;</span></button>`:''}</div>`:'')}</div>
        <div class="tools"><label class="search">${ic(I.search,16)}<input class="ox-qin" style="border:0 none transparent!important;border-radius:0!important;box-shadow:none!important;outline:0!important;padding:0!important;background:transparent!important;height:auto!important" data-q value="${esc(S.q)}" placeholder="${sup?'Search order, PO or product…':'Search order, PO, project'+(dist?', customer':'')+' or product…'}"></label>
          ${dist?sel('cust','All customers',custs,S.cust)+sel('contact','All team members',contacts,S.contact):''}${sel('proj','All projects',projs,S.proj)}${dist?sel('sup','All suppliers',suppl,S.sup):''}${sup?`<select class="fsel" data-supdist aria-label="Distributor"><option value="">All distributors</option>${distsSup().map(n=>`<option${n===DSUP()?' selected':''}>${esc(n)}</option>`).join('')}</select>`:''}<span class="ox-dr"><select class="fsel" data-f="dfld" aria-label="Which date"><option value="placed"${S.dfld!=='deliv'?' selected':''}>Placed</option><option value="deliv"${S.dfld==='deliv'?' selected':''}>Deliver by</option></select><label><span>From</span><input type="date" class="fsel ox-din" data-f="dfrom" value="${esc(S.dfrom)}"${S.dto?` max="${esc(S.dto)}"`:''}></label><label><span>To</span><input type="date" class="fsel ox-din" data-f="dto" value="${esc(S.dto)}"${S.dfrom?` min="${esc(S.dfrom)}"`:''}></label>${S.dfrom||S.dto?'<button type="button" class="ox-dx" data-dclr title="Clear dates" aria-label="Clear dates">×</button>':''}</span>${dist&&window.MSVIA?(()=>{ const H=MSVIA.hubs(); const o=[['','All routes'],['direct','Direct to customer'],['via','Via us'],...(H.length>1?H.map(h=>['via:'+h.id,'Via '+h.name]):[]),['mixed','Mixed']]; return `<select class="fsel" data-f="route" aria-label="Route">${o.map(([v,lb])=>`<option value="${esc(v)}"${S.route===v?' selected':''}>${esc(lb)}</option>`).join('')}</select>`; })():''}
          <button type="button" class="fsel ox-colb" data-cols aria-haspopup="true">${ic(I.cols,15)}Columns${hidden().filter(k=>COLS0.some(c=>c[0]===k)).length?` <span class="fbadge">${hidden().filter(k=>COLS0.some(c=>c[0]===k)).length} hidden</span>`:''}</button><button type="button" class="fsel" data-all>${S.all?'Collapse all ▴':'Expand all ▾'}</button>${S.all||S.exp.length?`<button type="button" class="fsel ox-dimb${dimOn()?' on':''}" data-dim aria-pressed="${dimOn()}" title="Fade the orders you're not looking at">${dimOn()?'✓ ':''}Fade other orders</button>`:''}${any?'<button type="button" class="fclear" data-clear>Clear filters</button>':''}</div>
        ${S.sel.length?`<div class="ox-bulk"><span><b>${S.sel.length}</b> selected</span><div class="ox-bulka">${dist?`<button type="button" data-bulk="chase">${ic(I.mail,15)}Chase suppliers</button><button type="button" data-bulk="update">${ic(I.chat,15)}Send customer update</button><button type="button" data-bulk="pay">${ic(I.pound,15)}Chase payment</button>`:''}<button type="button" data-bulk="csv">${ic(I.dl,15)}Export CSV</button>${dist?`<button type="button" data-bulk="flag">${ic(I.flag,15)}Flag</button>`:''}</div><button type="button" class="ox-bulkx" data-bulk="clear">Clear selection</button></div>`:''}
        <div class="ox-wrap"><table class="ox-tbl"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div><div class="ox-hs" aria-hidden="true" hidden><div></div></div>
        <div class="ox-foot">${L.length} order${L.length===1?'':'s'} · ${sup?'your value':'value'} ${gbp0(tv)}${dist&&canMargin()?' · profit '+gbp0(tp):''}${L.length!==all.length?` · filtered from ${all.length}`:''}</div>`;
      wire(); }
    function wire(){ const q=s=>root.querySelectorAll(s);
      q('[data-kpi]').forEach(b=>b.onclick=()=>{ S.kpi=S.kpi===b.dataset.kpi?'':b.dataset.kpi; if(S.kpi) S.chip='all'; draw(); });
      q('[data-chip]').forEach(b=>b.onclick=()=>{ S.chip=b.dataset.chip; S.kpi=''; draw(); });
      q('[data-fexp]').forEach(b=>b.onclick=()=>{ S.fexp=!S.fexp; draw(); });
      q('[data-pay]').forEach(b=>b.onclick=()=>{ S.pay=S.pay===b.dataset.pay?'':b.dataset.pay; draw(); });
      q('[data-tok]').forEach(b=>b.onclick=()=>{ S[b.dataset.tok]=''; draw(); });
      q('[data-dcrit]').forEach(b=>b.onclick=()=>{ if(!b.dataset.dcrit) S.dexp=''; S.dcrit=S.dcrit===b.dataset.dcrit?'':b.dataset.dcrit; draw(); }); q('[data-dexp]').forEach(b=>b.onclick=()=>{ S.dexp=S.dexp?'':'1'; draw(); });
      q('[data-view]').forEach(b=>b.onclick=()=>applyView(b.dataset.view));
      q('[data-vsave]').forEach(b=>b.onclick=()=>{ const cur=S.view?vGet(S.view):null;
        if(b.dataset.vsave==='upd'&&cur){ vPut(vAll().map(v=>v.id===cur.id?Object.assign({},v,{state:vState(),at:nowISO()}):v)); oxToast('“'+cur.name+'” updated'); return draw(); }
        nameView({title:'Save as view',ok:'Save view',name:'',share:dist?false:null,note:'Saves the filters, sort and columns you have now.',done:(n,sh)=>{ const v={id:'v'+Date.now().toString(36),name:n,owner:meN(),role,shared:!!sh,state:vState(),at:nowISO()}; vPut(vAll().concat(v)); S.view=v.id; draw(); oxToast('View “'+n+'” saved'+(sh?' and shared with the team':'')); }}); });
      q('[data-vmenu]').forEach(b=>b.onclick=()=>{ const cur=vGet(S.view); if(!cur) return; const own=cur.owner===meN();
        popup(b,`<div role="menu">${own?`<button type="button" role="menuitem" data-vm="ren">Rename</button>${dist?`<button type="button" role="menuitem" data-vm="share">${cur.shared?'Stop sharing with the team':'Share with the team'}</button>`:''}<button type="button" role="menuitem" class="bad" data-vm="del">Delete view</button>`:`<p class="ox-popn">Shared by ${esc(cur.owner)}</p><button type="button" role="menuitem" class="bad" data-vm="del">Remove from the team</button>`}</div>`,(p,close)=>{
          p.querySelectorAll('[data-vm]').forEach(x=>x.onclick=()=>{ close(); const a=x.dataset.vm, L=vAll();
            if(a==='ren') return nameView({title:'Rename view',ok:'Rename',name:cur.name,done:n=>{ vPut(L.map(v=>v.id===cur.id?Object.assign({},v,{name:n}):v)); draw(); }});
            if(a==='share'){ vPut(L.map(v=>v.id===cur.id?Object.assign({},v,{shared:!cur.shared}):v)); draw(); return oxToast(cur.shared?'“'+cur.name+'” is now just yours':'“'+cur.name+'” is shared with the team'); }
            if(a==='del'){ vPut(L.filter(v=>v.id!==cur.id)); S.view=''; draw(); oxToast('View “'+cur.name+'” deleted',()=>{ vPut(vAll().concat(cur)); S.view=cur.id; draw(); }); } }); }); });
      q('[data-cols]').forEach(b=>b.onclick=()=>{ if(document.querySelector('.ox-pop')){ document.querySelectorAll('.ox-pop').forEach(p=>p.remove()); return; }
        const opt=COLS0.filter(c=>!FIXED.includes(c[0])), html=()=>`<div class="ox-colp"><b>Columns</b><span class="ox-popn">Order, select and expand always show.</span>${opt.map(c=>`<label><input type="checkbox" data-col="${c[0]}"${hidden().includes(c[0])?'':' checked'}><span>${esc(c[1]||CLBL[c[0]]||c[0])}</span></label>`).join('')}<button type="button" class="ox-lk ox-lkt" data-colall>Show all columns</button></div>`;
        popup(b,html(),(p,close,place)=>{ const wireP=()=>{ p.querySelectorAll('[data-col]').forEach(x=>x.onchange=()=>{ const h=hidden().filter(k=>k!==x.dataset.col); if(!x.checked) h.push(x.dataset.col); setHidden(h); draw(); });
            const a=p.querySelector('[data-colall]'); if(a) a.onclick=()=>{ setHidden([]); draw(); p.innerHTML=html(); wireP(); }; }; wireP(); }); });
      q('[data-nx]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); const r=all.find(z=>z.o.id===b.dataset.nx), n=r&&r.nx; if(!n) return;
        if(NXDO.includes(n.a)&&n.k) return location.hash='order='+r.o.id+'&item='+n.k.i+'&do='+n.a;
        if(n.a==='open'||n.a==='reply') return location.hash='order='+r.o.id+(n.k?'&item='+n.k.i:'');
        if(n.a==='inv') return location.href='Merchsmith Supplier Portal.html#tab=invoices';
        if(n.a==='chase') return chaseSup([r]); if(n.a==='remind') return custUpdate([r],true); if(n.a==='pay') return chasePay([r]); });
      q('[data-clrpf]').forEach(b=>b.onclick=e=>{ e.preventDefault(); e.stopPropagation(); S.smp=''; S.sst=''; S.pst=''; S.route=''; draw(); });
      q('[data-smp]').forEach(b=>b.onclick=()=>{ const v=b.dataset.smp; if(!v){ S.smp=''; S.sst=''; } else S.smp=S.smp===v?'':v; S.chip='all'; S.kpi=''; draw(); });
      q('[data-sst]').forEach(b=>b.onclick=()=>{ S.sst=S.sst===b.dataset.sst?'':b.dataset.sst; S.chip='all'; S.kpi=''; draw(); });
      q('[data-pst]').forEach(b=>b.onclick=()=>{ S.pst=S.pst===b.dataset.pst?'':b.dataset.pst; if(S.pst){ S.chip='all'; S.kpi=''; } draw(); });
      q('[data-f]').forEach(s=>s.onchange=()=>{ S[s.dataset.f]=s.value; draw(); });
      q('[data-supdist]').forEach(s=>s.onchange=()=>{ try{ s.value?localStorage.setItem('ms-sup-dist',s.value):localStorage.removeItem('ms-sup-dist'); }catch(e){} draw(); });
      const qi=root.querySelector('[data-q]'); if(qi) qi.oninput=()=>{ S.q=qi.value; const p=qi.selectionStart; draw(); const n=root.querySelector('[data-q]'); n.focus(); n.setSelectionRange(p,p); };
      q('[data-dclr]').forEach(b=>b.onclick=()=>{ S.dfrom=''; S.dto=''; draw(); });
      q('[data-clear]').forEach(b=>b.onclick=()=>{ if(sup) try{ localStorage.removeItem('ms-sup-dist'); }catch(e){} Object.assign(S,{q:'',cust:'',proj:'',sup:'',pay:'',contact:'',pst:'',route:'',smp:'',sst:'',dfrom:'',dto:'',dcrit:'',dexp:'',kpi:'',chip:'open',view:''}); draw(); });
      { const th=root.querySelector('.ox-tbl thead'); if(th) root.style.setProperty('--ox-thh',Math.round(th.getBoundingClientRect().height)+'px'); }
      // sideways scrolling without making the table box a scroll container, so the column headers keep sticking under the page header at every width:
      // the box clips (overflow-x:clip), a slim scrollbar pinned to the bottom of the screen drives the table's translateX, and sideways wheel / trackpad moves it too
      { const W=root.querySelector('.ox-wrap'), T=W&&W.querySelector('.ox-tbl'), H=root.querySelector('.ox-hs');
        if(!('__hxOK' in root)) root.__hxOK=!!(window.CSS&&CSS.supports&&CSS.supports('overflow-x','clip')); root.classList.toggle('ox-hx',root.__hxOK);
        if(W&&T&&H&&root.__hxOK){ const set=x=>{ root.__hx=x; T.style.transform=x?'translateX('+(-x)+'px)':''; };
          const sync=()=>{ const ov=Math.max(0,Math.ceil(T.offsetWidth-W.clientWidth)); H.hidden=ov<1; H.firstChild.style.width=(W.clientWidth+ov)+'px'; const x=Math.min(root.__hx||0,ov); H.scrollLeft=x; set(x); };
          H.onscroll=()=>set(H.scrollLeft);
          W.addEventListener('wheel',e=>{ const d=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:(e.shiftKey?e.deltaY:0); if(!d||H.hidden) return; const b=H.scrollLeft; H.scrollLeft=b+d; if(H.scrollLeft!==b){ set(H.scrollLeft); e.preventDefault(); } },{passive:false});
          let tx=null; W.addEventListener('touchstart',e=>{ const t=e.touches[0]; tx=t?{x:t.clientX,y:t.clientY,s:H.scrollLeft,h:null}:null; },{passive:true});
          W.addEventListener('touchmove',e=>{ const t=e.touches[0]; if(!tx||!t||H.hidden) return; const dx=t.clientX-tx.x, dy=t.clientY-tx.y; if(tx.h==null&&Math.abs(dx)+Math.abs(dy)>6) tx.h=Math.abs(dx)>Math.abs(dy); if(tx.h){ H.scrollLeft=tx.s-dx; set(H.scrollLeft); e.preventDefault(); } },{passive:false});
          root.__hsSync=sync; sync(); if(!root.__hsR){ root.__hsR=1; addEventListener('resize',()=>root.__hsSync&&root.__hsSync()); } } }
      if(!root.__oxPin){ root.__oxPin=1; let q=0;
        const pin=()=>{ q=0; const th=root.querySelector('.ox-tbl thead th'); if(!th) return; const line=th.getBoundingClientRect().bottom, rh=parseFloat(root.style.getPropertyValue('--ox-rowh'))||66, edge=line+rh; let cur=null;
          root.querySelectorAll('.ox-subtr').forEach(s=>{ const r=s.previousElementSibling; if(!r||!r.classList.contains('ox-tr')) return; const rb=r.getBoundingClientRect(), sb=s.getBoundingClientRect();
            const shH=(s.querySelector('.ox-subh')||{}).offsetHeight||0; if(rb.top<edge-1&&sb.bottom>edge+shH+18) cur=r; });
          root.querySelectorAll('.ox-tr.ox-pin').forEach(r=>{ if(r!==cur) r.classList.remove('ox-pin'); });
          if(cur){ cur.classList.add('ox-pin'); const h0=Math.round(cur.querySelector('td').getBoundingClientRect().height); root.style.setProperty('--ox-rowh',h0+'px'); }
          // the order in focus: the pinned one, else the first expanded order on screen
          let foc=cur; if(!foc) foc=[...root.querySelectorAll('tr.ox-tr.ox-open')].find(t=>{ const s2=t.nextElementSibling, b2=(s2&&s2.classList.contains('ox-subtr')?s2:t).getBoundingClientRect().bottom, t2=t.getBoundingClientRect().top; return b2>line+20&&t2<innerHeight-80; })||null;
          root.querySelectorAll('.ox-focus').forEach(e=>{ if(e!==foc&&e!==(foc&&foc.nextElementSibling)) e.classList.remove('ox-focus'); });
          if(foc){ foc.classList.add('ox-focus'); const s3=foc.nextElementSibling; if(s3&&s3.classList.contains('ox-subtr')) s3.classList.add('ox-focus'); } root.classList.toggle('ox-hasfoc',!!foc);
          // snap to product rows once an order's products are under the pinned headings
          const sh=cur&&cur.nextElementSibling&&cur.nextElementSibling.querySelector('.ox-subh'), de=document.documentElement;
          if(false&&cur&&sh&&!root.__kbd){ /* row snap switched off for now (too glitchy); re-enable by removing false&& */ const pad=Math.round(edge+sh.getBoundingClientRect().height)+'px'; if(!de.classList.contains('ox-snap')) de.classList.add('ox-snap'); if(de.style.scrollPaddingTop!==pad) de.style.scrollPaddingTop=pad; }
          else if(de.classList.contains('ox-snap')&&(root.__kbd||!(cur&&sh))){ de.classList.remove('ox-snap'); de.style.scrollPaddingTop=''; } };
        let tq=0; const go=()=>{ if(!q) q=requestAnimationFrame(pin); clearTimeout(tq); tq=setTimeout(pin,120); };
        addEventListener('scroll',go,{passive:true}); addEventListener('resize',go); root.__oxGo=go;
        ['wheel','touchstart','mousedown'].forEach(ev=>addEventListener(ev,()=>{ if(root.__kbd){ root.__kbd=false; go(); } },{passive:true}));
        // ↑ / ↓ step through product rows of expanded orders, landing each just under the pinned headings
        const offFor=row=>{ const th=root.querySelector('.ox-tbl thead th'), tr=row.closest('.ox-subtr'), orow=tr&&tr.previousElementSibling, sh=tr&&tr.querySelector('.ox-subh');
          return (th?th.getBoundingClientRect().height+(parseFloat(getComputedStyle(th).top)||0):0)+(orow?orow.querySelector('td').getBoundingClientRect().height:0)+(sh?sh.getBoundingClientRect().height:0); };
        document.addEventListener('keydown',e=>{ if(e.key!=='ArrowDown'&&e.key!=='ArrowUp') return; if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey) return;
          const a=document.activeElement; if(a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable)) return;
          if(!root.isConnected||!root.offsetParent||document.querySelector('.od-scrim,.tw-scrim,.am-scrim,.sq-scrim,.cw-scrim,[role="dialog"][aria-modal="true"]')) return;
          const rows=[...root.querySelectorAll('.ox-subtr .ox-sub')]; if(!rows.length) return;
          const pos=rows.map(r=>r.getBoundingClientRect().top-offFor(r)); let i=pos.findIndex(p=>p>2);
          let k; if(e.key==='ArrowDown'){ k=i<0?-1:(pos[i]<6?i+1:i); } else { k=i<0?rows.length-1:i-1; }
          if(k<0||k>=rows.length) return; e.preventDefault();
          // keyboard steps land exactly: snapping is paused until the next wheel / touch / drag scroll
          root.__kbd=true; document.documentElement.classList.remove('ox-snap'); document.documentElement.style.scrollPaddingTop='';
          const r=rows[k]; window.scrollTo({top:Math.round(scrollY+r.getBoundingClientRect().top-offFor(r)),behavior:'smooth'});
          rows.forEach(x=>x.classList.remove('ox-kf')); r.classList.add('ox-kf'); clearTimeout(r.__kf); r.__kf=setTimeout(()=>r.classList.remove('ox-kf'),1400); });
      }
      root.classList.toggle('ox-dim',dimOn()); q('[data-dim]').forEach(b=>b.onclick=()=>{ try{ localStorage.setItem('ms-ox-dim',dimOn()?'0':'1'); }catch(e){} draw(); });
      if(root.__oxGo) root.__oxGo();
      q('[data-all]').forEach(b=>b.onclick=()=>{ S.all=!S.all; if(!S.all) S.exp=[]; draw(); });
      q('[data-sort]').forEach(th=>th.onclick=()=>{ const k=th.dataset.sort; S.dir=S.sort===k?-S.dir:(['cust','dcust','ref','proj','stage','pay','by','next'].includes(k)?1:-1); S.sort=k; draw(); });
      q('[data-exp]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); const id=b.dataset.exp; if(S.all){ S.all=false; S.exp=rows().map(r=>r.o.id).filter(x=>x!==id); } else S.exp=S.exp.includes(id)?S.exp.filter(x=>x!==id):[...S.exp,id]; draw(); });
      q('[data-sel]').forEach(b=>b.onclick=e=>{ e.stopPropagation(); const id=b.dataset.sel; S.sel=S.sel.includes(id)?S.sel.filter(x=>x!==id):[...S.sel,id]; draw(); });
      q('[data-selall]').forEach(b=>b.onclick=()=>{ const ids=rows().map(r=>r.o.id), on=ids.every(i=>S.sel.includes(i)); S.sel=on?S.sel.filter(i=>!ids.includes(i)):[...new Set([...S.sel,...ids])]; draw(); });
      q('[data-bulk]').forEach(b=>b.onclick=()=>{ const a=b.dataset.bulk; if(a==='clear'){ S.sel=[]; return draw(); }
        const rs=all.filter(r=>S.sel.includes(r.o.id));
        if(a==='chase') return chaseSup(rs); if(a==='update') return custUpdate(rs,false); if(a==='pay') return chasePay(rs);
        if(a==='csv'){ const H=['Order','PO','Customer','Project','Placed','Placed by','Items','Value','Profit','Stage','Deliver by','Payment','Suppliers',...(dist?['Critical date','Next action']:[])], cs=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';
          const csv=[H,...rs.map(r=>[r.o.ref,r.o.po,sup?'':r.cust,window.MSPREF?MSPREF.withRef(r.o.project||''):r.o.project,fD(r.placed),r.o.placedBy,r.act.length,(sup?r.myCost:r.total).toFixed(2),dist&&canMargin()?r.profit.toFixed(2):'',r.stage,r.last?fD(r.last):r.asap?'ASAP':'',r.pay[0],dist?r.sups.join('; '):'',...(dist?[r.crit?'Yes':'No',r.nx?r.nx.t:'']:[])])].map(x=>x.map(cs).join(',')).join('\n');
          const u=URL.createObjectURL(new Blob([csv],{type:'text/csv'})), l=document.createElement('a'); l.href=u; l.download='orders-'+new Date().toISOString().slice(0,10)+'.csv'; document.body.appendChild(l); l.click(); l.remove(); setTimeout(()=>URL.revokeObjectURL(u),2000); return; }
        if(a==='flag'&&window.MSFLAG&&MSFLAG.open){ const r0=rs[0]; if(rs.length===1) return MSFLAG.open('order:'+r0.o.id,'Order '+r0.o.ref,()=>{ all=orders.map(o=>sum(o,role,me)); draw(); }); }
        if(a==='flag'){ alert('Open an order to flag it, or select one order at a time.'); } });
      /* rows don't open the order; the Order ref does (product rows: their thumbnail / name open that item) */
    }
    root.innerHTML=`${opts.note?`<div class="ox-note"><span>${opts.note}</span><a href="Merchsmith Orders.html">Clear ×</a></div>`:''}${opts.above||''}<div data-oxbody></div>`;
    draw();
    const re=()=>{ all=orders.map(o=>sum(o,role,me)); if(sup) all=all.filter(r=>r.mine.length&&(r.mine.some(k=>k.blankOnly)||r.mine.some(k=>FIDX[k.st]>=FIDX.sent))); if(root.isConnected&&root.querySelector('[data-oxbody]')) draw(); };
    window.removeEventListener('ms-flag-change',window.__oxRe||(()=>{})); window.__oxRe=re; window.addEventListener('ms-flag-change',re);
  }

  const css=`
  .ox-views{margin:22px 0 0!important;} .ox-views .frow{row-gap:8px;} .ox-vw .icn,.ox-vw svg{flex:none;}
  [data-oxroot] .fchip.ox-vw.mod{border-style:dashed;} .ox-vmod{font-size:10.5px;font-weight:800;letter-spacing:.02em;text-transform:uppercase;opacity:.85;}
  .ox-vacts{display:inline-flex;gap:6px;flex-wrap:wrap;margin-left:auto;} .ox-vbtn{display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:12.5px;font-weight:700;color:var(--ink-2,#3b3e55);background:#fff;border:1px solid var(--line-soft,#e4e7ec);border-radius:8px;padding:6px 11px;cursor:pointer;white-space:nowrap;}
  .ox-vbtn:hover{border-color:var(--periwinkle,#8b8fe0);color:var(--ink,#1e2033);} .ox-vbtn.go{background:var(--periwinkle-deep,#4b50c0);border-color:transparent;color:#fff;}
  .ox-fnote{font-size:12px;color:var(--muted,#667085);margin-left:4px;}
  .ox-colb{display:inline-flex;align-items:center;gap:7px;} .ox-colb .fbadge{min-width:0;padding:0 7px;}
  .ox-pop{position:fixed;z-index:1600;min-width:220px;max-width:300px;background:#fff;border:1px solid var(--line-soft,#e4e7ec);border-radius:12px;box-shadow:0 12px 40px rgba(20,22,45,.18);padding:6px;font-size:13.5px;}
  .ox-pop [role=menu]{display:flex;flex-direction:column;} .ox-pop [role=menu] button{border:0;background:none;font:inherit;text-align:left;padding:9px 11px;border-radius:8px;cursor:pointer;color:var(--ink,#1e2033);} .ox-pop [role=menu] button:hover{background:var(--paper,#f6f5f2);} .ox-pop button.bad{color:#b42318;}
  .ox-popn{display:block;font-size:12px;color:var(--muted,#667085);margin:2px 11px 6px;}
  .ox-colp{display:flex;flex-direction:column;padding:6px 6px 8px;} .ox-colp>b{font-size:13.5px;margin:4px 11px 0;} .ox-colp label{display:flex;align-items:center;gap:10px;padding:7px 11px;border-radius:8px;cursor:pointer;} .ox-colp label:hover{background:var(--paper,#f6f5f2);} .ox-colp .ox-lkt{align-self:flex-start;margin:6px 11px 0;border:0;background:none;font:inherit;font-size:12.5px;font-weight:700;color:var(--periwinkle-deep,#4b50c0);cursor:pointer;padding:0;}
  .ox-tbl td small.ox-crit{color:var(--flare,#e8552f);font-weight:800;}
  .ox-nxc{min-width:300px;} .ox-nx{display:flex;align-items:center;gap:10px;justify-content:space-between;} .ox-nxt{display:flex;flex-direction:column;min-width:0;}
  .ox-nxt b{font-size:13px;font-weight:700;color:var(--ink,#1e2033);white-space:normal;line-height:1.3;max-width:240px;} .ox-tbl td .ox-nxt small{white-space:normal;max-width:240px;line-height:1.35;} .ox-nxt em.ox-late{font-style:normal;color:#c0392b;font-weight:800;}
  .ox-nx.act .ox-nxt b::before,.ox-nx.late .ox-nxt b::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#e8a317;margin-right:6px;vertical-align:1px;} .ox-nx.late .ox-nxt b::before{background:#c0392b;}
  .ox-nx.calm .ox-nxt b{font-weight:600;color:var(--ink-2,#3b3e55);} .ox-tbl td small.ox-nxm{color:var(--periwinkle-deep,#4b50c0);font-weight:700;}
  .ox-nxb{flex:none;font:inherit;font-size:11px;font-weight:800;border:1px solid var(--line-soft,#e4e7ec);background:#fff;color:var(--ink,#1e2033);border-radius:999px;padding:2px 10px;line-height:1.5;cursor:pointer;white-space:nowrap;} .ox-nxb:hover{border-color:var(--periwinkle,#8b8fe0);} .ox-nxb.go{background:var(--periwinkle-deep,#4b50c0);border-color:transparent;color:#fff;}
  .ox-cscrim{position:fixed;inset:0;background:rgba(20,22,45,.38);z-index:1800;display:grid;place-items:center;padding:16px;}
  .ox-cm{background:#fff;border-radius:16px;width:min(640px,100%);max-height:88vh;display:flex;flex-direction:column;box-shadow:0 24px 60px rgba(20,22,45,.3);} .ox-cm.sm{width:min(440px,100%);}
  .ox-cmh{display:flex;justify-content:space-between;align-items:center;padding:16px 20px 8px;} .ox-cmh b{font-family:var(--serif);font-weight:500;font-size:22px;} .ox-cmx{border:0;background:none;font-size:24px;line-height:1;color:var(--muted,#667085);cursor:pointer;}
  .ox-cmb{padding:4px 20px 14px;overflow:auto;display:flex;flex-direction:column;gap:12px;} .ox-cmi{margin:0;font-size:13.5px;color:var(--ink-2,#3b3e55);line-height:1.5;}
  .ox-cmv{display:flex;align-items:center;gap:10px;font-size:13px;font-weight:700;color:var(--ink-2,#3b3e55);} .ox-cmv.col{flex-direction:column;align-items:stretch;gap:6px;}
  .ox-cmv select,.ox-cmv input{font:inherit;font-size:14px;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:10px;padding:9px 11px;background:#fff;color:var(--ink,#1e2033);} .ox-cmv input.bad{border-color:#c0392b;}
  .ox-cmc{display:flex;gap:10px;align-items:flex-start;font-size:13.5px;font-weight:700;cursor:pointer;} .ox-cmc input{margin-top:3px;} .ox-cmc small{display:block;font-weight:500;font-size:12.5px;color:var(--muted,#667085);margin-top:2px;}
  .ox-cg{border:1px solid var(--line-soft,#e4e7ec);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:10px;} .ox-cg.off{opacity:.5;} .ox-cg.off textarea{pointer-events:none;}
  .ox-cgh{display:flex;gap:10px;align-items:flex-start;cursor:pointer;} .ox-cgh input{margin-top:3px;} .ox-cgh span{display:flex;flex-direction:column;} .ox-cgh b{font-size:14px;} .ox-cgh small{font-size:12px;color:var(--muted,#667085);}
  .ox-cg textarea{font:inherit;font-size:13.5px;line-height:1.5;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:10px;padding:10px 12px;resize:vertical;width:100%;box-sizing:border-box;color:var(--ink,#1e2033);} .ox-cg textarea:focus{outline:0;border-color:var(--periwinkle-deep,#4b50c0);}
  .ox-cskip{display:flex;flex-direction:column;gap:3px;font-size:12.5px;color:var(--muted,#667085);background:var(--paper,#f6f5f2);border-radius:10px;padding:10px 12px;} .ox-cskip b{color:var(--ink-2,#3b3e55);font-size:12.5px;}
  .ox-cmf{display:flex;justify-content:flex-end;gap:8px;padding:12px 20px 16px;border-top:1px solid var(--line-soft,#e4e7ec);}
  .ox-cb{font:inherit;font-size:13.5px;font-weight:800;border-radius:10px;padding:9px 16px;cursor:pointer;border:1.5px solid var(--line-soft,#e4e7ec);background:#fff;color:var(--ink,#1e2033);} .ox-cb.go{background:var(--periwinkle-deep,#4b50c0);border-color:transparent;color:#fff;} .ox-cb:disabled{opacity:.5;cursor:default;}
  .ox-cm.wide{width:min(760px,100%);} .ox-cscrim.chat .ox-emo{display:none!important;}
  .ox-cmrow{display:flex;align-items:center;gap:10px 18px;flex-wrap:wrap;} .ox-from{font-size:13px;color:var(--ink-2,#3b3e55);} .ox-from b{font-weight:700;} .ox-cmc.sm{font-size:13px;font-weight:600;align-items:center;margin-left:auto;} .ox-cmc.sm input{margin:0;}
  .ox-ef{display:flex;flex-direction:column;gap:6px;} .ox-ef label{display:grid;grid-template-columns:64px 1fr;align-items:center;gap:8px;font-size:12.5px;font-weight:700;color:var(--ink-3,#5b5f77);}
  .ox-ef input{font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:9px;padding:8px 10px;background:#fff;color:var(--ink,#1e2033);min-width:0;} .ox-ef input:focus{outline:0;border-color:var(--periwinkle-deep,#4b50c0);} .ox-ef input.bad{border-color:#c0392b;}
  .ox-csug{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-left:72px;font-size:12px;color:var(--muted,#667085);} .ox-csug button{font:inherit;font-size:12px;font-weight:700;border:1px dashed var(--line-soft,#d0d5dd);background:#fff;border-radius:999px;padding:3px 10px;cursor:pointer;color:var(--ink-2,#3b3e55);} .ox-csug button:hover{border-color:var(--periwinkle-deep,#4b50c0);color:var(--periwinkle-deep,#4b50c0);} .ox-csug em{font-style:normal;font-weight:500;color:var(--muted,#667085);}
  .ox-ctools{display:flex;align-items:center;gap:12px;flex-wrap:wrap;} .ox-crep{font:inherit;font-size:12.5px;font-weight:700;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:9px;padding:6px 9px;background:#fff;color:var(--ink-2,#3b3e55);cursor:pointer;max-width:240px;}
  .ox-lkb{border:0;background:none;font:inherit;font-size:12.5px;font-weight:700;color:var(--periwinkle-deep,#4b50c0);cursor:pointer;padding:0;} .ox-cerr{font-size:12.5px;font-weight:700;color:#c0392b;margin-left:auto;}
  .ox-csv{display:inline-flex;align-items:center;gap:8px;} .ox-csv input{font:inherit;font-size:13px;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:9px;padding:6px 9px;width:200px;}
  .ox-toast{position:fixed;bottom:26px;left:50%;transform:translateX(-50%) translateY(14px);background:var(--ink,#23231f);color:#fff;font-size:13.5px;font-weight:600;padding:11px 18px;border-radius:11px;opacity:0;transition:opacity .2s,transform .2s;z-index:2100;pointer-events:none;display:flex;gap:12px;align-items:center;}
  .ox-toast.on{opacity:1;transform:translateX(-50%);pointer-events:auto;} .ox-toast button{border:0;background:none;color:#fff;font:inherit;font-weight:800;text-decoration:underline;cursor:pointer;padding:0;}
  .ox-note{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;margin:18px 0 0;background:var(--tint-peri,#eceef9);border-radius:12px;padding:10px 14px;font-size:13.5px;color:var(--ink-2,#3b3e55);} .ox-note a{font-weight:800;text-decoration:none;white-space:nowrap;}
  .ox-kpis{display:grid;gap:12px;margin:26px 0 20px;} @media(max-width:1100px){.ox-kpis{grid-template-columns:repeat(3,minmax(0,1fr))!important;}} @media(max-width:620px){.ox-kpis{grid-template-columns:repeat(2,minmax(0,1fr))!important;}}
  .ox-kpi{border:1.5px solid var(--line-soft,#e4e7ec);background:#fff;border-radius:14px;padding:15px 18px;text-align:left;cursor:pointer;font-family:inherit;transition:border-color .14s,box-shadow .14s,transform .14s;min-width:0;}
  .ox-kpi:hover{border-color:var(--periwinkle,#8b8fe0);transform:translateY(-1px);box-shadow:0 4px 12px rgba(20,22,45,.06);}
  .ox-kpi.on{border-color:var(--periwinkle-deep,#4b50c0);background:var(--tint-peri,#eceef9);box-shadow:0 0 0 1px var(--periwinkle-deep,#4b50c0);}
  .ox-kpi b{display:block;font-family:var(--serif);font-weight:500;font-size:30px;line-height:1.05;color:var(--ink,#1e2033);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}
  .ox-kpi span{display:block;margin-top:4px;font-size:12px;font-weight:700;letter-spacing:.03em;text-transform:uppercase;color:var(--muted,#667085);}
  .ox-kpi.warn b{color:#c0392b;}
  [data-oxroot] .filterchips{display:flex;flex-direction:column;align-items:flex-start;gap:8px;margin:0 0 14px;}
  .ox-subhid{padding:10px 14px;font-size:12.5px;color:var(--g500,#667085);border-top:1px dashed var(--g200,#e4e7ec);} .ox-subhid button{border:0;background:none;font:inherit;font-weight:700;padding:0;margin-left:4px;}
  .ox-smp{display:inline-block;font-style:normal;font-size:10.5px;font-weight:800;letter-spacing:.02em;border-radius:6px;padding:1px 7px;margin-left:7px;vertical-align:1px;background:color-mix(in srgb,var(--periwinkle,#ff5cb3) 14%,#fff);color:var(--periwinkle-deep,#ec018c);white-space:nowrap;} .ox-smp.un{background:var(--g100,#f2f4f7);color:var(--g700,#344054);}
  .ox-szs{color:var(--g500,#667085);} .ox-sstx{display:block;margin-top:5px;font-size:11px;line-height:1.35;color:var(--g600,#475467);max-width:100%;white-space:normal;overflow-wrap:anywhere;} .ox-sub>.ox-sst{min-width:0;padding-right:10px;box-sizing:border-box;} .ox-sstx .over{color:#b42318;}
  .ox-plk{color:var(--g900,#101828);font-weight:600;text-decoration:none;} .ox-plk:hover{color:var(--periwinkle-deep);text-decoration:underline;text-underline-offset:2px;} .ox-pmore{display:inline-block;font-size:11px;font-weight:700;color:var(--g600,#475467);background:var(--g100,#f2f4f7);border-radius:6px;padding:1px 6px;margin-left:4px;cursor:help;}
  .ox-via{display:inline-block;font-style:normal;font-size:10.5px;font-weight:800;border-radius:6px;padding:1px 7px;margin-left:6px;vertical-align:1px;background:color-mix(in srgb,var(--sky,#0a84c6) 12%,#fff);color:#075985;white-space:nowrap;cursor:help;} .ox-viaic{display:inline-flex;vertical-align:-2px;margin-left:6px;color:#075985;cursor:help;}
  .ox-dr{display:inline-flex;align-items:center;gap:6px;flex-wrap:wrap;} .ox-dr label{display:inline-flex;align-items:center;gap:5px;font-size:12px;font-weight:700;color:var(--g600,#475467);} .ox-din{width:auto;min-width:0;padding-right:8px;} .ox-dx{border:0;background:var(--g100,#f2f4f7);width:26px;height:26px;border-radius:7px;font-size:16px;line-height:1;color:var(--g600,#475467);cursor:pointer;}
  .ox-fsep{width:1px;align-self:stretch;background:var(--g200,#e4e7ec);margin:2px 4px;}
  [data-oxroot] .frow{display:flex;gap:8px;flex-wrap:wrap;align-items:center;height:auto!important;min-height:0!important;max-height:none!important;width:100%;} [data-oxroot] .filterchips{height:auto!important;} [data-oxroot] .frow>.fgrp:first-child{min-width:66px;margin:0;}
  [data-oxroot] .fchip{white-space:nowrap;display:inline-flex;align-items:center;gap:7px;font:inherit;font-size:12.5px;font-weight:700;color:var(--ink-3);background:#fff;border:1px solid var(--line-soft);border-radius:999px;padding:6px 12px;cursor:pointer;transition:border-color .15s,color .15s;}
  [data-oxroot] .fchip .n{font-weight:700;font-size:11px;color:var(--muted);} [data-oxroot] .fchip:hover{border-color:var(--blossom,#f0569f);color:var(--ink);}
  [data-oxroot] .fchip.on{background:var(--blossom,#f0569f);border-color:var(--blossom,#f0569f);color:#fff;} [data-oxroot] .fchip.on .n{color:#fff;} [data-oxroot] .fchip .icn{width:14px;height:14px;}
  [data-oxroot] .fchip.urg.on{background:var(--flare,#e8552f);border-color:var(--flare,#e8552f);} [data-oxroot] .fchip.zero{opacity:.55;}
  [data-oxroot] .fgrp{align-self:center;font-size:10px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--muted);margin:0 2px 0 4px;}
  [data-oxroot] .ftog{border-style:dashed;color:var(--muted);} [data-oxroot] .ftog:hover{color:var(--ink);border-color:var(--ink-3);} [data-oxroot] .ftog .icn{width:13px;height:13px;}
  [data-oxroot] .fbadge{display:inline-grid;place-items:center;min-width:17px;height:17px;border-radius:99px;background:var(--blossom,#f0569f);color:#fff;font-size:10.5px;font-weight:800;padding:0 4px;}
  [data-oxroot] .ftok{display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:12px;font-weight:700;background:var(--tint-peri,#eceefb);color:var(--periwinkle-ink,#3C4279);border:0;border-radius:999px;padding:6px 11px;cursor:pointer;} [data-oxroot] .ftok .x{font-size:13px;opacity:.65;} [data-oxroot] .ftok:hover .x{opacity:1;}
  [data-oxroot] .tools{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 14px;}
  [data-oxroot] .search{flex:1;min-width:220px;display:flex;align-items:center;gap:9px;border:1.5px solid var(--line-soft);border-radius:11px;padding:9px 13px;background:#fff;color:var(--muted);} [data-oxroot] .search svg{width:16px;height:16px;flex:none;}
  [data-oxroot] .search input{border:0;outline:0;font:inherit;font-size:13.5px;width:100%;background:none;color:var(--ink);}
  [data-oxroot] .fsel{font:inherit;font-size:13px;font-weight:600;border:1.5px solid var(--line-soft);border-radius:11px;padding:9px 12px;background:#fff;color:var(--ink);cursor:pointer;max-width:220px;} [data-oxroot] .fsel:focus{outline:0;border-color:var(--periwinkle-deep);}
  [data-oxroot] .fclear{font:inherit;font-size:12.5px;font-weight:700;color:var(--muted);background:none;border:0;text-decoration:underline;cursor:pointer;}
  .ox-chips{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 14px;} .ox-grp{font-size:10px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:var(--muted,#667085);min-width:66px;}
  .ox-chip{white-space:nowrap;display:inline-flex;align-items:center;gap:7px;font:inherit;font-size:12.5px;font-weight:700;color:var(--ink-3,#5b5f77);background:#fff;border:1px solid var(--line-soft,#e4e7ec);border-radius:999px;padding:6px 12px;cursor:pointer;transition:border-color .15s,color .15s,background .15s;}
  .ox-chip .n{font-size:11px;color:var(--muted,#667085);} .ox-chip:hover{border-color:var(--blossom,#f0569f);color:var(--ink,#1e2033);}
  .ox-chip.on{background:var(--blossom,#f0569f);border-color:var(--blossom,#f0569f);color:#fff;} .ox-chip.on .n{color:#fff;} .ox-chip.flag.on{background:var(--flare,#e8552f);border-color:var(--flare,#e8552f);}
  .ox-tools{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:0 0 14px;}
  .ox-search{flex:1;min-width:240px;display:flex;align-items:center;gap:9px;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:11px;padding:9px 13px;background:#fff;color:var(--muted,#667085);} .ox-search:focus-within{border-color:var(--periwinkle-deep,#4b50c0);}
  .ox-search input,html .ox-tools .ox-search input,html.ui-polish .ox-tools .ox-search input{border:0!important;border-radius:0!important;background:none!important;outline:0!important;box-shadow:none!important;padding:0!important;-webkit-appearance:none;appearance:none;font:inherit;font-size:13.5px;width:100%;background:none;color:var(--ink,#1e2033);}
  .ox-sel{font:inherit;font-size:13px;font-weight:600;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:11px;padding:9px 12px;background:#fff;color:var(--ink,#1e2033);cursor:pointer;max-width:220px;} .ox-sel:hover{border-color:var(--periwinkle,#8b8fe0);} .ox-sel:focus{outline:0;border-color:var(--periwinkle-deep,#4b50c0);}
  .ox-link{font:inherit;font-size:12.5px;font-weight:700;color:var(--muted,#667085);background:none;border:0;text-decoration:underline;cursor:pointer;}
  .ox-bulk{display:flex;align-items:center;gap:14px;background:var(--periwinkle-deep,#4b50c0);color:#fff;border-radius:12px;padding:10px 16px;margin:0 0 14px;font-size:14px;flex-wrap:wrap;}
  .ox-bulka{display:flex;gap:8px;flex-wrap:wrap;} .ox-bulk button{display:inline-flex;align-items:center;gap:7px;font:inherit;font-size:12.5px;font-weight:800;border-radius:8px;padding:7px 13px;cursor:pointer;border:1.5px solid rgba(255,255,255,.5);background:transparent;color:#fff;} .ox-bulk button:hover{background:rgba(255,255,255,.14);}
  .ox-bulk .ox-bulkx{margin-left:auto;border:0;text-decoration:underline;}
  .ox-wrap{border:1px solid var(--line-soft,#e4e7ec);border-radius:14px;background:#fff;overflow-x:auto;}
  .ox-tbl{width:100%;min-width:1360px;border-collapse:separate;border-spacing:0;font-size:13px;}
  .ox-tbl th{position:sticky;top:var(--ms-headh,0px);background:var(--paper,#f6f5f2);text-align:left;font-size:11px;font-weight:800;text-transform:uppercase;letter-spacing:.03em;color:var(--muted,#667085);padding:11px 12px;box-shadow:0 1px 0 var(--line-soft,#e4e7ec);white-space:nowrap;z-index:1;}
  .ox-tbl th.sortable{cursor:pointer;user-select:none;} .ox-tbl th.sortable:hover,.ox-tbl th.on{color:var(--periwinkle-deep,#4b50c0);} .ox-tbl th .dir{font-size:9px;margin-left:4px;} .ox-tbl th.num,.ox-tbl td.num{text-align:right;font-variant-numeric:tabular-nums;}
  .ox-tbl td{padding:12px;border-bottom:1px solid var(--paper-2,#f2f1ec);vertical-align:middle;color:var(--ink-2,#3b3e55);}
  .ox-tbl td small{display:block;font-size:11.5px;color:var(--muted,#667085);margin-top:2px;white-space:nowrap;font-weight:500;}
  .ox-tr{cursor:pointer;transition:background .12s;} .ox-tr.sel td{background:#f5f5ff;}
  .ox-tr.cx td{color:var(--muted,#667085);} .ox-tr.cx .ox-ref{text-decoration:line-through;text-decoration-color:#d92d20;}
  .ox-tr.fl-red td:first-child{box-shadow:inset 3px 0 0 var(--flare,#e8552f);} .ox-tr.fl-amber td:first-child{box-shadow:inset 3px 0 0 #e0a526;}
  .ox-selc{width:36px;padding-right:0!important;} .ox-chevc{width:36px;padding-left:4px!important;padding-right:0!important;}
  .ox-chk{width:18px;height:18px;border-radius:5px;border:1.5px solid var(--g300,#d0d5dd);display:inline-grid;place-items:center;color:transparent;cursor:pointer;background:#fff;transition:all .12s;} .ox-chk:hover{border-color:var(--periwinkle-deep,#4b50c0);} .ox-chk.on{background:var(--periwinkle-deep,#4b50c0);border-color:var(--periwinkle-deep,#4b50c0);color:#fff;}
  .ox-chev{width:26px;height:26px;border-radius:7px;border:1px solid var(--line-soft,#e4e7ec);background:#fff;display:grid;place-items:center;cursor:pointer;color:var(--ink-3,#5b5f77);transition:transform .15s,border-color .15s;} .ox-chev:hover{border-color:var(--periwinkle,#8b8fe0);color:var(--periwinkle-deep,#4b50c0);} .ox-chev.on svg{transform:rotate(90deg);} .ox-chev svg{transition:transform .15s;}
  .ox-lk{cursor:pointer;transition:transform .12s,box-shadow .12s,color .12s;} .ox-lk:focus-visible{outline:2px solid var(--periwinkle-deep);outline-offset:2px;border-radius:6px;}
  .ox-sup.ox-lk:hover,.ox-tm.ox-lk:hover,.ox-by>.ox-lk:hover{transform:translateY(-1px);box-shadow:0 2px 8px rgba(20,22,45,.18);} .ox-cust.ox-lk:hover b,.ox-lkt:hover{color:var(--periwinkle-deep)!important;text-decoration:underline;text-underline-offset:2px;}
  .ox-cust{display:inline-flex;align-items:center;gap:9px;white-space:nowrap;} .ox-cust b{color:var(--ink,#1e2033);font-weight:700;}
  .ox-logo{display:inline-grid;place-items:center;border-radius:7px;overflow:hidden;flex:none;} .ox-logo svg{width:100%;height:100%;} .ox-logo.ini{color:#fff;font-size:10px;font-weight:800;}
  .ox-av{display:inline-grid;place-items:center;border-radius:50%;overflow:hidden;flex:none;} .ox-av>*{width:100%!important;height:100%!important;} .ox-av img{width:100%;height:100%;object-fit:cover;} .ox-av.ini{color:#fff;font-size:10px;font-weight:800;}
  .ox-ref{color:var(--ink,#1e2033);font-weight:800;white-space:nowrap;} .ox-proj{font-weight:600;color:var(--ink,#1e2033);white-space:nowrap;}
  .ox-by{display:inline-flex;align-items:center;gap:9px;white-space:nowrap;} .ox-by b{font-weight:600;color:var(--ink-2,#3b3e55);}
  .ox-prog{display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-width:150px;}
  .ox-pill{display:inline-block;font-size:11px;font-weight:800;border-radius:999px;padding:4px 11px;white-space:nowrap;}
  .ox-pill.c-peri{background:var(--tint-peri,#eceef9);color:var(--periwinkle-deep,#4b50c0);} .ox-pill.c-amber{background:#fdf6e7;color:#9a6b1f;} .ox-pill.c-violet{background:#f3ecfb;color:#7a4fb0;} .ox-pill.c-sky{background:#e8f4fb;color:#1c6a95;} .ox-pill.c-green{background:var(--tint-green,#e7f5ee);color:var(--green-deep,#1d7c4d);} .ox-pill.c-red{background:#fef3f2;color:#b42318;}
  .ox-progr{display:flex;align-items:center;gap:8px;} .ox-progr small{margin:0!important;}
  .ox-dots{display:inline-flex;gap:3px;} .ox-dots i,.ox-sdot{width:8px;height:8px;border-radius:50%;display:inline-block;flex:none;}
  .c-green.ox-sdot,.ox-dots i.c-green{background:#12b76a;} .ox-dots i.c-amber,.ox-sdot.c-amber{background:#f79009;} .ox-dots i.c-red,.ox-sdot.c-red{background:#f04438;} .ox-dots i.c-x,.ox-sdot.c-x{background:#d0d5dd;}
  .ox-d{font-weight:700;color:var(--ink,#1e2033);white-space:nowrap;} .ox-d.over{color:#c0392b;} .ox-d.soon{color:#b06f00;} .ox-tbl td small.over{color:#c0392b;font-weight:700;}
  .ox-ok{display:inline-flex;align-items:center;gap:5px;font-weight:700;color:var(--green-deep,#1d7c4d);white-space:nowrap;}
  .ox-mut{color:var(--muted,#98a2b3);}
  .ox-sups{display:inline-flex;} .ox-sup{width:26px;height:26px;border-radius:7px;display:inline-grid;place-items:center;color:#fff;font-size:9.5px;font-weight:800;border:2px solid #fff;flex:none;} .ox-sups .ox-sup+.ox-sup{margin-left:-6px;} .ox-sup.more{background:var(--g100,#f2f4f7);color:var(--ink-3,#5b5f77);}
  .ox-pay{font-weight:700;white-space:nowrap;} .ox-pay.c-green{color:var(--green-deep,#1d7c4d);} .ox-pay.c-amber{color:#b06f00;} .ox-pay.c-red{color:#b42318;} .ox-pay.c-peri{color:var(--periwinkle-deep,#4b50c0);}
  .ox-profit{color:var(--green-deep,#1d7c4d);font-weight:700;}
  .ox-social{display:inline-flex;align-items:center;gap:12px;} .ox-ic{position:relative;display:inline-flex;color:#c7c7d0;} .ox-ic.has{color:var(--ink,#1e2033);} .ox-ic.flag.l-red{color:var(--flare,#e8552f);} .ox-ic.flag.l-amber{color:#e0a526;} .ox-ic.flag svg{fill:currentColor;} .ox-ic:not(.flag) svg{fill:none;}
  .ox-ic b{position:absolute;top:-7px;right:-9px;min-width:15px;height:15px;border-radius:999px;background:var(--flare,#e8552f);color:#fff;font-size:9px;font-weight:800;display:grid;place-items:center;padding:0 3px;border:1.5px solid #fff;}
  .ox-last{color:var(--muted,#667085);white-space:nowrap;}
  .ox-subtr td{background:#fafafc;padding:6px 12px 14px 48px;border-bottom:1px solid var(--line-soft,#e4e7ec);}
  @media(min-width:1500px){ [data-oxroot] .ox-wrap{overflow:visible!important;} }
  /* below 1500px the wrapper scrolls sideways, so it becomes the sticky container: offset from its own top, not the page header (no gap above the column headers) */
  /* column header row on the footer's dark brand tone (--periwinkle-ink), white text */
  [data-oxroot] .ox-tbl thead th{background:var(--periwinkle-ink,#3C4279)!important;color:#fff!important;box-shadow:none!important;}
  [data-oxroot] .ox-tbl thead th.sortable:hover{color:#fff!important;opacity:.8;} [data-oxroot] .ox-tbl thead th.on{color:#fff!important;}
  [data-oxroot] .ox-tbl thead .ox-chk{border-color:rgba(255,255,255,.7)!important;background:transparent;} [data-oxroot] .ox-tbl thead .ox-chk.on{background:#fff;color:var(--periwinkle-ink,#3C4279);border-color:#fff!important;}
  /* product rows run the full width of the table, square corners */
  [data-oxroot] .ox-subtr>td{padding:0!important;} [data-oxroot] .ox-subs{border:0!important;border-radius:0!important;} [data-oxroot] .ox-subs>.ox-sub:last-child,[data-oxroot] .ox-subh{border-radius:0!important;}
  /* heavier rule between orders (after a collapsed order row, or after an expanded order's products) */
  [data-oxroot] .ox-tbl tr.ox-tr>td,[data-oxroot] .ox-tbl tr.ox-subtr>td{border-bottom:2px solid #98a2b3!important;} [data-oxroot] .ox-tbl tr.ox-tr:has(+tr.ox-subtr)>td{border-bottom:1px solid var(--line-soft,#e4e7ec)!important;}
  [data-oxroot] .ox-sprog a.ox-pact{order:2;align-self:flex-start;display:inline-block;margin:3px 0 0 13px;font-size:12px;font-weight:700;color:var(--periwinkle-deep,#4b50c0);text-decoration:none;} [data-oxroot] .ox-sprog a.ox-pact:hover{text-decoration:underline;}
  [data-oxroot] .ox-sprog small.ox-pnext{display:block!important;margin:3px 0 0 13px!important;font-size:12px!important;color:var(--muted,#667085)!important;font-weight:500!important;white-space:normal;}
  [data-oxroot] .ox-ssup{padding:12px 14px;display:flex;align-items:center;}
  /* date chips: lead time (as on the project table), No-fail, Express */
  [data-oxroot] .ox-ltl,[data-oxroot] .ox-dchips{display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin-top:6px;}
  [data-oxroot] .ox-lt{font:700 10.5px var(--sans,inherit);border-radius:999px;padding:2px 8px;white-space:nowrap;color:var(--ink,#1e2033);}
  [data-oxroot] .ox-lt.sup{background:color-mix(in srgb,var(--blossom,#FFA2A5) 16%,#fff);} [data-oxroot] .ox-lt.cus{background:color-mix(in srgb,var(--spearmint,#5CC8A8) 12%,#fff);}
  [data-oxroot] .ox-nf,[data-oxroot] .ox-xp{display:inline-block;font-size:9px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;border-radius:5px;padding:1px 6px;white-space:nowrap;line-height:1.6;}
  [data-oxroot] .ox-nf{color:#d33a22;background:rgba(255,46,23,.12);} [data-oxroot] .ox-xp{color:#9a6200;background:#fff4dc;cursor:help;}
  [data-oxroot] .ox-lv{font:800 10.5px var(--sans,inherit);border-radius:999px;padding:2px 7px;white-space:nowrap;cursor:help;} [data-oxroot] .ox-lv.g{background:#ecf7f0;color:#1d7c4d;} [data-oxroot] .ox-lv.a{background:#fff4dc;color:#9a6200;} [data-oxroot] .ox-lv.r{background:#fef3f2;color:#b42318;}
  [data-oxroot] .ox-buf{font:700 10.5px var(--sans,inherit);border-radius:999px;padding:2px 8px;white-space:nowrap;cursor:help;background:#f2f4f7;color:#475467;} [data-oxroot] .ox-buf.a{background:#fff4dc;color:#9a6200;} [data-oxroot] .ox-buf.r{background:#fef3f2;color:#b42318;}
  [data-oxroot] .ox-std{font-size:11.5px;color:var(--g500,#6b7080);}
  /* merged cells: Placed · Team, Value (+ items, profit chip); links only where they lead somewhere */
  [data-oxroot] .ox-pt .ox-team{display:flex;margin-bottom:5px;} [data-oxroot] .ox-tbl td small.ox-ptd{display:block;white-space:nowrap;color:var(--muted,#667085);} [data-oxroot] .ox-ptd b{color:var(--ink-2,#3b3e55);font-weight:700;}
  [data-oxroot] .ox-valc small{display:block;} [data-oxroot] .ox-pchip{display:inline-block;margin-top:5px;font-size:11px;font-weight:800;color:#1d7c4d;background:#ecf7f0;border-radius:999px;padding:1px 8px;white-space:nowrap;}
  [data-oxroot] .ox-tbl tr.ox-tr{cursor:default;} [data-oxroot] .ox-reflk{color:inherit;text-decoration:none;} [data-oxroot] .ox-reflk:hover{color:var(--periwinkle-deep,#4b50c0);text-decoration:underline;}
  [data-oxroot] .ox-sub{cursor:default;} [data-oxroot] a.ox-th{text-decoration:none;} [data-oxroot] .ox-snl{color:inherit;text-decoration:none;} [data-oxroot] .ox-snl:hover{color:var(--periwinkle-deep,#4b50c0);text-decoration:underline;}
  [data-oxroot] .ox-tbl td small.ox-lastu{display:block;margin-top:6px;color:var(--muted,#667085);white-space:nowrap;}
  /* Fade other orders: everything except the order in focus (pinned, else the first expanded order on screen) */
  [data-oxroot] .ox-tbl tr.ox-tr,[data-oxroot] .ox-tbl tr.ox-subtr{transition:opacity .2s;}
  [data-oxroot].ox-dim.ox-hasfoc .ox-tbl tr.ox-tr:not(.ox-focus),[data-oxroot].ox-dim.ox-hasfoc .ox-tbl tr.ox-subtr:not(.ox-focus){opacity:.3;}
  [data-oxroot] .ox-dimb.on{border-color:var(--periwinkle-deep,#4b50c0);color:var(--periwinkle-deep,#4b50c0);}
  /* legibility: clear gap after the right-aligned money, and order-row cells top-aligned so each column's first line sits level */
  [data-oxroot] .ox-tbl td.ox-valc,[data-oxroot] .ox-tbl th.ox-h-value{padding-right:24px;}
  [data-oxroot] .ox-tbl tr.ox-tr>td{vertical-align:top;}
  [data-oxroot].ox-hx .ox-wrap{overflow-x:clip!important;overflow-y:visible!important;}
  [data-oxroot] .ox-hs{position:sticky;bottom:0;z-index:5;height:14px;overflow-x:auto;overflow-y:hidden;margin-top:6px;background:rgba(255,255,255,.92);border-radius:0 0 14px 14px;}
  [data-oxroot] .ox-hs[hidden]{display:none;} [data-oxroot] .ox-hs>div{height:1px;}
  [data-oxroot] .ox-hs{scrollbar-width:thin;scrollbar-color:#c4c8d4 transparent;} [data-oxroot] .ox-hs::-webkit-scrollbar{height:10px;} [data-oxroot] .ox-hs::-webkit-scrollbar-thumb{background:#c4c8d4;border-radius:999px;border:2px solid #fff;} [data-oxroot] .ox-hs::-webkit-scrollbar-thumb:hover{background:#9aa0b4;} [data-oxroot] .ox-hs::-webkit-scrollbar-track{background:transparent;}
  /* browsers without overflow:clip keep the old sideways-scrolling box; offset headers from its own top there */
  @media(max-width:1499.98px){ [data-oxroot]:not(.ox-hx) .ox-wrap{--ms-headh:0px;} }
   [data-oxroot] .ox-sub.ox-kf{box-shadow:inset 3px 0 0 var(--periwinkle-deep,#4b50c0);background:var(--tint-peri,#eceef9);transition:background .3s;} [data-oxroot] .ox-socb .os-tools{display:inline-flex;gap:8px;} [data-oxroot] .ox-socb .fl-btn,[data-oxroot] .ox-socb .os-cbtn{width:34px!important;height:34px!important;} [data-oxroot] .ox-socb .fl-btn svg,[data-oxroot] .ox-socb .os-cbtn svg{width:16px!important;height:16px!important;}
  [data-oxroot] .fchip.fl-warn,[data-oxroot] .fchip.fl-pwarn{color:#b54708!important;} [data-oxroot] .fchip.fl-actn,[data-oxroot] .fchip.fl-pactn{color:#b42318!important;} [data-oxroot] .fchip.fl-actn.on,[data-oxroot] .fchip.fl-pactn.on{background:#fef3f2!important;border-color:#fda29b!important;} [data-oxroot] .fchip.fl-warn.on,[data-oxroot] .fchip.fl-pwarn.on{background:#fffaeb!important;border-color:#fec84b!important;}
  /* product rows sit on the light tint; rolling over lifts the row to white */
  [data-oxroot] .ox-sub{background:color-mix(in srgb,var(--periwinkle-deep,#4b50c0) 4%,#fff);transition:background .12s;}
  html.ox-snap [data-oxroot] .ox-sub:not(:last-child){scroll-snap-align:start;} html.ox-snap [data-oxroot] .ox-subtr{scroll-snap-align:none;}
  [data-oxroot] .ox-tr.ox-pin>td{position:sticky;top:calc(var(--ms-headh,0px) + var(--ox-thh,38px));z-index:3;box-shadow:0 1px 0 var(--line-soft,#e4e7ec);}
  [data-oxroot] .ox-tr.ox-pin>td:not([style*=background]){background:#fff;}
  [data-oxroot] .ox-subh{position:relative;z-index:1;box-shadow:0 1px 0 var(--line-soft,#e4e7ec);}
  /* product headings only stick while their order row is pinned above them; otherwise they'd hang under the gap the pinned row leaves and show product rows above them */
  [data-oxroot] .ox-tr.ox-pin+.ox-subtr .ox-subh{position:sticky;top:calc(var(--ms-headh,0px) + var(--ox-thh,38px) + var(--ox-rowh,0px));}
  [data-oxroot] .ox-subs{overflow:visible!important;} [data-oxroot] .ox-subh{border-radius:12px 12px 0 0;} [data-oxroot] .ox-subs>.ox-sub:last-child{border-radius:0 0 12px 12px;}
  .ox-subs{display:flex;flex-direction:column;border:1px solid var(--line-soft,#e4e7ec);border-radius:12px;overflow:hidden;background:#fff;}
  .ox-subh,.ox-sub{display:grid;grid-template-columns:var(--oxc);align-items:center;}
  .ox-subh{background:var(--paper,#f6f5f2);border-bottom:1px solid var(--line-soft,#e4e7ec);} .ox-subh span{font-size:10.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--muted,#667085);padding:9px 14px;white-space:nowrap;} .ox-subh span.r{text-align:right;}
  .ox-sub{text-decoration:none;color:inherit;border-top:1px solid var(--paper-2,#f2f1ec);min-height:92px;} .ox-subh+.ox-sub{border-top:0;}
  .ox-sub>span{padding:12px 14px;min-width:0;} .ox-sub>.ox-stool{display:flex!important;flex-direction:row!important;align-items:center;justify-content:flex-end!important;padding:12px 12px;}
  .ox-stool .os-tools{display:inline-flex;gap:6px;} .ox-stool .fl-btn,.ox-stool .os-cbtn{width:30px!important;height:30px!important;}
  .ox-sub:has(.fl-btn.on.l-red){box-shadow:inset 3px 0 0 var(--flare,#d6453d);} .ox-sub:has(.fl-btn.on.l-amber){box-shadow:inset 3px 0 0 #e0a526;} .ox-sub>span+span{border-left:1px solid var(--paper-2,#f2f1ec);align-self:stretch;display:flex;flex-direction:column;justify-content:center;}
  .ox-sp{display:flex;align-items:center;gap:12px;} .ox-th{width:68px;height:68px;border-radius:10px;background:#fff;overflow:hidden;display:grid;place-items:center;flex:none;} .ox-th img{max-width:100%;max-height:100%;object-fit:contain;}
  .ox-sn{display:flex;flex-direction:column;gap:3px;min-width:0;} .ox-sn b{color:var(--ink,#1e2033);font-weight:700;font-size:14px;line-height:1.3;} .ox-sn small{margin:0!important;display:block;white-space:nowrap!important;overflow:hidden;text-overflow:ellipsis;max-width:none!important;height:auto!important;line-height:1.35!important;} .ox-sn{flex:1;}
  .ox-sub .ox-scol{display:flex!important;align-items:center;gap:4px;flex-wrap:wrap;} .ox-scol i{margin-right:3px;flex:none;vertical-align:-1px;width:10px;height:10px;border-radius:50%;border:1px solid rgba(0,0,0,.15);display:inline-block;}
  .ox-steps i[data-oxtip]{position:relative;cursor:default;} .ox-steps i[data-oxtip]::before{content:"";position:absolute;inset:-6px 0;}
  /* hovering a step swaps the status line underneath for that step's name + date */
  .ox-sprog{position:relative;} .ox-sprog>.ox-steptip{display:none;align-items:center;gap:6px;font-size:12.5px;font-weight:600;color:var(--ink,#1e2033);white-space:nowrap;}
  .ox-sprog.tipon>.ox-steptip{display:flex;} .ox-sprog.tipon>small{display:none!important;}
  .ox-steps i[data-oxtip]:hover{transform:scaleY(1.6);} .ox-steps i{transition:transform .12s;}
  .ox-sprog{display:flex;flex-direction:column;} .ox-sprog>.ox-steps{order:0;} .ox-sprog>small,.ox-sprog>.ox-steptip{order:1;}
  .ox-steps.c5{grid-template-columns:repeat(5,minmax(64px,1fr));} .ox-sprog[hidden]{display:none!important;} .ox-steps{display:grid;grid-template-columns:repeat(8,minmax(48px,1fr));gap:3px;margin-bottom:7px;} .ox-steps i{height:5px;border-radius:3px;background:#d0d5dd;} .ox-steps i.done{background:#12b76a;} .ox-steps i.cur{background:#f79009;} .ox-steps i.act{background:#f04438;} .ox-steps i.x{background:#fecdca;}
  .ox-sprog small{display:flex!important;align-items:center;gap:6px;font-size:12.5px!important;color:var(--ink-2,#3b3e55)!important;font-weight:600!important;margin:0!important;white-space:nowrap;} .ox-sprog small b.over{color:#c0392b;}
  .ox-spr{align-items:flex-end;text-align:right;} .ox-spr>b{font-size:15px;color:var(--ink,#1e2033);font-variant-numeric:tabular-nums;} .ox-spr small{margin:2px 0 0!important;}
  .ox-pm{display:flex;flex-direction:column;align-items:flex-end;gap:2px;margin-top:5px;} .ox-pm em{font-style:normal;font-size:11.5px;font-weight:700;color:var(--muted,#667085);white-space:nowrap;} .ox-pm em.p{color:var(--green-deep,#1d7c4d);}
  .ox-dl{display:flex;align-items:center;gap:8px;border-radius:8px;padding:6px 9px;width:fit-content;max-width:100%;} .ox-dl em{font-style:normal;font-size:10.5px;font-weight:800;text-transform:uppercase;letter-spacing:.04em;color:var(--ink-3,#5b5f77);} .ox-dl b{font-size:13px;font-weight:700;color:var(--ink,#1e2033);white-space:nowrap;}
  .ox-dl.sup{background:color-mix(in srgb,var(--blossom,#f0569f) 12%,#fff);} .ox-dl.cus{background:color-mix(in srgb,var(--spearmint,#5fd4b0) 18%,#fff);}
  .ox-sdt small{margin:5px 0 0!important;white-space:normal!important;} .ox-sdt small.crit{color:var(--flare,#e8552f)!important;font-weight:800!important;text-transform:uppercase;font-size:10.5px!important;letter-spacing:.04em;} .ox-sdt small.exp{color:#9a6200!important;font-weight:800!important;text-transform:uppercase;font-size:10.5px!important;letter-spacing:.04em;margin-left:6px;}
  .ox-sst{align-items:flex-start;}
  .ox-chip.zero{opacity:.55;}
  .ox-team{display:inline-flex;align-items:center;} .ox-tm{display:inline-flex;border-radius:50%;box-shadow:0 0 0 2px #fff;} .ox-tm+.ox-tm{margin-left:-7px;} .ox-tm.more{width:26px;height:26px;background:var(--g100,#f2f4f7);color:var(--ink-3,#5b5f77);font-size:10px;font-weight:800;display:inline-grid;place-items:center;}
  .ox-tm.c{box-shadow:0 0 0 2px #fff,0 0 0 3.5px color-mix(in srgb,var(--spearmint,#5fd4b0) 70%,#fff);}
  .ox-empty{display:flex;flex-direction:column;align-items:center;gap:6px;padding:48px 16px;color:var(--muted,#667085);text-align:center;} .ox-empty b{color:var(--ink,#1e2033);font-size:15px;} .ox-empty span{font-size:13px;}
  .ox-foot{font-size:12.5px;color:var(--muted,#667085);margin-top:10px;}`;
  const st=document.createElement('style'); st.textContent=css; document.head.appendChild(st);
  return {render,sum};
})();
