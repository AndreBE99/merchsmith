/* platform-tour.js · MSTOUR — guided tour of the platform after onboarding (Dec 2026)
   v6: each organisation type has its own tour: customer, distributor and supplier (role from ms-tour-pending.role, else the identity).
   Starts on the dashboard after onboarding ("Show me around", localStorage ms-tour-pending {org,user,go:1}, or #tour=1).
   A spotlight moves round the real page (left menu items, header) with a card beside it: what it is and what you do there.
   Back / Next / Skip, arrow keys and Esc. Menu flyouts stay closed while the tour runs.
   Wears the distributor's colourway (CSS vars from theme.js). Finished tours are remembered per person (ms-tour-done).
   API: MSTOUR.start() */
window.MSTOUR=window.MSTOUR||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
  const org=()=>{ const p=J('ms-tour-pending',{}), C=((window.ORG_DATA&&ORG_DATA.customers)||[]).find(c=>c.id===(p.org||'citrix'))||{name:p.name||'your company'}; return C; };
  const dist=()=>{ try{ return (window.MSORGD&&MSORGD.get('distributor').tradingName)||'Mojo Promotions'; }catch(e){ return 'Mojo Promotions'; } };
  const rail=k=>document.querySelector('.ms-side [data-k="'+k+'"]');
  const role=()=>{ const p=J('ms-tour-pending',{}); return p.role||(window.MSID&&MSID.current&&MSID.current())||'customer'; };
  const pname=fb=>J('ms-tour-pending',{}).name||fb;
  function distSteps(){ const N=esc(pname(dist()));
    return [
      {c:1,kick:'Welcome',t:'Welcome to '+N+'’s platform',p:'Your store, your customers, your suppliers and your orders, all in one place and in your brand. Let’s take a quick look round: it takes about a minute.',cta:'Show me'},
      {el:()=>rail('dash'),k:'dash',t:'Your dashboard',p:'Start here each day. It shows what needs you: projects awaiting approval, orders needing action, invoices and unread messages, plus how sales are going.'},
      {el:()=>rail('leads'),k:'leads',t:'Leads',p:'Enquiries from your store and contact forms land here. Reply, turn them into a project, or invite the company as a customer.'},
      {el:()=>rail('store'),k:'store',t:'Your store',p:'The store your customers see, with your range and prices. Each customer can have its own selection and pricing.'},
      {el:()=>rail('proj'),k:'proj',t:'Projects',p:'Quotes and bigger jobs for your customers: put options together, send proofs, and turn approved projects into orders.'},
      {el:()=>rail('ord'),k:'ord',t:'Orders',p:'Every order from approval to delivery: purchase orders to suppliers, proofs, dispatch and delivery, with anything that needs you flagged.'},
      {el:()=>rail('orgs'),k:'orgs',t:'Customers and suppliers',p:'Invite customers here and they get a store in your brand. Connect the suppliers you buy from, or ask Merchsmith to invite a new one.'},
      {el:()=>rail('chat'),k:'chat',t:'Chat, calendar, calls and email',p:'Message customers, suppliers and your team from any page. Your calendar, calls and sent emails sit just below.'},
      {el:()=>rail('fin'),k:'fin',t:'Finance',p:'Customer invoices and statements, supplier invoices to approve, payments and remittances. Connect Xero or your accounts software here.'},
      {el:()=>rail('sus'),k:'sus',t:'Sustainability',p:'Eco scores for your range and the impact of what each customer buys, ready for their reporting and yours.'},
      {el:()=>rail('set'),k:'set',t:'Settings',p:'Your product range, store pages, branding, sales literature for quotes, your team and their roles.'},
      {el:()=>document.querySelector('.header .headtools')||document.querySelector('.header'),t:'Notifications and your profile',p:'The bell shows what’s new. Your photo opens your profile, notification settings, this tour and sign-out.',side:'below'},
      {c:1,done:1,kick:'You’re all set',t:'That’s the tour',p:'Your Merchsmith contact is a message away if you get stuck. Where would you like to start?'}
    ]; }
  function supSteps(){ const N=esc(pname('your company'));
    return [
      {c:1,kick:'Welcome',t:'Welcome to Merchsmith',p:'This is '+N+'’s supplier account. Orders, proof requests and enquiries from every distributor you work with come here, so there’s one place to look. It takes about a minute.',cta:'Show me'},
      {el:()=>rail('dash'),k:'dash',t:'Your dashboard',p:'What needs you today, across all your distributors: open enquiries, proofs to upload, orders to fulfil and unread messages.'},
      {el:()=>rail('prod'),k:'prod',t:'Products',p:'Your products as distributors see them. Keep prices, stock and lead times up to date, see which are in the Recommended range, and track Merchsmith’s approvals and placements.'},
      {el:()=>rail('ord'),k:'ord',t:'Orders',p:'Purchase orders from distributors. Accept them, upload proofs, add dispatch and tracking, and send your invoice, all on the order.'},
      {el:()=>rail('chat'),k:'chat',t:'Chat',p:'Distributors message you here about stock, samples and quotes. Each conversation is with one distributor, so nothing gets mixed up.'},
      {el:()=>rail('cal'),k:'cal',t:'Calendar',p:'Meetings and calls with distributors and with Merchsmith.'},
      {el:()=>rail('fin'),k:'fin',t:'Finance',p:'Placement billing for featured products and promotions. You’re only charged when you choose a placement.'},
      {el:()=>rail('sus'),k:'sus',t:'Sustainability',p:'Your products’ eco scores and certifications. Distributors use these to pick greener options, so keep them current.'},
      {el:()=>rail('set'),k:'set',t:'Settings',p:'Your company profile, logo, team and what each person can do.'},
      {el:()=>document.querySelector('.header .headtools')||document.querySelector('.header'),t:'Notifications and your profile',p:'The bell shows what’s new. Your photo opens your profile, notification settings, this tour and sign-out.',side:'below'},
      {c:1,done:1,kick:'You’re all set',t:'That’s the tour',p:'Merchsmith is reviewing your account. Your Merchsmith contact is a message away in Chat if you have questions.'}
    ]; }
  function steps(){ const r=role(); if(r==='distributor') return distSteps().filter(s=>s.c||s.el()); if(r==='supplier') return supSteps().filter(s=>s.c||s.el());
    const C=org(), D=dist();
    return [
      {c:1,kick:'Welcome',t:'Welcome to '+esc(C.name)+'’s platform',p:'Everything you need to order branded merchandise with '+esc(D)+' lives here. Let’s take a quick look round: it takes about a minute.',cta:'Show me'},
      {el:()=>rail('dash'),k:'dash',t:'Your dashboard',p:'Start here. It shows what needs you (proofs to approve, invoices to pay, unread messages) and how your orders are getting on.'},
      {el:()=>rail('store'),k:'store',t:'Your store',p:'Browse the range '+esc(D)+' has picked for '+esc(C.name)+', at your prices. Add to the basket and check out, or ask for a quote.'},
      {el:()=>rail('ba'),k:'ba',t:'Brand Assets',p:'Your brand guidelines, logos, colours, fonts and images in one place. Keep them up to date: '+esc(D)+' uses exactly these on every proof and product, so everything comes out on brand, first time. Add a new logo version here and it’s used from then on.'},
      {el:()=>rail('proj'),k:'proj',t:'Projects',p:'For anything bigger: welcome packs, events, a new range. Start a project, and your account manager comes back with options and proofs to approve, all in one place.'},
      {el:()=>rail('ord'),k:'ord',t:'Orders',p:'Track every order from proof to delivery. You’re told when anything changes, and the delivery notes and invoices are here too.'},
      {el:()=>rail('sus'),k:'sus',t:'Sustainability',p:'See the impact of what '+esc(C.name)+' buys: an eco score for every product, the carbon and materials behind your orders, and your progress over time. Handy for your own sustainability reporting, and for picking greener options next time.'},
      {el:()=>rail('chat'),k:'chat',t:'Chat',p:'Message your account manager from any page. Calendar and meetings sit just below.'},
      {el:()=>rail('fin'),k:'fin',t:'Finance',p:'Invoices, statements and payments. Pay online by card or see the bank details.'},
      {el:()=>rail('set'),k:'set',t:'Settings',p:'Your team, brand, logos and delivery addresses. Admins invite colleagues here and choose what they can do.'},
      {el:()=>document.querySelector('.header .headtools')||document.querySelector('.header'),t:'Notifications and your profile',p:'The bell shows what’s new. Your photo opens your profile, notification settings and sign-out.',side:'below'},
      {c:1,done:1,kick:'You’re all set',t:'That’s the tour',p:'If you get stuck, your account manager is a message away in Chat. Where would you like to start?'}
    ].filter(s=>s.c||s.el()); }
  const doneCTA=()=>{ const r=role();
    if(r==='distributor') return '<a class="mt-b" href="Merchsmith Distributor Settings.html#tab=storerange">Build your range</a><a class="mt-b g" href="Merchsmith Organisations.html#tab=customers">Invite a customer</a>';
    if(r==='supplier') return '<a class="mt-b" href="Merchsmith Supplier Portal.html#tab=products">Your products</a><a class="mt-b g" href="Merchsmith Orders.html">Orders</a>';
    return '<a class="mt-b" href="Merchsmith Store.html">Browse the store</a><a class="mt-b g" href="Merchsmith Create Project.html#new">Start a project</a>'; };
  let S=[], i=0, w=null;
  function start(){ if(w) return; S=steps(); i=0; w=document.createElement('div'); w.className='mt';
    document.documentElement.classList.add('mt-active'); w.innerHTML='<div class="mt-dim"></div><div class="mt-hole"></div><div class="mt-card" role="dialog" aria-modal="true" aria-live="polite"></div>'; document.body.appendChild(w);
    document.addEventListener('keydown',key); addEventListener('resize',place); addEventListener('scroll',place,true);
    requestAnimationFrame(()=>{ w.classList.add('on'); draw(); }); }
  function end(done){ if(!w) return; try{ const p=J('ms-tour-pending',{}); localStorage.removeItem('ms-tour-pending'); const D=J('ms-tour-done',{}); D[(p.user||'me')]=new Date().toISOString(); localStorage.setItem('ms-tour-done',JSON.stringify(D)); }catch(e){}
    closeFly(); w.classList.remove('on'); w.classList.add('off'); document.removeEventListener('keydown',key); removeEventListener('resize',place); removeEventListener('scroll',place,true);
    document.documentElement.classList.remove('mt-active'); const x=w; w=null; setTimeout(()=>x.remove(),350); if(done) burst(); }
  const key=e=>{ if(!w) return; if(e.key==='Escape') end(false); else if(e.key==='ArrowRight'||e.key==='Enter') next(); else if(e.key==='ArrowLeft') prev(); };
  const next=()=>{ if(i>=S.length-1) return end(true); i++; draw(); }, prev=()=>{ if(i>0){ i--; draw(); } };
  // show the item's flyout menu beside the card, so they see what's inside
  function openFly(k){ closeFly(); const a=rail(k); if(!a) return; try{ a.dispatchEvent(new MouseEvent('mouseenter',{bubbles:true})); a.dispatchEvent(new MouseEvent('mouseover',{bubbles:true})); }catch(e){} }
  function closeFly(){ try{ const s=document.querySelector('.ms-side .ms-nav'); if(s) s.dispatchEvent(new MouseEvent('mouseleave')); const f=document.querySelector('.ms-fly'); if(f) f.classList.remove('open','on','show'); }catch(e){} }
  function draw(){ const s=S[i], card=w.querySelector('.mt-card'), n=S.filter(x=>!x.c).length, at=S.slice(0,i+1).filter(x=>!x.c).length;
    card.className='mt-card'+(s.c?' center':'')+(s.done?' done':''); card.style.animation='none'; void card.offsetWidth; card.style.animation='';
    card.innerHTML=`${s.c?`<div class="mt-ic">${s.done?'<svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-15"/></svg>':'<svg viewBox="0 0 24 24"><path d="M12 3l2.6 5.6L20 9.3l-4 4 1 5.7-5-2.8-5 2.8 1-5.7-4-4 5.4-.7z"/></svg>'}</div>`:''}
      ${s.kick?`<span class="mt-k">${s.kick}</span>`:`<span class="mt-k">${at} of ${n}</span>`}<h3>${s.t}</h3><p>${s.p}</p>
      ${s.c?'':`<div class="mt-dots">${S.filter(x=>!x.c).map((x,j)=>`<i class="${j<at-1?'d':j===at-1?'on':''}"></i>`).join('')}</div>`}
      <div class="mt-f">${s.done?`${doneCTA()}<button type="button" class="mt-l" data-mtx>Close</button>`
        :`${i===0?'<button type="button" class="mt-l" data-mtx>Not now</button>':'<button type="button" class="mt-l" data-mtx>Skip tour</button>'}<span class="mt-sp"></span>${i>0?'<button type="button" class="mt-b g" data-mtp>Back</button>':''}<button type="button" class="mt-b" data-mtn>${s.cta||(i===S.length-2?'Finish':'Next')}<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg></button>`}</div>`;
    card.querySelectorAll('[data-mtx]').forEach(b=>b.onclick=()=>end(!!s.done)); const nb=card.querySelector('[data-mtn]'); if(nb) nb.onclick=next; const pb=card.querySelector('[data-mtp]'); if(pb) pb.onclick=prev;
    place(); setTimeout(()=>{ const f=card.querySelector('[data-mtn],a.mt-b'); if(f) f.focus({preventScroll:true}); },50); if(s.done) burst(); }
  function place(){ if(!w) return; const s=S[i], hole=w.querySelector('.mt-hole'), card=w.querySelector('.mt-card'); const el=s&&s.el&&s.el();
    if(!el){ hole.classList.add('none'); card.style.left='50%'; card.style.top='50%'; card.style.transform='translate(-50%,-50%)'; return; }
    hole.classList.remove('none'); const r=el.getBoundingClientRect(), pad=6; hole.style.left=(r.left-pad)+'px'; hole.style.top=(r.top-pad)+'px'; hole.style.width=(r.width+pad*2)+'px'; hole.style.height=(r.height+pad*2)+'px';
    card.style.transform='none'; const cw=card.offsetWidth||340, ch=card.offsetHeight||200;
    if(s.side==='below'){ card.style.left=Math.max(16,Math.min(innerWidth-cw-16,r.right-cw))+'px'; card.style.top=(r.bottom+16)+'px'; card.dataset.arrow='up'; }
    else { const fly=document.querySelector('.ms-fly'), fr=fly&&fly.offsetParent!==null&&fly.getBoundingClientRect().width>0?fly.getBoundingClientRect():null, x=fr&&fr.right<innerWidth-cw-24?fr.right+18:r.right+20;
      card.style.left=x+'px'; card.style.top=Math.max(16,Math.min(innerHeight-ch-16,r.top+r.height/2-ch/2))+'px'; card.dataset.arrow='left'; } }
  function burst(){ if(matchMedia('(prefers-reduced-motion: reduce)').matches) return; const cs=getComputedStyle(document.documentElement), C=[cs.getPropertyValue('--periwinkle-deep').trim()||'#5860A6',cs.getPropertyValue('--periwinkle').trim()||'#8b8fe0',cs.getPropertyValue('--flare').trim()||'#FF6A4D','#ffd166','#7ef0b0'], b=document.createElement('div'); b.className='mt-conf';
    for(let n=0;n<80;n++){ const p=document.createElement('i'); p.style.cssText=`left:${50+(Math.random()-.5)*24}%;background:${C[n%C.length]};--dx:${(Math.random()-.5)*900}px;--dy:${-160-Math.random()*360}px;--r:${Math.random()*900-450}deg;animation-delay:${Math.random()*.2}s;width:${6+Math.random()*6}px;height:${8+Math.random()*8}px;border-radius:${Math.random()<.3?'50%':'2px'}`; b.appendChild(p); }
    document.body.appendChild(b); setTimeout(()=>b.remove(),3000); }
  const css=`
  html.mt-active .ms-fly{display:none!important;}
  .mt{position:fixed;inset:0;z-index:5000;pointer-events:none;} .mt>*{pointer-events:auto;}
  .mt-dim{position:fixed;inset:0;background:rgba(20,22,45,.0);transition:background .35s;} .mt.on .mt-dim{background:rgba(20,22,45,.5);} .mt-hole:not(.none)~.mt-dim,.mt.on .mt-hole:not(.none){}
  .mt-hole{position:fixed;border-radius:14px;box-shadow:0 0 0 9999px rgba(20,22,45,.5),0 0 0 3px var(--periwinkle-deep,#5860A6),0 0 24px 6px color-mix(in srgb,var(--periwinkle-deep,#5860A6) 45%,transparent);transition:left .45s cubic-bezier(.22,.61,.36,1),top .45s cubic-bezier(.22,.61,.36,1),width .45s cubic-bezier(.22,.61,.36,1),height .45s cubic-bezier(.22,.61,.36,1),opacity .3s;pointer-events:none;animation:mtGlow 1.8s ease-in-out infinite;}
  .mt-hole.none{opacity:0;} .mt-hole:not(.none)+.mt-card{} .mt:has(.mt-hole:not(.none)) .mt-dim{background:transparent;}
  .mt-card{position:fixed;width:min(360px,calc(100vw - 32px));background:#fff;border-radius:18px;padding:20px 20px 16px;box-shadow:0 24px 60px rgba(16,24,40,.32);display:flex;flex-direction:column;gap:8px;transition:left .45s cubic-bezier(.22,.61,.36,1),top .45s cubic-bezier(.22,.61,.36,1);animation:mtIn .45s cubic-bezier(.22,.61,.36,1) both;}
  .mt-card.center{width:min(460px,calc(100vw - 32px));padding:30px 28px 22px;text-align:center;align-items:center;}
  .mt-card[data-arrow="left"]::before{content:"";position:absolute;left:-7px;top:calc(50% - 7px);width:14px;height:14px;background:#fff;transform:rotate(45deg);border-radius:3px;} .mt-card.center::before{display:none;}
  .mt-card[data-arrow="up"]::before{content:"";position:absolute;top:-7px;right:28px;width:14px;height:14px;background:#fff;transform:rotate(45deg);border-radius:3px;}
  .mt-k{font-size:11.5px;font-weight:800;letter-spacing:.1em;text-transform:uppercase;color:var(--periwinkle-deep,#5860A6);}
  .mt-card h3{margin:0;font-family:var(--serif);font-weight:500;font-size:24px;line-height:1.15;color:var(--ink,#1e2033);} .mt-card.center h3{font-size:30px;}
  .mt-card p{margin:0;font-size:14.5px;line-height:1.55;color:var(--ink-2,#3b3e55);}
  .mt-ic{width:64px;height:64px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--periwinkle-deep,#5860A6) 12%,#fff);color:var(--periwinkle-deep,#5860A6);margin-bottom:4px;animation:mtPop .6s cubic-bezier(.34,1.56,.64,1) both;}
  .mt-ic svg{width:30px;height:30px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;} .mt-card.done .mt-ic{background:none;width:76px;height:76px;} .mt-card.done .mt-ic svg{width:76px;height:76px;}
  .mt-card.done circle{stroke:var(--periwinkle-deep,#5860A6);stroke-width:3;fill:color-mix(in srgb,var(--periwinkle-deep,#5860A6) 10%,#fff);stroke-dasharray:151;stroke-dashoffset:151;animation:mtDraw .8s .1s ease forwards;} .mt-card.done path{stroke:var(--periwinkle-deep,#5860A6);fill:none;stroke-width:4;stroke-linecap:round;stroke-dasharray:36;stroke-dashoffset:36;animation:mtDraw .45s .75s ease forwards;}
  .mt-dots{display:flex;gap:5px;margin:4px 0 2px;} .mt-dots i{width:7px;height:7px;border-radius:50%;background:var(--line,#d0d5dd);transition:all .3s;} .mt-dots i.d{background:color-mix(in srgb,var(--periwinkle-deep,#5860A6) 45%,#fff);} .mt-dots i.on{width:20px;border-radius:5px;background:var(--periwinkle-deep,#5860A6);}
  .mt-f{display:flex;align-items:center;gap:8px;margin-top:8px;width:100%;flex-wrap:wrap;} .mt-card.center .mt-f{justify-content:center;} .mt-sp{flex:1;}
  .mt-b{display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:14px;font-weight:800;border:0;border-radius:999px;padding:10px 18px;background:var(--periwinkle-deep,#5860A6);color:#fff!important;cursor:pointer;text-decoration:none;transition:transform .15s,filter .15s;} .mt-b:hover{filter:brightness(1.07);transform:translateY(-1px);}
  .mt-b.g{background:#fff;color:var(--ink,#1e2033)!important;box-shadow:inset 0 0 0 1.5px var(--line-soft,#e4e7ec);} .mt-b svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round;}
  .mt-l{border:0;background:none;font:inherit;font-size:13px;font-weight:700;color:var(--ink-3,#667085);cursor:pointer;padding:6px 4px;} .mt-l:hover{color:var(--ink,#1e2033);}
  .mt.off .mt-card{opacity:0;transform:scale(.96);transition:opacity .3s,transform .3s;} .mt.off .mt-hole{opacity:0;}
  .mt-conf{position:fixed;inset:0;pointer-events:none;z-index:5001;} .mt-conf i{position:absolute;top:45%;animation:mtBurst 2.5s cubic-bezier(.15,.7,.35,1) forwards;}
  @keyframes mtBurst{0%{transform:translate(0,0) rotate(0);opacity:1;}35%{transform:translate(calc(var(--dx)*.6),var(--dy)) rotate(calc(var(--r)*.5));}100%{transform:translate(var(--dx),70vh) rotate(var(--r));opacity:0;}}
  @keyframes mtIn{from{opacity:0;transform:translateY(10px) scale(.97);}to{opacity:1;}} .mt-card.center{animation-name:mtInC;} @keyframes mtInC{from{opacity:0;transform:translate(-50%,-46%) scale(.96);}to{opacity:1;transform:translate(-50%,-50%);}}
  @keyframes mtPop{from{transform:scale(.5);opacity:0;}to{transform:none;opacity:1;}} @keyframes mtDraw{to{stroke-dashoffset:0;}}
  @keyframes mtGlow{0%,100%{box-shadow:0 0 0 9999px rgba(20,22,45,.5),0 0 0 3px var(--periwinkle-deep,#5860A6),0 0 18px 4px color-mix(in srgb,var(--periwinkle-deep,#5860A6) 35%,transparent);}50%{box-shadow:0 0 0 9999px rgba(20,22,45,.5),0 0 0 3px var(--periwinkle-deep,#5860A6),0 0 30px 10px color-mix(in srgb,var(--periwinkle-deep,#5860A6) 55%,transparent);}}
  @media(prefers-reduced-motion:reduce){ .mt-card,.mt-hole,.mt-ic{animation:none!important;transition:none!important;} .mt-card.center{transform:translate(-50%,-50%);} }`;
  const css2=`
  .mt-nudge{display:flex;align-items:center;gap:14px;background:linear-gradient(135deg,color-mix(in srgb,var(--periwinkle-deep,#5860A6) 12%,#fff),#fff);border:1.5px solid color-mix(in srgb,var(--periwinkle-deep,#5860A6) 25%,#fff);border-radius:16px;padding:14px 16px;margin:0 0 18px;animation:mtIn .5s cubic-bezier(.22,.61,.36,1) both;transition:opacity .3s,transform .3s;}
  .mt-nudge.out{opacity:0;transform:translateY(-6px);} .mt-nudge>div{flex:1;min-width:0;} .mt-nudge b{display:block;font-size:15px;color:var(--ink,#1e2033);} .mt-nudge span{font-size:13.5px;color:var(--ink-3,#667085);}
  .mt-ni{width:42px;height:42px;border-radius:12px;background:#fff;display:grid;place-items:center;color:var(--periwinkle-deep,#5860A6);flex:none;box-shadow:0 2px 8px rgba(20,22,45,.08);} .mt-ni svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linejoin:round;}
  .mt-nx{border:0;background:none;font-size:22px;line-height:1;color:var(--ink-3,#667085);cursor:pointer;padding:4px 6px;border-radius:8px;} .mt-nx:hover{background:rgba(0,0,0,.05);color:var(--ink,#1e2033);}
  @media(max-width:640px){ .mt-nudge{flex-wrap:wrap;} }`;
  const st=document.createElement('style'); st.textContent=css+css2; document.head.appendChild(st);
  // auto-start after onboarding (or #tour=1), once the menu is on the page
  const want=()=>/[#&]tour=1\b/.test(location.hash)||(J('ms-tour-pending',null)||{}).go;
  // dashboard nudge for new customers: their first four weeks after setup, until they take the tour or close it
  function nudge(){ try{ const R=window.MSID&&MSID.current&&MSID.current(); if(!['customer','distributor','supplier'].includes(R)) return; if(!/Home\.html/i.test(decodeURIComponent(location.pathname))) return; if(document.querySelector('.mt-nudge')) return;
      const me=(MSID.get&&MSID.get().who)||'me', fins=R==='customer'?Object.values(J('ms-onboard-v2',{}).orgs||{}):Object.values(J(R==='distributor'?'ms-donb':'ms-sonb',{})), fin=fins.map(o=>o&&o.finished).filter(Boolean).sort().pop();
      if(!fin||Date.now()-new Date(fin)>28*864e5||J('ms-tour-done',{})[me]||J('ms-tour-nudge-off',{})[me]) return;
      const m=document.getElementById('main')||document.querySelector('.main'); if(!m) return; const b=document.createElement('div'); b.className='mt-nudge';
      b.innerHTML='<span class="mt-ni"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg></span><div><b>New here? Take a 1-minute tour</b><span>'+({distributor:'See where everything is: leads, your store, projects, orders, customers and suppliers.',supplier:'See where everything is: your products, orders from distributors, chat and finance.'}[R]||'See where everything is: your store, brand assets, projects, orders and more.')+'</span></div><button type="button" class="mt-b" data-mtgo>Show me around</button><button type="button" class="mt-nx" aria-label="Hide this" title="Hide this">×</button>';
      m.prepend(b); b.querySelector('[data-mtgo]').onclick=()=>{ b.remove(); start(); };
      b.querySelector('.mt-nx').onclick=()=>{ const o=J('ms-tour-nudge-off',{}); o[me]=new Date().toISOString(); try{ localStorage.setItem('ms-tour-nudge-off',JSON.stringify(o)); }catch(e){} b.classList.add('out'); setTimeout(()=>b.remove(),300); }; }catch(e){} }
  const boot=()=>{ setTimeout(nudge,600); if(!want()) return; let n=0; const iv=setInterval(()=>{ if(document.querySelector('.ms-side [data-k]')||++n>40){ clearInterval(iv); history.replaceState(null,'',location.href.replace(/&?tour=1/,'').replace(/#$/,'')); setTimeout(start,500); } },100); };
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',boot):boot();
  return {start,end};
})();
