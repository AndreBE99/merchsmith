/* ============================================================
   ms-datepicker.js — one calendar design for every date field on the platform (Nov 2026)
   Loaded on every page by theme.js. Every <input type="date"> (now or added later) opens the
   Merchsmith calendar — the same design as the project's delivery-date picker — instead of the
   browser's own. The input keeps working as before: value is YYYY-MM-DD, min / max are honoured,
   and picking a day fires 'input' and 'change'. Typing a date still works.
   Opt out: <input type="date" data-native>.  API: window.MSDP.open(input) · MSDP.close()
   (input.showPicker() opens it too.)
   ============================================================ */
window.MSDP = window.MSDP || (function(){
  const d=document, MON=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'], WD=['S','M','T','W','T','F','S'];
  const iso=x=>x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');
  const parse=v=>{ const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(v||''); return m?new Date(+m[1],+m[2]-1,+m[3]):null; };
  const ICAL="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%239aa0ad' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Crect x='3' y='4.5' width='18' height='17' rx='2.5'/%3E%3Cpath d='M3 9.5h18M8 2.5v4M16 2.5v4'/%3E%3C/svg%3E";
  const css=d.createElement('style'); css.id='msdp-css'; css.textContent=`
  /* the reference design: Merchsmith Project › delivery date picker (.datepop) */
  .msdp{position:fixed;z-index:5000;background:#fff;border:1px solid var(--line-soft,#e6e8ef);border-radius:14px;box-shadow:0 14px 40px rgba(var(--shadow-rgb,20,22,45),.2);padding:14px;width:250px;display:none;font-family:var(--sans,inherit);box-sizing:border-box;}
  .msdp.open{display:block;}
  .msdp .dp-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;}
  .msdp .dp-head button{border:0;background:none;cursor:pointer;width:28px;height:28px;border-radius:8px;display:grid;place-items:center;color:var(--ink,#101828);padding:0;}
  .msdp .dp-head button:hover{background:var(--paper-2,#f3f4f8);color:var(--periwinkle-deep,#5860A6);}
  .msdp .dp-head svg{width:16px;height:16px;}
  .msdp .dp-title{font-weight:700;font-size:14px;color:var(--ink,#101828);}
  .msdp .dp-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;}
  .msdp .wd{font-size:10px;font-weight:700;color:var(--muted,#8a8fa3);text-align:center;padding:3px 0;}
  .msdp .day{aspect-ratio:1;border:0;background:none;border-radius:8px;font-family:var(--sans,inherit);font-size:12.5px;font-weight:600;color:var(--ink,#101828);cursor:pointer;transition:background .12s,color .12s;padding:0;}
  .msdp .day:hover{background:var(--periwinkle,#7B85C5);color:#fff;}
  .msdp .day.sel{background:var(--periwinkle-deep,#5860A6);color:#fff;}
  .msdp .day.empty{visibility:hidden;}
  .msdp .day.disabled{opacity:.32;pointer-events:none;}
  .msdp .day.closed{opacity:.32;cursor:not-allowed;text-decoration:line-through;} .msdp .day.closed:hover{background:none;color:var(--ink,#101828);}
  .msdp .dp-foot{display:flex;justify-content:space-between;margin-top:10px;padding-top:9px;border-top:1px solid var(--line-soft,#e6e8ef);}
  .msdp .dp-foot button{border:0;background:none;padding:0;font-family:var(--sans,inherit);font-size:11.5px;font-weight:700;color:var(--periwinkle-deep,#5860A6);cursor:pointer;}
  .msdp .dp-foot button:hover{text-decoration:underline;}
  /* the field: the browser's own picker icon is replaced by the platform calendar icon */
  input[type="date"]:not([data-native])::-webkit-calendar-picker-indicator{display:none;}
  input[type="date"]:not([data-native]){background-image:url("${ICAL}")!important;background-repeat:no-repeat!important;background-position:right 9px center!important;background-size:15px 15px!important;padding-right:30px!important;cursor:pointer;}`;
  (d.head||d.documentElement).appendChild(css);

  let pop=null, cur=null, yr=0, mo=0;
  function ensure(){ if(pop) return pop; pop=d.createElement('div'); pop.className='msdp'; pop.setAttribute('role','dialog');
    ['mousedown','pointerdown','click'].forEach(ev=>pop.addEventListener(ev,e=>e.stopPropagation())); // never counts as a click outside a popover / modal it sits over
    (d.body||d.documentElement).appendChild(pop); return pop; }
  function render(){ const p=ensure(), v=parse(cur.value), mn=parse(cur.min), mx=parse(cur.max), t=new Date(); t.setHours(0,0,0,0);
    const first=new Date(yr,mo,1).getDay(), n=new Date(yr,mo+1,0).getDate();
    let g=WD.map(w=>`<span class="wd">${w}</span>`).join('');
    for(let i=0;i<first;i++) g+='<span class="day empty"></span>';
    const own=cur.getAttribute('data-cal'), C=window.MSCAL; // data-cal="dist" | "sup:<name>": grey out weekends, bank holidays and closures on that calendar
    for(let k=1;k<=n;k++){ const c=new Date(yr,mo,k); let cls='day', tip=''; if((mn&&c<mn)||(mx&&c>mx)) cls+=' disabled';
      else if(own&&C){ const why=C.closedWhy(c,own); if(why){ cls+=' closed'; tip=why; } }
      if(v&&+c===+v) cls+=' sel';
      g+=`<button type="button" class="${cls}" data-d="${k}"${tip?` title="${tip.replace(/"/g,'&quot;')}"`:''}>${k}</button>`; }
    const arrow=dir=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${dir<0?'<path d="M19 12H5M11 18l-6-6 6-6"/>':'<path d="M5 12h14M13 6l6 6-6 6"/>'}</svg>`;
    const canToday=!((mn&&t<mn)||(mx&&t>mx))&&!(own&&C&&C.closedWhy(t,own));
    p.innerHTML=`<div class="dp-head"><button type="button" data-nav="-1" aria-label="Previous month">${arrow(-1)}</button><span class="dp-title">${MON[mo]} ${yr}</span><button type="button" data-nav="1" aria-label="Next month">${arrow(1)}</button></div><div class="dp-grid">${g}</div>`
      +((cur.value&&!cur.required)||canToday?`<div class="dp-foot">${canToday?'<button type="button" data-today>Today</button>':'<span></span>'}${cur.value&&!cur.required?'<button type="button" data-clear>Clear</button>':''}</div>`:'');
    p.querySelectorAll('[data-nav]').forEach(b=>b.onclick=()=>{ mo+=+b.dataset.nav; if(mo<0){mo=11;yr--;} if(mo>11){mo=0;yr++;} render(); });
    p.querySelectorAll('.day:not(.empty):not(.disabled):not(.closed)').forEach(b=>b.onclick=()=>set(iso(new Date(yr,mo,+b.dataset.d))));
    const td=p.querySelector('[data-today]'); if(td) td.onclick=()=>set(iso(t));
    const cl=p.querySelector('[data-clear]'); if(cl) cl.onclick=()=>set('');
  }
  function set(v){ const el=cur; close(); if(!el) return; el.value=v; el.dispatchEvent(new Event('input',{bubbles:true})); el.dispatchEvent(new Event('change',{bubbles:true})); try{ el.focus({preventScroll:true}); }catch(e){} }
  function place(){ if(!pop||!cur) return; const r=cur.getBoundingClientRect(), h=pop.offsetHeight||300, w=250;
    let top=r.bottom+6; if(top+h>innerHeight-8 && r.top-h-6>8) top=r.top-h-6;
    pop.style.top=Math.max(8,top)+'px'; pop.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+'px'; }
  function open(el){ if(!el||el.disabled||el.readOnly) return; if(cur===el&&pop&&pop.classList.contains('open')){ close(); return; }
    cur=el; const base=parse(el.value)||parse(el.min)||new Date(); yr=base.getFullYear(); mo=base.getMonth(); render(); pop.classList.add('open'); place(); }
  function close(){ if(pop) pop.classList.remove('open'); cur=null; }
  const isDate=el=>el&&el.tagName==='INPUT'&&el.type==='date'&&!el.hasAttribute('data-native');
  // open from the field itself (typing in the field still works)
  d.addEventListener('click',e=>{ const el=e.target; if(pop&&pop.contains(el)) return; if(isDate(el)){ e.preventDefault(); open(el); } else if(pop&&pop.classList.contains('open')) close(); },true);
  d.addEventListener('keydown',e=>{ if(e.key==='Escape'&&pop&&pop.classList.contains('open')){ close(); return; } if(isDate(e.target)&&(e.key===' '||(e.key==='ArrowDown'&&e.altKey))){ e.preventDefault(); open(e.target); } },true);
  addEventListener('resize',close); d.addEventListener('scroll',e=>{ if(pop&&pop.classList.contains('open')&&!pop.contains(e.target)) place(); },true);
  // code that calls input.showPicker() gets this calendar too
  try{ const proto=HTMLInputElement.prototype, orig=proto.showPicker; proto.showPicker=function(){ if(isDate(this)) return open(this); return orig&&orig.call(this); }; }catch(e){}
  return { open, close };
})();
