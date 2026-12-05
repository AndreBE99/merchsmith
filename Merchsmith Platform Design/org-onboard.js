/* ============================================================
   org-onboard.js · MSOBX: the shared onboarding shell for distributors and suppliers (Dec 2026)
   Same experience as the customer onboarding (onboarding.js): the real platform window behind it
   (header + left menu, faded and locked), a named stepper, animated step cards, Back / Skip / Continue
   in a fixed footer, a celebration at the end and an offer of the guided tour (platform-tour.js).
   The questions are each organisation's own: dist-onboarding.js and sup-onboarding.js supply the steps.
   Needs onboarding.js loaded first (it injects the .ob-* styles).

   MSOBX.start({root, steps:[[key,label,orgOnly,required]], short:{key:'Label'}, colours:{primary,secondary,accent},
                lockup:html, lockText, kick(first,last), tag(key), body(key), validate(key), save(key), done(key),
                mark(key,skipped), nextLabel(key), hold(key) → no Continue button, minutes, onFinish(), wire(key,api)})
   → api {draw, go, err, index, key, confetti}
   ============================================================ */
window.MSOBX=window.MSOBX||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const ARR='<svg viewBox="0 0 24 24"><path d="M9 6l6 6-6 6"/></svg>', BK='<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>';
  const DONE_IC='<div class="ob-done-ic" aria-hidden="true"><svg viewBox="0 0 52 52"><circle cx="26" cy="26" r="24"/><path d="M15 27l7 7 15-15"/></svg></div>';

  // the platform around it: faded and locked until setup is done
  function lockChrome(text){ const go=()=>{ const H=document.querySelector('.header'), S=document.querySelector('.ms-side'); if(!S||!S.isConnected) return false;
      document.documentElement.classList.add('ob-lock'); [H,S].forEach(e=>{ if(e){ e.setAttribute('inert',''); e.setAttribute('aria-hidden','true'); } });
      if(!document.querySelector('.ob-lockcap')){ const cap=document.createElement('div'); cap.className='ob-lockcap'; cap.innerHTML='<span class="ob-lk" tabindex="0"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg></span><span class="ob-lkt"><b>Your menu</b>'+esc(text||'Everything unlocks as soon as you’ve finished setting up.')+'</span>'; document.body.appendChild(cap); }
      return true; };
    if(!go()){ let n=0; const iv=setInterval(()=>{ if(go()||++n>40) clearInterval(iv); },100); } }

  // header lockup for the organisation being set up (the distributor's own logo, or Merchsmith × supplier)
  function setLockup(html){ const put=()=>{ const el=document.querySelector('.header [data-identity-lockup]')||document.querySelector('.header .brand'); if(!el) return false; el.innerHTML=html; return true; };
    put(); let n=0; const iv=setInterval(()=>{ put(); if(++n>20) clearInterval(iv); },150); window.addEventListener('ms-identity-change',()=>setTimeout(put,50)); }

  // the platform's colours while onboarding: a distributor sees its own, prepared by Merchsmith
  function setColours(c){ if(!c) return; const ds=document.documentElement.style, mix=(h,p)=>`color-mix(in srgb,${h} ${p}%,#fff)`;
    if(c.primary){ ds.setProperty('--periwinkle-deep',c.primary); ds.setProperty('--periwinkle',mix(c.primary,72)); ds.setProperty('--periwinkle-ink',`color-mix(in srgb,${c.primary} 75%,#000)`); ds.setProperty('--ob-p',c.primary); }
    if(c.secondary){ ds.setProperty('--tint-peri',c.secondary); ds.setProperty('--ob-s',c.secondary); }
    if(c.accent) ds.setProperty('--flare',c.accent); }

  function confetti(cols){ if(matchMedia('(prefers-reduced-motion: reduce)').matches) return; const w=document.createElement('div'); w.className='ob-conf';
    for(let n=0;n<90;n++){ const p=document.createElement('i'); p.style.cssText=`left:${50+(Math.random()-.5)*30}%;background:${cols[n%cols.length]};--dx:${(Math.random()-.5)*900}px;--dy:${-200-Math.random()*380}px;--r:${Math.random()*900-450}deg;animation-delay:${Math.random()*.25}s;width:${6+Math.random()*6}px;height:${8+Math.random()*8}px;border-radius:${Math.random()<.3?'50%':'2px'}`; w.appendChild(p); }
    document.body.appendChild(w); setTimeout(()=>w.remove(),3200); }

  function start(o){ const root=o.root, ST=o.steps, cols=o.colours||{};
    let i=Math.max(0,ST.findIndex(s=>s[0]!=='welcome'&&s[0]!=='finish'&&!o.done(s[0]))); if(i<0) i=0; if(!o.done('you')) i=0;
    let dir=1, prevI=-1;
    const C=[cols.primary||'#5860A6',cols.accent||'#FF6A4D','#8b8fe0','#ffd166','#7ef0b0'];
    function stepper(){ const L=ST.filter(s=>s[0]!=='welcome'&&s[0]!=='finish'), cur=ST[i][0], ci=L.findIndex(s=>s[0]===cur), pct=ci<0?(cur==='finish'?100:0):Math.round(ci/Math.max(1,L.length-1)*100);
      return `<nav class="ob-stp" aria-label="Setup steps"><div class="ob-stp-line"><i style="width:${pct}%"></i></div>${L.map((s,n)=>{ const dn=ci>n||cur==='finish'||(ci<0&&o.done(s[0])&&cur!=='welcome'), on=n===ci;
        return `<div class="ob-stp-i${dn?' done':''}${on?' on':''}${prevI>=0&&dn&&ST[prevI]&&ST[prevI][0]===s[0]?' just':''}" style="--n:${n}"><span class="ob-stp-d">${dn?'<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7"/></svg>':n+1}</span><span class="ob-stp-l">${esc((o.short||{})[s[0]]||s[1])}</span></div>`; }).join('')}</nav>`; }
    function draw(){ const [k,,org,req]=ST[i], first=i===0, last=k==='finish';
      root.innerHTML=`<div class="ob-shell${first?' welcome':''}${last?' finish':''}">${first||last?'<div class="ob-glow" aria-hidden="true"><i></i><i></i><i></i></div>':''}
        ${first?'':`<div class="ob-head"><span class="ob-kick2">${esc(o.kick(first,last))}</span>${stepper()}</div>`}
        <main class="ob-main"><section class="ob-card${first||last?' hero':''} ${dir<0?'back':''}" style="--d:${dir}">${org&&!first&&o.tag?`<span class="ob-tag">${esc(o.tag(k))}</span>`:''}${o.body(k)}<p class="ob-err" data-err hidden></p></section></main>
        ${last?'':`<footer class="ob-foot"><div class="ob-foot-in">${first?`<span class="ob-foot-t">About ${o.minutes||10} minutes</span>`:`<button class="ob-btn ghost" data-back>${BK}Back</button>`}<span class="ob-fill"></span>${!req&&!first?'<button class="ob-link" data-skip>Skip for now</button>':''}${o.hold&&o.hold(k)?'':`<button class="ob-btn" data-next>${esc(o.nextLabel(k))}${ARR}</button>`}</div></footer>`}</div>`;
      prevI=i; wire(k); window.scrollTo(0,0); }
    function err(t){ const e=root.querySelector('[data-err]'); if(!e) return; e.hidden=!t; e.textContent=t||''; if(t) e.scrollIntoView({block:'nearest',behavior:'smooth'}); }
    function go(d){ dir=d<0?-1:1; i=Math.max(0,Math.min(ST.length-1,i+d)); if(ST[i][0]==='finish'&&o.onFinish) o.onFinish(); draw(); if(ST[i][0]==='finish') confetti(C); }
    const api={draw,go,err,index:()=>i,key:()=>ST[i][0],confetti:()=>confetti(C)};
    function wire(k){ const $=s=>root.querySelector(s);
      const bk=$('[data-back]'); if(bk) bk.onclick=()=>go(-1);
      const sk=$('[data-skip]'); if(sk) sk.onclick=()=>{ o.mark(k,true); go(1); };
      const nx=$('[data-next]'); if(nx) nx.onclick=()=>{ const e=o.validate(k); if(e) return err(e); if(k!=='welcome'){ o.save(k); o.mark(k,false); } go(1); };
      if(o.wire) o.wire(k,api); }
    lockChrome(o.lockText); draw(); return api; }

  // offer of the guided tour, and entering the platform
  function tourCTA(what,name){ return `<div class="ob-tourcta"><div><b>Take a 1-minute tour?</b><span>We’ll show you around ${esc(name)}’s platform: ${esc(what)}.</span></div><div class="ob-row"><button class="ob-btn" data-tour>Show me around${ARR}</button><a class="ob-btn ghost" href="Merchsmith Home.html" data-skiptour>Skip, go to my dashboard</a></div></div>`; }
  function wireTour(root,role,org,name,user){ const enter=t=>{ try{ if(window.MSID&&MSID.set) MSID.set(role); localStorage.setItem('ms-tour-pending',JSON.stringify({role,org,name,user,at:Date.now(),go:t})); }catch(e){} };
    const tb=root.querySelector('[data-tour]'), st=root.querySelector('[data-skiptour]');
    if(tb) tb.onclick=()=>{ enter(1); document.documentElement.classList.add('ob-unlock'); setTimeout(()=>{ location.href='Merchsmith Home.html#tour=1'; },450); };
    if(st) st.onclick=()=>enter(0); }

  // shared bits of step content
  const fld=(id,l,v,o)=>`<label class="ob-f${o&&o.w?' w':''}"><span>${l}${o&&o.req?' <em>*</em>':''}</span>${o&&o.area?`<textarea data-o="${id}" rows="${o.rows||3}" placeholder="${esc(o.ph||'')}">${esc(v)}</textarea>`:`<input data-o="${id}" value="${esc(v)}"${o&&o.type?` type="${o.type}"`:''} placeholder="${esc((o&&o.ph)||'')}"${o&&o.ro?' readonly':''}>`}</label>`;
  const tog=(id,l,s,on)=>`<label class="ob-tog"><input type="checkbox" data-o="${id}"${on?' checked':''}><span><b>${l}</b>${s?`<small>${s}</small>`:''}</span></label>`;
  const ini=n=>String(n||'?').split(/\s+/).map(w=>w[0]).filter(Boolean).slice(0,2).join('').toUpperCase();
  const avatar=u=>window.MSPEOPLE&&MSPEOPLE.avHTML?MSPEOPLE.avHTML(u):`<span>${esc(ini(u&&u.n))}</span>`;
  const contactCard=(c,org)=>`<div class="ob-am"><span class="ob-av">${c.photo?`<img src="${esc(c.photo)}" alt="">`:esc(ini(c.n))}</span><div><b>${esc(c.n)}</b><small>${esc(c.title||'Onboarding')} · ${esc(org||'Merchsmith')}</small></div></div>`;
  function youHTML(u,needPw,lede){ return `<h2>Your details</h2><p class="ob-lede">${lede}</p>
      <div class="ob-avrow"><span class="ob-av lg" data-av>${u.photo?`<img src="${esc(u.photo)}" alt="">`:avatar(u)}</span><label class="ob-btn ghost">Add a photo<input type="file" accept="image/*" data-photo hidden></label></div>
      <div class="ob-grid">${fld('n','Full name',u.n||'',{req:1,w:1})}${fld('title','Job title',u.title||'',{req:1})}${fld('tel','Phone',u.tel||'',{type:'tel',req:1})}${fld('email','Email',u.email||'',{type:'email',req:1})}</div>
      ${needPw?`<div class="ob-grid">${fld('p1','Password','',{req:1,type:'password'})}${fld('p2','Confirm password','',{req:1,type:'password'})}</div><p class="ob-sm">At least 8 characters.</p>`:''}`; }
  function youValid(root,needPw){ const g=s=>{ const e=root.querySelector(`[data-o="${s}"]`); return e?e.value.trim():''; }, N=window.MSNAME;
    const np=N?N.parts(root.querySelector('[data-o="n"]')):{}; if(N&&!np.firstName) return 'Add your first name.'; if(N&&!np.lastName) return 'Add your last name.'; if(!g('n')) return 'Add your name.';
    if(!g('title')) return 'Add your job title.'; if(g('tel').replace(/\D/g,'').length<7) return 'Add a phone number.'; if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(g('email'))) return 'Add a valid email.';
    if(needPw){ if(g('p1').length<8) return 'Your password needs at least 8 characters.'; if(g('p1')!==g('p2')) return 'The two passwords don’t match.'; } return ''; }
  function youWire(root,u,onErr){ const N=window.MSNAME, P=window.MSPEOPLE, nm=root.querySelector('[data-o="n"]'); if(nm&&N) N.upgrade(nm,{pref:true,prefValue:u.pref||'',cls:'ob-f'});
    const ph=root.querySelector('[data-photo]'); if(ph) ph.onchange=async()=>{ try{ const f=ph.files[0]; let url=''; if(P&&P.readPhoto) url=await P.readPhoto(f); else url=await new Promise((res,rej)=>{ if(!f||f.size>1.5*1048576) return rej(new Error('Choose an image under 1.5 MB.')); const r=new FileReader(); r.onload=()=>res(r.result); r.readAsDataURL(f); }); u.photo=url; root.querySelector('[data-av]').innerHTML=`<img src="${url}" alt="">`; }catch(e){ onErr(e.message); } }; }
  function youRead(root,u){ const g=s=>{ const e=root.querySelector(`[data-o="${s}"]`); return e?e.value.trim():''; }, N=window.MSNAME, nm=root.querySelector('[data-o="n"]');
    const f={n:g('n'),title:g('title'),tel:g('tel'),email:g('email')}; if(N&&nm&&nm._name) Object.assign(f,N.parts(nm)); return Object.assign(u,f); }


  /* ---------- "Start again": reset this page's example only ----------
     DEVELOPER NOTE: prototype-only. Do not build the Start again button (resetButton / resetCustomer / resetLead and
     the calls in dist-onboarding.js, sup-onboarding.js and the onboarding / sign-up pages) into the real platform. */
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
  // forget what onboarding saved about these people in people.js (status, name, photo…), so their invitation is fresh again
  function dropPeople(org,keys){ const s=J('ms-people',null); if(!s||!s.users||!s.users[org]) return; (keys||[]).forEach(k=>{ delete s.users[org][String(k||'').trim().toLowerCase()]; }); P('ms-people',s); }
  function resetButton(what,fn){ if(document.querySelector('.ob-reset')) return;
    const st=document.createElement('style'); st.textContent=`.ob-reset{position:fixed;right:18px;top:calc(var(--ms-headh,64px) + 14px);z-index:80;display:inline-flex;align-items:center;gap:7px;font:inherit;font-family:var(--sans);font-size:12.5px;font-weight:800;color:var(--ink-2,#55555f);background:#fff;border:1px solid var(--line-soft,#e4e7ec);border-radius:999px;padding:7px 13px 7px 11px;cursor:pointer;box-shadow:0 4px 14px rgba(20,22,45,.1);}
      .ob-reset:hover{color:var(--ink,#23232a);border-color:var(--periwinkle,#8b8fe0);} .ob-reset svg{width:14px;height:14px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;}`;
    document.head.appendChild(st);
    const b=document.createElement('button'); b.type='button'; b.className='ob-reset'; b.title='Prototype: reset '+what+' and start this page from the beginning. Nothing else in the prototype changes.';
    b.innerHTML='<svg viewBox="0 0 24 24"><path d="M3 12a9 9 0 1 0 3-6.7"/><path d="M3 4v5h5"/></svg>Start again';
    b.onclick=()=>{ if(!confirm('Start again? This resets '+what+' so you can go through it from the beginning. Nothing else in the prototype changes.')) return; try{ fn(); }catch(e){} try{ localStorage.removeItem('ms-tour-pending'); }catch(e){} location.reload(); };
    const put=()=>{ if(document.body){ document.body.appendChild(b); return true; } return false; }; if(!put()) document.addEventListener('DOMContentLoaded',put); }

  // customer onboarding (onboarding.js, 'ms-onboard-v2'): ?org=&u= → that person; no u → the organisation's whole setup
  function resetCustomer(){ const q=new URLSearchParams(location.search), D=window.ORG_DATA||{customers:[]};
    const org=q.get('org')||localStorage.getItem('ms-cust-onboard-latest')||'citrix', u=String(q.get('u')||'').toLowerCase(), c=(D.customers||[]).find(x=>x.id===org)||{name:'this customer'};
    // the person setting up the organisation (main contact, or whoever signed up from a shared project) resets the whole setup
    const lead=J('ms-cust-lead',{})[org], signer=String(((lead||{}).signup||{}).email||'').toLowerCase();
    const extra=(J('ms-cust-new',{items:[]}).items||[]).find(x=>x.id===org), cc=extra||c, main=String(((cc.teams||[]).flatMap(t=>t.users||[]).find(x=>x.main)||{}).email||'').toLowerCase();
    const whole=!u||u===signer||u===main;
    resetButton(whole?c.name+'’s setup':'this person’s setup',()=>{ const o=J('ms-onboard-v2',{orgs:{},users:{}}); o.users=o.users||{}; o.orgs=o.orgs||{}; const keys=[];
      Object.keys(o.users).forEach(k=>{ if(k.indexOf(org+'|')!==0) return; const who=k.slice(org.length+1); if(!whole&&who!==u) return; keys.push(who); delete o.users[k]; });
      if(whole){ delete o.orgs[org];
        // quick sign-up: the details they confirmed go too (their sign-up and agreed terms stay)
        if(lead){ const A=J('ms-cust-lead',{}); if(A[org]){ A[org].checks={}; P('ms-cust-lead',A); } } }
      P('ms-onboard-v2',o); dropPeople(org,keys.filter(k=>k!==signer)); }); }

  // light sign-up from a shared project (cust-lead.js, 'ms-cust-lead'): back to invited, not signed up
  function resetLead(){ const m=location.hash.match(/[#&]org=([^&]+)/), L=J('ms-cust-lead',{});
    const id=(m&&decodeURIComponent(m[1]))||localStorage.getItem('ms-lead-current')||(Object.entries(L).sort((a,b)=>new Date(b[1].invitedAt||0)-new Date(a[1].invitedAt||0))[0]||[])[0];
    resetButton('this sign-up',()=>{ const r=L[id]; if(!r) return; const nom=r.nominee; ['signup','manage','nominee','terms'].forEach(k=>delete r[k]); P('ms-cust-lead',L);
      const o=J('ms-cust-new',{items:[]}), c=(o.items||[]).find(x=>x.id===id); if(c){ c.status=r.invitedAt?'invited':'lead';
        (c.teams||[]).forEach(t=>{ t.users=(t.users||[]).filter(x=>!(nom&&String(x.email).toLowerCase()===String(nom.email).toLowerCase()&&x.status==='invited'));
          t.users.forEach(x=>{ if(x.status==='active'&&(x.main||/admin/i.test(x.role||''))&&x.last==='Just now'){ x.status=r.invitedAt?'invited':'draft'; x.last=r.invitedAt?'Invited':'Not invited'; x.main=true; } }); });
        P('ms-cust-new',o); } }); }

  /* ---------- logo tools (Dec 2026): the same Crop and Tone (Original / Mono white / Mono black) as Settings › Branding,
     plus “Remove white background” offered when an upload has a solid white background (typically a JPEG).
     logoHTML({key,label,hint,cls,src,tone,white}) · wireLogos(root,{set(key,url), tone(key,t), white(key,bool), redraw()})
     Tone is a display setting stored next to the logo (the image itself is unchanged), as in Branding. */
  const TONES=[['original','Original'],['white','Mono white'],['black','Mono black']];
  const toneCss=t=>t==='white'?'filter:brightness(0) invert(1)':t==='black'?'filter:brightness(0)':'';
  (function(){ if(document.getElementById('oblCss')) return; const st=document.createElement('style'); st.id='oblCss'; st.textContent=`
    .obl .ob-drop{position:relative;} .obl .ob-drop.tone-white{background:#1e2033;border-color:#1e2033;}
    .obl-tools{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:8px;font-size:12px;} .obl-tools>span{color:var(--muted);font-weight:700;margin-right:2px;}
    .obl-tools button{font:inherit;font-size:12px;font-weight:700;border:1.5px solid var(--line-soft,#e4e2da);background:#fff;color:var(--ink-2,#3a3a44);border-radius:999px;padding:4px 10px;cursor:pointer;}
    .obl-tools button.on{background:var(--ob-p,var(--periwinkle-deep));border-color:var(--ob-p,var(--periwinkle-deep));color:#fff;} .obl-tools .obl-sp{flex:1;}
    .obl-bg{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px;padding:8px 10px;border-radius:10px;background:#fff8e6;border:1px solid #f3d99a;font-size:12.5px;color:#7a5a12;}
    .obl-bg b{flex:1 1 160px;} .obl-bg button{font:inherit;font-size:12px;font-weight:800;border:0;border-radius:8px;padding:5px 10px;cursor:pointer;background:var(--ob-p,var(--periwinkle-deep));color:#fff;} .obl-bg button.g{background:transparent;color:#7a5a12;text-decoration:underline;}
    .obc-scrim{position:fixed;inset:0;background:rgba(20,22,40,.5);z-index:3000;display:grid;place-items:center;padding:16px;}
    .obc-box{background:#fff;border-radius:16px;padding:18px 20px;width:min(560px,100%);box-shadow:0 20px 60px rgba(0,0,0,.25);font-family:var(--sans,Mulish,sans-serif);}
    .obc-h{display:flex;align-items:baseline;gap:10px;margin-bottom:12px;} .obc-h b{font-size:15px;} .obc-h span{font-size:12.5px;color:var(--muted);}
    .obc-stage{width:max-content;max-width:100%;margin:0 auto;padding:9px;overflow:hidden;border-radius:10px;background:#f6f5f1;user-select:none;touch-action:none;}
    .obc-wrap{position:relative;background:repeating-conic-gradient(#e6e6e6 0 25%,#fff 0 50%) 0 0/16px 16px;} .obc-wrap img{display:block;max-width:100%;max-height:340px;}
    .obc-sel{position:absolute;outline:2px solid var(--ob-p,#5860A6);box-shadow:0 0 0 9999px rgba(20,22,40,.45);cursor:move;}
    .obc-sel i{position:absolute;width:12px;height:12px;background:#fff;border:2px solid var(--ob-p,#5860A6);border-radius:3px;}
    .obc-sel i[data-h=nw]{left:-7px;top:-7px;cursor:nwse-resize;} .obc-sel i[data-h=ne]{right:-7px;top:-7px;cursor:nesw-resize;} .obc-sel i[data-h=sw]{left:-7px;bottom:-7px;cursor:nesw-resize;} .obc-sel i[data-h=se]{right:-7px;bottom:-7px;cursor:nwse-resize;}
    .obc-f{display:flex;gap:8px;margin-top:14px;align-items:center;} .obc-f .sp{flex:1;}`; document.head.appendChild(st); })();
  function logoHTML(o){ const t=o.tone||'original';
    return `<div class="obl" data-obl="${esc(o.key)}"><div class="ob-sub">${esc(o.label)}</div>
      <label class="ob-drop ${o.cls||''} tone-${t}">${o.src?`<img src="${esc(o.src)}" alt="" style="${toneCss(t)}">`:'<span>Upload</span>'}<input type="file" accept="image/*" data-oblf="${esc(o.key)}" hidden></label>
      ${o.hint?`<small class="ob-sm">${o.hint}</small>`:''}
      ${o.src&&o.white?`<div class="obl-bg"><b>This logo has a white background.</b><button type="button" data-oblbg="${esc(o.key)}">Remove white background</button><button type="button" class="g" data-oblkeep="${esc(o.key)}">Keep it</button></div>`:''}
      ${o.src?`<div class="obl-tools"><span>Tone</span>${TONES.map(([v,l])=>`<button type="button" class="${t===v?'on':''}" data-obltone="${esc(o.key)}" data-t="${v}">${l}</button>`).join('')}<span class="obl-sp"></span><button type="button" data-oblcrop="${esc(o.key)}">Crop</button></div>`:''}</div>`; }
  const loadImg=src=>new Promise((res,rej)=>{ const i=new Image(); i.onload=()=>res(i); i.onerror=rej; i.src=src; });
  // a solid white, opaque border all round = a white background (most JPEG logos)
  async function hasWhiteBg(src){ try{ const im=await loadImg(src), w=Math.min(im.naturalWidth,400), h=Math.max(1,Math.round(im.naturalHeight*w/im.naturalWidth)), cv=document.createElement('canvas'); cv.width=w; cv.height=h;
      const x=cv.getContext('2d'); x.drawImage(im,0,0,w,h); const d=x.getImageData(0,0,w,h).data; let n=0,wh=0;
      const at=(i,j)=>{ const p=(j*w+i)*4; n++; if(d[p+3]>250&&d[p]>238&&d[p+1]>238&&d[p+2]>238) wh++; };
      for(let i=0;i<w;i+=2){ at(i,0); at(i,h-1); } for(let j=0;j<h;j+=2){ at(0,j); at(w-1,j); } return n>0&&wh/n>0.9; }catch(e){ return false; } }
  // flood-fills the white from the edges (so white inside the logo stays), with a soft edge
  async function removeWhite(src){ const im=await loadImg(src), w=im.naturalWidth, h=im.naturalHeight, cv=document.createElement('canvas'); cv.width=w; cv.height=h;
    const x=cv.getContext('2d'); x.drawImage(im,0,0); const D=x.getImageData(0,0,w,h), d=D.data, seen=new Uint8Array(w*h), st=[];
    const lum=p=>Math.min(d[p],d[p+1],d[p+2]), push=(i,j)=>{ if(i<0||j<0||i>=w||j>=h) return; const k=j*w+i; if(seen[k]) return; seen[k]=1; if(lum(k*4)>=200) st.push(k); };
    for(let i=0;i<w;i++){ push(i,0); push(i,h-1); } for(let j=0;j<h;j++){ push(0,j); push(w-1,j); }
    while(st.length){ const k=st.pop(), p=k*4, v=lum(p); d[p+3]=v>=235?0:Math.round(255*(235-v)/35); if(v>=235){ const i=k%w, j=(k-i)/w; push(i+1,j); push(i-1,j); push(i,j+1); push(i,j-1); } }
    x.putImageData(D,0,0); return cv.toDataURL('image/png'); }
  // drag the box to move it, drag a corner to resize; Apply returns the cropped area as PNG (transparency kept)
  function cropLogo(src,label){ return new Promise(done=>{ const M=document.createElement('div'); M.className='obc-scrim';
    M.innerHTML=`<div class="obc-box" role="dialog" aria-label="Crop logo"><div class="obc-h"><b>Crop logo</b><span>${esc(label||'')}</span></div>
      <div class="obc-stage"><div class="obc-wrap"><img alt=""><div class="obc-sel"><i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i></div></div></div>
      <div class="obc-f"><button type="button" class="ob-btn ghost" data-c="reset">Whole image</button><span class="sp"></span><button type="button" class="ob-btn ghost" data-c="cancel">Cancel</button><button type="button" class="ob-btn" data-c="apply">Apply crop</button></div></div>`;
    document.body.appendChild(M); const img=M.querySelector('img'), sel=M.querySelector('.obc-sel'); let r={x:0,y:0,w:1,h:1}, drag=null;
    const draw=()=>{ sel.style.left=r.x*100+'%'; sel.style.top=r.y*100+'%'; sel.style.width=r.w*100+'%'; sel.style.height=r.h*100+'%'; }; img.onload=draw; img.src=src; draw();
    sel.addEventListener('pointerdown',e=>{ e.preventDefault(); const b=img.getBoundingClientRect(); drag={h:e.target.dataset.h||'move',sx:e.clientX,sy:e.clientY,r:Object.assign({},r),W:b.width,H:b.height}; sel.setPointerCapture(e.pointerId); });
    sel.addEventListener('pointermove',e=>{ if(!drag) return; const dx=(e.clientX-drag.sx)/drag.W, dy=(e.clientY-drag.sy)/drag.H, o=drag.r, m=0.04, cl=(v,lo,hi)=>Math.max(lo,Math.min(hi,v)); let {x,y,w,h}=o;
      if(drag.h==='move'){ x=cl(o.x+dx,0,1-o.w); y=cl(o.y+dy,0,1-o.h); } else { if(drag.h.includes('w')){ x=cl(o.x+dx,0,o.x+o.w-m); w=o.x+o.w-x; } if(drag.h.includes('e')) w=cl(o.w+dx,m,1-o.x); if(drag.h.includes('n')){ y=cl(o.y+dy,0,o.y+o.h-m); h=o.y+o.h-y; } if(drag.h.includes('s')) h=cl(o.h+dy,m,1-o.y); }
      r={x,y,w,h}; draw(); });
    sel.addEventListener('pointerup',()=>{ drag=null; });
    const close=v=>{ M.remove(); done(v); };
    M.addEventListener('click',e=>{ const c=e.target.dataset&&e.target.dataset.c; if(e.target===M||c==='cancel') return close(null); if(c==='reset'){ r={x:0,y:0,w:1,h:1}; draw(); return; }
      if(c==='apply'){ const nw=img.naturalWidth, nh=img.naturalHeight, sx=Math.round(r.x*nw), sy=Math.round(r.y*nh), sw=Math.max(1,Math.round(r.w*nw)), sh=Math.max(1,Math.round(r.h*nh)), cv=document.createElement('canvas'); cv.width=sw; cv.height=sh;
        cv.getContext('2d').drawImage(img,sx,sy,sw,sh,0,0,sw,sh); close(cv.toDataURL('image/png')); } }); }); }
  // h: {src(key), set(key,url), tone(key,t), white(key,bool), label(key), redraw()}
  function wireLogos(root,h,err){
    root.querySelectorAll('[data-oblf]').forEach(inp=>inp.onchange=()=>{ const fl=inp.files[0], k=inp.dataset.oblf; if(!fl) return; if(fl.size>1.5*1048576) return err&&err('That image is over 1.5 MB.');
      const rd=new FileReader(); rd.onload=async()=>{ const url=rd.result; h.set(k,url); h.white(k,await hasWhiteBg(url)); h.redraw(); }; rd.readAsDataURL(fl); });
    root.querySelectorAll('[data-obltone]').forEach(b=>b.onclick=()=>{ h.tone(b.dataset.obltone,b.dataset.t); h.redraw(); });
    root.querySelectorAll('[data-oblcrop]').forEach(b=>b.onclick=async()=>{ const k=b.dataset.oblcrop, out=await cropLogo(h.src(k),h.label?h.label(k):''); if(out){ h.set(k,out); h.redraw(); } });
    root.querySelectorAll('[data-oblbg]').forEach(b=>b.onclick=async()=>{ const k=b.dataset.oblbg; b.disabled=true; b.textContent='Removing…'; try{ h.set(k,await removeWhite(h.src(k))); }catch(e){} h.white(k,false); h.redraw(); });
    root.querySelectorAll('[data-oblkeep]').forEach(b=>b.onclick=()=>{ h.white(b.dataset.oblkeep,false); h.redraw(); }); }

  return {logoHTML,wireLogos,toneCss,cropLogo,removeWhite,hasWhiteBg,resetButton,dropPeople,resetCustomer,resetLead,start,lockChrome,setLockup,setColours,confetti,tourCTA,wireTour,fld,tog,ini,contactCard,youHTML,youValid,youWire,youRead,DONE_IC,esc};
})();
