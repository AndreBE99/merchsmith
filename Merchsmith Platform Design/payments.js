/* ============================================================
   payments.js — card / bank payments against pro formas and VAT invoices (Oct 2026).
   Rules (agreed with Merchsmith):
   · Distributors only accept COMMERCIAL cards, so every card payment carries the card fee
     (Finance → Integrations → Stripe %; UK/EU vs non-UK).
   · The fee is never added to an issued VAT invoice: each successful card payment raises its
     own fee VAT invoice (INV-1051-F1), tax point = payment date, listing what it paid.
   · Switching an unpaid pro forma from bank transfer to card issues a revision
     (PF-53001-R2, R1 superseded) showing the estimated card fee.
   · Invoices can be part paid; balances carry on, the fee applies only to the card amount.
   · Credit notes against card-paid invoices refund the fee in proportion.
   Stores: ms-payments [payment], ms-pf-rev {orderId:[{rev,at,method,by}]}
   window.MSPAY: outstanding(cust) · paidOn(doc) · pfNo(o) · revise(o,method) · revs(o) · feePct(region)
                 pay({items,method,region,by}) · receive({cust,items,method,at,ref,by,note,writeOff}) · feeDoc(p) · paymentsFor(doc) · feeShare(doc) · payUrl(cust,doc)
   ============================================================ */
window.MSPAY=window.MSPAY||(function(){
  const J=(k,f)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?f:v; }catch(e){ return f; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  const r2=n=>Math.round((+n||0)*100)/100, pad2=n=>String(n).padStart(2,'0');
  const fD=d=>d?new Date(d).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric'}):'';
  const O=()=>window.MSOrders;
  const ops=()=>J('ms-order-ops',{});
  const VRo=o=>o.vatRate!=null?+o.vatRate:0.2;
  const onAcc=o=>!!o.onAccount||/\d+\s*days/i.test(o.payment||'');
  const termsDays=o=>{ const m=String(o.payment||'').match(/(\d+)\s*days/i); return m?+m[1]:30; };
  const PROJ_BASE=o=>window.MSPRO?MSPRO.number('order:'+o.id):String(o.ref).replace('MS-','PF-');

  /* ---- card fee ---- */
  function feePct(region){ try{ const s=window.MSINT&&MSINT.stripe(); if(s&&s.fee) return (region==='noneu'?+s.fee.intl:+s.fee.uk)||(region==='noneu'?3:1.5); }catch(e){} return region==='noneu'?3:1.5; }
  const feeFor=(amt,region)=>r2((+amt||0)*feePct(region)/100);

  /* ---- ledger ---- */
  const all=()=>J('ms-payments',[]);
  const paymentsFor=doc=>all().filter(p=>p.status==='paid'&&(p.items||[]).some(i=>i.doc===doc));
  const paidOn=doc=>r2(all().filter(p=>p.status==='paid').reduce((a,p)=>a+(p.items||[]).filter(i=>i.doc===doc).reduce((q,i)=>q+(+i.amount||0),0),0));
  // share of card fees paid against a document (gross), for proportional refunds
  function feeShare(doc){ let s=0; all().filter(p=>p.status==='paid'&&p.method==='card'&&p.fee).forEach(p=>{ const T=(p.items||[]).reduce((a,i)=>a+(+i.amount||0),0); (p.items||[]).filter(i=>i.doc===doc).forEach(i=>{ s+=T?p.fee.gross*(+i.amount||0)/T:0; }); }); return r2(s); }

  /* ---- pro forma revisions ---- */
  const revs=o=>(J('ms-pf-rev',{})[o.id])||[];
  const curRev=o=>{ const R=revs(o); return R.length?R[R.length-1]:null; };
  const pfNo=o=>{ const R=curRev(o); return PROJ_BASE(o)+(R&&R.rev>1?'-R'+R.rev:''); };
  function revise(o,method,by){ const A=J('ms-pf-rev',{}), R=A[o.id]||[]; const prev=R.length?R[R.length-1]:{rev:1,method:o.method||(/card/i.test(o.payment||'')?'card':'bacs')};
    if(prev.method===method) return prev; const rec={rev:(prev.rev||1)+1,at:new Date().toISOString(),method,by:by||'',supersedes:PROJ_BASE(o)+(prev.rev>1?'-R'+prev.rev:'')};
    A[o.id]=R.length?R.concat(rec):[{rev:1,at:o.placedAt||new Date().toISOString(),method:prev.method},rec]; P('ms-pf-rev',A); return rec; }

  /* ---- what an order owes ---- */
  function orderMoney(o){ const VR=VRo(o), L=o.lines||[], x=ops()[o.id]||{lines:[]}, XL=x.lines||[];
    const lnNet=l=>r2((+l.unit||0)*(+l.qty||0)), lnGross=l=>r2(lnNet(l)*(1+VR));
    const exRows=l=>{ const R=(l.charges||[]).filter(c=>+c.amt).map(c=>+c.amt); if(+l.deliveryCost) R.push(+l.deliveryCost); return R; };
    const exGross=l=>r2(exRows(l).reduce((a,v)=>a+v,0)*(1+VR));
    const linesGross=r2(L.filter((l,i)=>!(XL[i]&&XL[i].cancelled)).reduce((a,l)=>a+lnGross(l),0)), delivNet=parseFloat(String(o.delivery||'').replace(/[^0-9.]/g,''))||0;
    const oGross=o.gross!=null&&+o.gross>0?+o.gross:r2(linesGross+delivNet*(1+VR)), extras=Math.max(0,r2(oGross-linesGross));
    const disp=L.map((l,i)=>({l,i,L:XL[i]||{}})).filter(m=>m.L.tracking&&!m.L.cancelled);
    const lastIdx=disp.length&&disp.length===L.filter((l,i)=>!(XL[i]&&XL[i].cancelled)).length?disp.slice().sort((a,b)=>new Date(b.L.tracking.at)-new Date(a.L.tracking.at))[0].i:-1;
    const rest=r2(extras-L.reduce((a,l)=>a+exGross(l),0));
    const inv=disp.map(m=>{ const g=r2(lnGross(m.l)+exGross(m.l)+(m.i===lastIdx&&Math.abs(rest)>0.005?rest:0)), no=String(o.ref).replace('MS-','INV-')+'-'+pad2(m.i+1), due=new Date(new Date(m.L.tracking.at).getTime()+termsDays(o)*864e5);
      return {kind:'vat',doc:no,orderId:o.id,line:m.i,name:m.l.name,project:m.l.project||o.project||'',gross:g,issued:m.L.tracking.at,due:due.toISOString(),flagPaid:!!(m.L.invPaid||x.paid)}; });
    // VAT invoices for cancellation charges kept (order-detail.js · L.cancelled.inv)
    L.forEach((l,i)=>{ const C=(XL[i]||{}).cancelled, ci=C&&C.inv; if(!ci) return; inv.push({kind:'vat',doc:ci.no,orderId:o.id,line:i,name:'Cancellation charge · '+l.name,project:l.project||o.project||'',gross:+ci.gross,issued:ci.at,due:new Date(new Date(ci.at).getTime()+termsDays(o)*864e5).toISOString(),flagPaid:!!((XL[i]||{}).invPaid||x.paid)}); });
    if(x.cxOrder&&x.cxOrder.inv){ const ci=x.cxOrder.inv; inv.push({kind:'vat',doc:ci.no,orderId:o.id,line:-1,name:'Charges kept after cancellation',project:o.project||'',gross:+ci.gross,issued:ci.at,due:new Date(new Date(ci.at).getTime()+termsDays(o)*864e5).toISOString(),flagPaid:!!(x.cxOrder.invPaid||x.paid)}); }
    return {oGross,inv,x}; }

  /* ---- outstanding documents for a customer ---- */
  function outstanding(cust){ const L=[]; ((O()&&O().getOrders())||[]).filter(o=>(o.customer||'citrix')===cust).forEach(o=>{ const M=orderMoney(o), x=M.x, CX=o.status==='cancelled';   // cancelled orders: only invoices for charges kept
      if(CX) M.inv.filter(v=>/-C$/.test(v.doc)&&!v.flagPaid).forEach(v=>{ const paid=paidOn(v.doc), bal=r2(v.gross-paid); if(bal<=0.004) return; L.push(Object.assign(v,{ref:o.ref,paid,balance:bal,status:new Date(v.due)<new Date()?'overdue':paid>0?'part':'due',label:'VAT invoice'})); });
      else if(!onAcc(o)){ const pd=!!(x.paid||(x.bacs&&x.bacs.paid)||(/card/i.test(o.payment||'')&&!(curRev(o)&&curRev(o).method!=='card'))||o.method==='card'&&!curRev(o));
        if(!pd){ const no=pfNo(o), paid=paidOn(no)+(curRev(o)&&curRev(o).rev>1?revs(o).slice(0,-1).reduce((a,r)=>a+paidOn(PROJ_BASE(o)+(r.rev>1?'-R'+r.rev:'')),0):0), bal=r2(M.oGross-paid);
          if(bal>0.004) L.push({kind:'pf',doc:no,orderId:o.id,ref:o.ref,project:o.project||'',gross:M.oGross,paid:r2(paid),balance:bal,issued:o.placedAt||o.placed,due:'',status:paid>0?'part':'due',label:'Pro forma'}); } }
      else M.inv.forEach(v=>{ if(v.flagPaid) return; const paid=paidOn(v.doc), bal=r2(v.gross-paid); if(bal<=0.004) return; const od=new Date(v.due)<new Date();
        L.push(Object.assign(v,{ref:o.ref,paid,balance:bal,status:od?'overdue':paid>0?'part':'due',label:'VAT invoice'})); });
      addl(o,x,L); bals(o,x,L); });
    return L.sort((a,b)=>(a.status==='overdue'?0:1)-(b.status==='overdue'?0:1)||new Date(a.due||a.issued)-new Date(b.due||b.issued)); }

  // additional invoices on an order (order-detail.js · x.invX): pay = account | card | bank; type = vat | proforma. Unpaid ones are payable like any other document.
  // amendment balances (order-detail.js · x.balance type 'due' with no invoice): payable like any other document, ref AMD-<order>-<n>
  const balDoc=(o,b,k)=>b.no||('AMD-'+String(o.ref).replace(/\D/g,'')+'-'+(k+1));
  function bals(o,x,L){ (x.balance||[]).forEach((b,k)=>{ if(b.type!=='due'||b.inv||b.status==='paid') return; const doc=balDoc(o,b,k), paid=paidOn(doc), bal=r2((+b.amount||0)-paid); if(bal<=0.004) return;
      L.push({kind:'bal',bi:k,doc,orderId:o.id,ref:o.ref,name:'Amendment · '+(b.name||''),project:o.project||'',gross:+b.amount,paid,balance:bal,issued:b.at,due:'',status:paid>0?'part':'due',label:'Amendment balance'}); }); }
  function addl(o,x,L){ (x.invX||[]).forEach(c=>{ if(c.status==='paid') return; const paid=paidOn(c.no), bal=r2((+c.gross||0)-paid); if(bal<=0.004) return;
      const acc=c.pay?c.pay==='account':(c.status==='on account'||onAcc(o)), due=acc?new Date(new Date(c.at).getTime()+termsDays(o)*864e5).toISOString():'', od=acc&&new Date(due)<new Date();
      L.push({kind:'ai',doc:c.no,orderId:o.id,ref:o.ref,name:c.desc||'',project:o.project||'',gross:+c.gross,paid,balance:bal,issued:c.at,due,status:od?'overdue':paid>0?'part':'due',label:c.type==='proforma'?'Pro forma':'VAT invoice',pay:c.pay||(acc?'account':'')}); }); }

  /* ---- take a payment ---- */
  function nextFeeNo(ref){ const n=all().filter(p=>p.fee&&p.fee.no&&p.fee.no.indexOf(String(ref).replace('MS-','INV-')+'-F')===0).length+1; return String(ref).replace('MS-','INV-')+'-F'+n; }
  function settle(items,now,how,by,fee){ const X=ops(); const HOW=how==='card'?'card':how; items.forEach(i=>{ const o=((O()&&O().getOrders())||[]).find(z=>z.id===i.orderId); if(!o) return; const x=X[o.id]=X[o.id]||{v:2,lines:[]}; const M=orderMoney(o);
        if(i.kind==='pf'){ if(paidOn(i.doc)>=r2(M.oGross)-0.004||+i.amount>=+i.balance-0.004){ x.paid=true; x.paidBy=HOW; x.paidAt=now; } }
        else if(i.kind==='bal'){ const b=(x.balance||[])[i.bi!=null?i.bi:-1]||(x.balance||[]).find((z,k)=>balDoc(o,z,k)===i.doc); if(b&&paidOn(i.doc)>=(+b.amount||0)-0.004){ b.status='paid'; b.paidAt=now; b.method=how==='card'?'Card':how; } }
        else if(i.kind==='ai'){ const c=(x.invX||[]).find(z=>z.no===i.doc); if(c&&paidOn(i.doc)>=(+c.gross||0)-0.004){ c.status='paid'; c.paidAt=now; c.paidBy=HOW; (x.balance||[]).forEach(b=>{ if(b.inv===c.no) b.status='paid'; });
          if(c.type==='proforma'&&!c.vatInv){ c.vatInv={no:c.no.replace(/^PF-/,'INV-').replace(/-R\d+$/,''),at:now}; (x.activity=x.activity||[]).unshift({at:now,who:'Merchsmith',t:'VAT invoice '+c.vatInv.no+' issued for paid pro forma '+c.no}); try{ if(window.MSINT&&MSINT.sync) MSINT.sync('inv',c.vatInv.no,now); }catch(e){} } } }   // a paid additional pro forma gets its VAT invoice (same number, INV- prefix)
        else if(i.kind==='vat'&&M.inv.find(z=>z.doc===i.doc&&z.line===-1)){ if(paidOn(i.doc)>=(M.inv.find(z=>z.doc===i.doc).gross)-0.004) x.cxOrder=Object.assign(x.cxOrder||{},{invPaid:true,invPaidAt:now}); }
        else if(i.kind==='vat'){ const v=M.inv.find(z=>z.doc===i.doc); if(v&&paidOn(i.doc)>=v.gross-0.004){ x.lines=x.lines||[]; x.lines[v.line]=Object.assign(x.lines[v.line]||{},{invPaid:true,invPaidAt:now}); } }
        (x.activity=x.activity||[]).unshift({at:new Date().toISOString(),who:by||'Customer',t:(how==='Write-off'?'Wrote off ':'Paid ')+i.doc+(how==='Write-off'?'':' by '+String(HOW).toLowerCase())+' · £'+(+i.amount).toFixed(2)+(fee?' · card fee invoice '+fee.no:'')}); });
      P('ms-order-ops',X); }
  // money received outside the card flow (bank transfer, cheque, cash…) or a write-off: recorded as paid on the date received, settles the documents
  // opt: {cust, items:[{doc,orderId,kind,bi,amount,balance}], method, at (ISO date received), ref, by, note, writeOff:{reason}, recId}
  function receive(opt){ const items=(opt.items||[]).filter(i=>+i.amount>0); if(!items.length) return null; const T=r2(items.reduce((a,i)=>a+(+i.amount),0)), at=opt.at||new Date().toISOString(), how=opt.writeOff?'Write-off':(opt.method||'Bank transfer');
    const p={id:'pay'+Date.now().toString(36)+Math.random().toString(36).slice(2,5),at,method:how,items,total:T,fee:null,status:'paid',by:opt.by||'',takenBy:opt.by||'',ref:opt.ref||'',note:opt.note||'',cust:opt.cust||'citrix',recId:opt.recId||'',writeOff:opt.writeOff||null,manual:true};
    const A=all(); A.unshift(p); P('ms-payments',A); settle(items,at,how,opt.by);
    try{ if(window.MSINT&&MSINT.sync&&!opt.writeOff) MSINT.sync('pay',p.id,at); }catch(e){}
    return p; }
  function pay(opt){ const items=(opt.items||[]).filter(i=>+i.amount>0); if(!items.length) return null; const T=r2(items.reduce((a,i)=>a+(+i.amount),0)), card=opt.method==='card';
    const ord=((O()&&O().getOrders())||[]).find(o=>o.id===items[0].orderId)||{ref:'MS-0000'}, now=new Date().toISOString();
    const fg=card?feeFor(T,opt.region):0, fee=card&&fg?{no:nextFeeNo(ord.ref),gross:fg,net:r2(fg/1.2),vat:r2(fg-r2(fg/1.2)),pct:feePct(opt.region)}:null;
    const p={id:'pay'+Date.now().toString(36),at:now,method:opt.method,region:opt.region||'uk',items,total:T,fee,status:card?'paid':'pending',by:opt.by||'',email:opt.email||'',takenBy:opt.takenBy||'',ref:opt.ref||('PAY-'+Date.now().toString().slice(-6)),cust:opt.cust||'citrix'};
    const A=all(); A.unshift(p); P('ms-payments',A);
    if(card){ settle(items,now,'card',opt.by,fee);
      // accounting software: the fee invoice and the payment (allocated across the documents it paid) sync like any other invoice / payment
      try{ if(window.MSINT&&MSINT.sync){ if(fee) MSINT.sync('inv',fee.no,now); MSINT.sync('pay',p.id,now); } }catch(e){}
      try{ if(window.MSNOTIF) MSNOTIF.push('distributor',{ev:'invoice_paid',title:'Card payment received · £'+T.toFixed(2),body:items.map(i=>i.doc).join(', ')+(fee?' · fee invoice '+fee.no:''),href:'Merchsmith Finance.html#sub=cust'}); }catch(e){} }
    return p; }

  /* ---- card fee VAT invoice ---- */
  function feeDoc(p){ if(!window.MSPRO||!p||!p.fee) return ''; const ord=((O()&&O().getOrders())||[]).find(o=>o.id===p.items[0].orderId)||{};
    const cust=((window.ORG_DATA&&ORG_DATA.customers)||[]).find(c=>c.id===(p.cust||'citrix'))||{name:'Citrix'}, acct=J('ms-cust-account',{})[p.cust||'citrix']||{};
    return MSPRO.render({kind:'vat',no:p.fee.no,date:fD(p.at),dueOn:'',paid:true,paidOn:fD(p.at)+' by card',orderRef:ord.ref||'—',po:ord.po||'',terms:'Paid by card',
      invoiceTo:{name:cust.name||'Citrix',lines:String(ord.billing&&typeof ord.billing==='string'?ord.billing:(ord.address||'')).split(/,\s*/).filter((z,k)=>!(k===0&&z===(cust.name||'Citrix')))},
      customer:Object.assign({name:p.by||ord.placedBy||''},MSPRO.person(p.by||ord.placedBy)),custVat:acct.vatNo||'',
      notes:'Card payment of £'+p.total.toFixed(2)+' on '+fD(p.at)+' for: '+p.items.map(i=>i.doc+' (£'+(+i.amount).toFixed(2)+')').join(', ')+'.',
      items:[{name:'Card payment fee',sku:'',qty:1,unit:p.fee.net,amount:p.fee.net,branding:p.fee.pct+'% of £'+p.total.toFixed(2)+' paid by commercial card',colours:[],subs:[]}],
      net:p.fee.net,vat:p.fee.vat,vatRate:.2,gross:p.fee.gross,payRef:p.ref}); }

  const hash=s=>[...String(s)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7).toString(36);
  const payUrl=(cust,doc,guest)=>{ const qs='a='+encodeURIComponent(cust||'citrix')+'&k='+hash((cust||'citrix')+'|ms')+(doc?'&d='+encodeURIComponent(doc):''); return 'Merchsmith Pay.html?'+qs+(guest?'&guest=1':'')+'#'+qs; };   // also in the hash: some viewers drop the query string
  const tokenOk=(cust,t)=>t===hash((cust||'citrix')+'|ms');
    // card on invoices / pro formas: Finance › Integrations (accepted + minimum amount)
  const cardOk=amt=>!window.MSINT||!MSINT.cardOnInvoices||MSINT.cardOnInvoices(amt);
  return {cardOk,receive,outstanding,paidOn,pfNo,revise,revs,curRev,feePct,feeFor,pay,feeDoc,paymentsFor,feeShare,payUrl,tokenOk,orderMoney,all};
})();
