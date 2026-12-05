/* ============================================================
   subinv-doc.js — Merchsmith → distributor invoice PDF (Nov 2026)
   A4 portrait, print-ready, same document family as the pro forma / quote
   (EB Garamond + Mulish, header rule, meta grid, totals, footer) but issued by
   MERCHSMITH, so it always wears the Merchsmith mark and periwinkle — never the
   distributor's colourway.
   Two kinds:
     • subscription — monthly, in advance: plan base + any extra seats, billing period
     • onboarding   — one-off fee on sign-up, non-refundable
   window.MSSUBINV.render(data) → full HTML document string
   data: { kind:'subscription'|'onboarding', no, date:Date, period:[from,to]|null,
           status:'paid'|'failed'|'due', paidOn, cur:'£', net, vat, vatRate, gross,
           lines:[{desc, sub, qty, unit, amount}], account:{name, id, plan, seats},
           billTo:{company, lines[], vat, email, po}, method:'Visa ···· 4242', methodType:'card'|'bacs'|'',
           autoPrint }
   ============================================================ */
window.MSSUBINV=window.MSSUBINV||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const C='#5860A6';  // Merchsmith periwinkle-deep (tokens.css) — the platform's own documents
  const MS={ legal:'Merchsmith Ltd', companyNo:'14827391', vat:'GB 412 7390 21',
    addr:['Unit 4, The Tannery','91 Kirkstall Road','Leeds LS3 1HS','United Kingdom'],
    email:'billing@merchsmith.com', web:'merchsmith.com' };
  const fD=x=>x?new Date(x).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
  function logo(){ try{ if(window.MSLOGOS&&MSLOGOS.svg){ let h=MSLOGOS.svg('Merchsmith',34);
      h=h.replace(/var\(--periwinkle-deep,[^)]*\)/g,C).replace(/src="([^"]+)"/g,(m,u)=>{ try{ return 'src="'+new URL(u,location.href).href+'"'; }catch(e){ return m; } });
      return h; } }catch(e){}
    return `<span style="font:600 22pt 'EB Garamond',Georgia,serif;color:${C}">merchsmith</span>`; }

  function render(D){
    const cur=D.cur||'£', m=v=>cur+(+v||0).toLocaleString('en-GB',{minimumFractionDigits:2,maximumFractionDigits:2});
    const ONB=D.kind==='onboarding', vr=Math.round((D.vatRate!=null?D.vatRate:0.2)*100);
    const ST={paid:['Paid'+(D.paidOn?' · '+fD(D.paidOn):''),'ok'],failed:['Payment failed','bad'],due:['Due '+fD(D.dueOn||D.date),'open']}[D.status||'paid'];
    const A=D.account||{}, B=D.billTo||{};
    const meta=[['Invoice date',fD(D.date)],
      ONB?['Charge','One-off · on sign-up']:['Billing period',D.period?fD(D.period[0])+' – '+fD(D.period[1]):'—'],
      ['Account',A.name],
      ['Plan',A.plan?A.plan+' plan'+(A.seats?' · '+A.seats+' seats included':''):'—'],
      ['Payment',D.method||'Not set up'],
      ['Your reference',B.po||'—']];
    const rows=(D.lines||[]).map((l,i)=>`<tr><td class="n">${String(i+1).padStart(2,'0')}</td><td><b>${esc(l.desc)}</b>${l.tag?` <span class="tag">${esc(l.tag)}</span>`:''}${l.sub?`<div class="ls">${esc(l.sub)}</div>`:''}</td><td class="r">${(+l.qty||1).toLocaleString('en-GB')}</td><td class="r">${m(l.unit!=null?l.unit:l.amount)}</td><td class="r">${m(l.amount)}</td></tr>`).join('');
    const payTxt=D.status==='failed'
      ?`We couldn’t take this payment from ${esc(D.method||'your payment method')}. We’ll retry automatically; to avoid your account being suspended, update your payment method in <b>Settings › Billing</b>.`
      :D.status==='due'
      ?(D.methodType==='bacs'?`This will be collected by Direct Debit from ${esc(D.method)} on ${fD(D.dueOn||D.date)}. You’ll be emailed at least 3 working days before.`:D.method?`This will be charged to ${esc(D.method)} on ${fD(D.dueOn||D.date)}.`:`Add a card or Direct Debit in <b>Settings › Billing</b> so this can be collected.`)
      :`Paid in full${D.paidOn?' on '+fD(D.paidOn):''} by ${esc(D.method||'card')}. Nothing more to pay — keep this invoice for your records.`;
    const note=ONB
      ?`<div class="nb"><h4>About this charge</h4><p>A one-off fee for setting up your Merchsmith platform: your store and domain, brand and colourway, supplier connections and onboarding for your team. It is charged once, when you sign up, alongside your first month. <b>This fee is non-refundable</b>, including if you cancel your subscription.</p></div>`
      :`<div class="nb"><h4>About your subscription</h4><p>Charged monthly in advance on your billing date. Your plan includes the whole platform; only the base, included seats and the rate for extra seats change between plans. Seats are counted on the billing date — customer and supplier users are never billed. Manage your plan and team in <b>Settings › Subscription</b>.</p></div>`;
    return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(window.MSDOCNAME?MSDOCNAME.make({co:(D.account&&D.account.name)||(D.billTo&&D.billTo.company)||'',type:ONB?'Onboarding Invoice':'Subscription Invoice',no:D.no}):(ONB?'Onboarding invoice':'Subscription invoice')+' '+D.no)}</title>
<link href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;500&family=Mulish:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
@page{size:A4;margin:0}
*{box-sizing:border-box} html,body{margin:0;background:#fff} body{font:9.5pt/1.45 Mulish,Arial,sans-serif;color:#23232a;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.page{width:210mm;min-height:297mm;padding:13mm 15mm 10mm;display:flex;flex-direction:column;background:#fff;margin:0 auto}
@media screen{html,body{background:#e9e8e4} .wrap{padding:18px 0 40px} .page{box-shadow:0 6px 24px rgba(0,0,0,.14)}}
.bar{position:sticky;top:0;z-index:5;display:flex;justify-content:center;gap:10px;padding:10px;background:#e9e8e4}
.bar button{font:700 13px Mulish,Arial,sans-serif;border:0;border-radius:9px;padding:9px 16px;cursor:pointer;background:${C};color:#fff} .bar button.g{background:#fff;color:${C};border:1.5px solid #d6d5d0}
@media print{.bar{display:none} .wrap{padding:0}}
.hd{display:flex;justify-content:space-between;align-items:center;gap:20px;padding-bottom:10px;border-bottom:2.5px solid ${C};margin-bottom:14px}
.hd .tt{text-align:right} .hd h1{font:500 23pt/1.05 'EB Garamond',Georgia,serif;margin:0;letter-spacing:-.01em} .hd .sub{font-size:7.5pt;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:${C};margin-top:5px}
.st{display:inline-block;margin-top:6px;font-size:8pt;font-weight:800;border-radius:999px;padding:3px 10px} .st.ok{background:#e2f0e9;color:#2e7a57} .st.bad{background:#fee4e2;color:#b42318} .st.open{background:#f1f0ec;color:#44444c}
.meta{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));column-gap:16px;row-gap:7px;margin-bottom:14px}
.meta div{padding:0 0 5px;border-bottom:1px solid #e4e3de;min-width:0} .meta b{font-weight:700;overflow-wrap:anywhere}
h4,.meta span{display:block;font-size:7pt;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#77767f;margin:0 0 3px}
.ads{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-bottom:16px} .ad{background:#f7f6f2;border-radius:8px;padding:10px 12px} .ad b{display:block;font-size:10.5pt;margin-bottom:1px} .ad .m{color:#77767f;font-size:8.5pt}
table{width:100%;border-collapse:collapse} th{font-size:7pt;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:#77767f;text-align:left;padding:0 6px 6px;border-bottom:1.5px solid #23232a}
td{padding:9px 6px;border-bottom:1px solid #e4e3de;vertical-align:top} td.n{color:#9a99a1;font-weight:700;width:24px} .r{text-align:right;white-space:nowrap} th.r{text-align:right}
.ls{font-size:8.5pt;color:#66656e;margin-top:2px} .tag{display:inline-block;font-size:6.5pt;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#b42318;background:#fee4e2;border-radius:999px;padding:1px 7px;vertical-align:1px}
.low{display:grid;grid-template-columns:1fr 70mm;gap:18px;margin-top:14px;align-items:start}
.tot table td{padding:5px 0;border-bottom:1px solid #eeede8} .tot .g td{font-weight:800;font-size:11pt;border-top:1.5px solid #23232a;border-bottom:0;padding-top:8px} .tot .vn{font-size:7.5pt;color:#77767f;border-bottom:0!important;padding-top:0!important} .tot .pd td{color:#2e7a57;font-weight:700} .tot .bd td{font-weight:800}
.pay{border-left:3px solid ${D.status==='failed'?'#b42318':C};padding:2px 0 2px 12px} .pay p{margin:0}
.nb{margin-top:16px;padding-top:10px;border-top:1px solid #e4e3de} .nb p{margin:0;color:#44444c;max-width:150mm}
.ft{margin-top:auto;padding-top:10px;border-top:1px solid #e4e3de;display:flex;justify-content:space-between;gap:16px;font-size:7.5pt;color:#77767f} .ft b{color:#44444c}
</style></head><body>
<div class="bar"><button onclick="print()">Print / save as PDF</button><button class="g" onclick="window.close()">Close</button></div>
<div class="wrap"><div class="page">
  <div class="hd"><div>${logo()}</div>
    <div class="tt"><h1>Tax invoice</h1><div class="sub">${ONB?'Onboarding fee':'Subscription'} · ${esc(D.no)}</div><span class="st ${ST[1]}">${esc(ST[0])}</span></div></div>
  <div class="meta">${meta.map(([k,v])=>`<div><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join('')}</div>
  <div class="ads">
    <div class="ad"><h4>From</h4><b>${esc(MS.legal)}</b>${MS.addr.map(esc).join('<br>')}<div class="m">VAT ${esc(MS.vat)} · ${esc(MS.email)}</div></div>
    <div class="ad"><h4>Bill to</h4><b>${esc(B.company||A.name)}</b>${(B.lines||[]).map(esc).join('<br>')||'<span class="m">Billing address not set</span>'}<div class="m">${[B.vat?'VAT '+esc(B.vat):'',B.email?esc(B.email):''].filter(Boolean).join(' · ')}</div></div>
  </div>
  <table><colgroup><col style="width:26px"><col><col style="width:12%"><col style="width:17%"><col style="width:16%"></colgroup><thead><tr><th></th><th>Description</th><th class="r">Qty</th><th class="r">Unit (ex VAT)</th><th class="r">Amount</th></tr></thead><tbody>${rows}</tbody></table>
  <div class="low">
    <div class="pay"><h4>${D.status==='paid'?'Payment received':D.status==='failed'?'Payment failed':'Payment'}</h4><p>${payTxt}</p></div>
    <div class="tot"><table>
      <tr><td>Subtotal</td><td class="r">${m(D.net)}</td></tr>
      <tr><td>${vr?'VAT '+vr+'%':'VAT not charged'}</td><td class="r">${m(D.vat)}</td></tr>${!vr&&D.vatNote?`<tr><td colspan="2" class="vn">${esc(D.vatNote)}</td></tr>`:''}
      <tr class="g"><td>Total</td><td class="r">${m(D.gross)}</td></tr>
      ${D.status==='paid'?`<tr class="pd"><td>Paid</td><td class="r">−${m(D.gross)}</td></tr><tr class="bd"><td>Balance due</td><td class="r">${m(0)}</td></tr>`:`<tr class="bd"><td>Balance due</td><td class="r">${m(D.gross)}</td></tr>`}
    </table></div>
  </div>
  ${note}
  <div class="ft"><div><b>${esc(MS.legal)}</b> · Company No. ${esc(MS.companyNo)} · VAT No. ${esc(MS.vat)}<br>${esc(MS.addr.join(', '))}</div><div style="text-align:right">Questions about this invoice?<br><b>${esc(MS.email)}</b></div></div>
</div></div>
${D.autoPrint?'<script>addEventListener("load",()=>setTimeout(()=>print(),400))<\/script>':''}
</body></html>`; }
  return {render, MS};
})();
