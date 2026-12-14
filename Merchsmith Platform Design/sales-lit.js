/* ============================================================
   Sales literature: distributor-uploaded A3 landscape pages added to the quote PDF (D01) after the product pages.
   v4 (Dec 2026), built for scale: hundreds of pages, hundreds of groups, thousands of customer overrides.

   Storage (localStorage):
   'ms-sales-lit'          [{id,title,img,th,ratio,at,by}]  page library. th = small thumbnail used in lists.
   'ms-sales-lit-groups'   [{id,name,pages:[pageId],at,by}] named groups, e.g. “Winter pages”, “Exhibition pages”.
   'ms-sales-lit-default'  groupId | 'none'                 PLATFORM DEFAULT: every customer’s quotes use it
                                                            unless the customer has its own group.
   'ms-sales-lit-org'      {customerId:{g,at,by}}           CUSTOMER OVERRIDES (older string values still read).
   Migration: with no platform default yet, the pages that were switched on become a group “Standard pages”
   and that group becomes the platform default.

   Settings UI = platform default bar + three views: Pages (searchable, paged grid, bulk add to group / delete),
   Groups (searchable, paged table, then a group editor with an ordered page list and a paged page picker),
   Customer overrides (searchable, paged table filtered by group, bulk change / reset, add by type-ahead).

   'ms-quote-sus'          {on,at,by}                       Evermerch sustainability pages in quotes (quote-sus.js); on unless turned off.
   API: list() · active() · settings(el) · groups() · groupPages(id) · platformDefault() · setPlatformDefault(gid)
        orgDefault(cid) · setOrgDefault(cid,gid) · effective(cid) · resolve(sel) · pickForQuote(cid,cb) · susOn() · setSusOn(v)
   ============================================================ */
window.MSSALESLIT=(function(){
  const KEY='ms-sales-lit', GK='ms-sales-lit-groups', OK='ms-sales-lit-org', DK='ms-sales-lit-default';
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
  const P=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch(e){ alert('Not enough browser storage for this change. Try a smaller image, or remove a page first.'); return false; } };
  const list=()=>J(KEY,[]), save=L=>P(KEY,L);
  const groups=()=>J(GK,[]), saveGroups=G=>P(GK,G);
  const who=()=>{ try{ return (window.MSChat&&MSChat.me&&MSChat.me().name)||'Jess Doyle'; }catch(e){ return 'Jess Doyle'; } };
  const now=()=>new Date().toISOString();
  const uid=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,5);
  const fDate=iso=>iso?new Date(iso).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'—';
  const thumb=x=>x.th||x.img;

  /* ---------- migration: switched-on pages → “Standard pages” platform default ---------- */
  function migrate(){
    if(localStorage.getItem(DK)!=null) return;
    const L=list(); if(!L.length) return;
    const G=groups(), on=L.filter(x=>x.on!==false&&x.img).map(x=>x.id);
    const g={id:'sgstd',name:'Standard pages',pages:on,at:now(),by:who()};
    if(!G.some(x=>x.id==='sgstd')) G.unshift(g); saveGroups(G);
    const M=J(OK,{}); Object.keys(M).forEach(c=>{ const v=M[c], gid=typeof v==='string'?v:v&&v.g; if(gid==='standard') M[c]={g:'sgstd',at:now(),by:who()}; }); P(OK,M);
    P(DK,'sgstd');
  }

  const groupPages=id=>{ const g=groups().find(x=>x.id===id); if(!g) return []; const L=list(), by={}; L.forEach(x=>by[x.id]=x); return g.pages.map(p=>by[p]).filter(x=>x&&x.img); };
  const platformDefault=()=>{ migrate(); const d=J(DK,'none'); return d==='none'||groups().some(x=>x.id===d)?d:'none'; };
  const setPlatformDefault=gid=>P(DK,gid||'none');
  const overrides=()=>{ const M=J(OK,{}), out={}; Object.keys(M).forEach(c=>{ const v=M[c]; out[c]=typeof v==='string'?{g:v}:v; }); return out; };
  const orgDefault=cid=>{ const o=overrides()[cid]; if(!o) return ''; const g=o.g; return g==='none'||groups().some(x=>x.id===g)?g:''; };
  const setOrgDefault=(cid,gid)=>{ const M=J(OK,{}); if(gid) M[cid]={g:gid,at:now(),by:who()}; else delete M[cid]; return P(OK,M); };
  const effective=cid=>(cid&&orgDefault(cid))||platformDefault();
  // sel: groupId | 'none' | 'default' (platform default)  →  pages in order
  const resolve=sel=>{ if(sel==='default'||sel==='standard') sel=platformDefault(); return sel==='none'?[]:groupPages(sel); };
  const active=()=>resolve('default');
  const gName=id=>id==='none'?'No extra pages':(groups().find(x=>x.id===id)||{name:'(deleted group)'}).name;

  const custs=()=>((window.ORG_DATA&&ORG_DATA.customers)||[]).filter(c=>c.status!=='lead'&&c.status!=='draft');
  const custMap=()=>{ const m={}; custs().forEach(c=>m[c.id]=c); return m; };

  function readImg(file){ return new Promise((res,rej)=>{
    if(!file||!/^image\//.test(file.type)) return rej(new Error('Upload a PNG or JPG image of the page.'));
    const r=new FileReader(); r.onload=()=>{ const im=new Image(); im.onload=()=>{
      const draw=w=>{ const W=Math.min(w,im.naturalWidth), H=Math.round(im.naturalHeight*W/im.naturalWidth); const c=document.createElement('canvas'); c.width=W; c.height=H; const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,W,H); x.drawImage(im,0,0,W,H); return c; };
      res({url:draw(2000).toDataURL('image/jpeg',.84),th:draw(360).toDataURL('image/jpeg',.78),ratio:im.naturalWidth/im.naturalHeight}); };
      im.onerror=()=>rej(new Error('That image could not be read.')); im.src=r.result; };
    r.readAsDataURL(file); }); }

  const css=`
  .sl{display:flex;flex-direction:column;gap:18px}
  .sl-lede{margin:0;font-size:13.5px;color:var(--ink-2,#55555f);line-height:1.6;max-width:74ch}
  .sl-meta{font-size:12px;color:var(--muted,#9a9aa3)} .sl-sp{flex:1}
  .sl-ib{font:inherit;font-size:12.5px;font-weight:700;border:1px solid var(--line-soft,#e4e7ec);background:#fff;border-radius:8px;padding:6px 10px;cursor:pointer;color:var(--ink,#23232a);white-space:nowrap;text-decoration:none;display:inline-flex;align-items:center;gap:6px}
  .sl-ib:hover{background:var(--paper-2,#f4f3ee)} .sl-ib:disabled{opacity:.35;cursor:default} .sl-ib.del:hover{color:#c0395f;border-color:#f3c4d2} .sl-ib.pri{background:var(--periwinkle-deep,#5860a6);border-color:var(--periwinkle-deep,#5860a6);color:#fff}
  .sl-in,.sl-sel{font:inherit;font-size:13px;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:9px;padding:7px 10px;background:#fff;color:var(--ink,#23232a)} .sl-in:focus,.sl-sel:focus{outline:none;border-color:var(--periwinkle-deep,#5860a6)}
  .sl-srch{position:relative;flex:0 1 300px;min-width:200px} .sl-srch .sl-in{width:100%;padding-left:30px} .sl-srch svg{position:absolute;left:10px;top:50%;transform:translateY(-50%);width:14px;height:14px;color:var(--muted,#9a9aa3)}
  /* platform default bar */
  .sl-pd{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px 18px;align-items:center;padding:16px 18px;border-radius:16px;background:var(--tint-peri,#eef0fa)}
  .sl-pd b{display:block;font-size:15px;color:var(--ink,#23232a)} .sl-pd p{margin:3px 0 0;font-size:13px;color:var(--ink-2,#55555f);line-height:1.5}
  .sl-sus{margin-top:12px;background:#eef3f6}
.sl-sw{display:inline-flex;align-items:center;gap:10px;cursor:pointer;font-size:13px;font-weight:700;color:var(--ink-2,#55555f)}
.sl-sw input{position:absolute;opacity:0;pointer-events:none}
.sl-sw span{width:40px;height:22px;border-radius:999px;background:#c9ccd6;position:relative;transition:background .2s}
.sl-sw span::after{content:'';position:absolute;top:3px;left:3px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.2);transition:transform .2s}
.sl-sw input:checked+span{background:var(--periwinkle-deep,#5860a6)} .sl-sw input:checked+span::after{transform:translateX(18px)}
.sl-sw input:focus-visible+span{outline:2px solid var(--periwinkle-deep,#5860a6);outline-offset:2px} .sl-sw em{font-style:normal;min-width:22px}
.sl-pd .sl-sel{font-size:14px;font-weight:700;min-width:240px;padding:9px 12px}
  .sl-strip{grid-column:1/-1;display:flex;gap:6px;align-items:center;overflow:hidden}
  .sl-mt{position:relative;flex:none;width:72px;aspect-ratio:420/297;border-radius:5px;overflow:hidden;border:1px solid var(--line-soft,#e4e7ec);background:var(--paper-2,#f4f3ee)} .sl-mt img{width:100%;height:100%;object-fit:cover;display:block}
  .sl-mt i{position:absolute;left:3px;top:3px;min-width:16px;height:16px;border-radius:8px;background:var(--periwinkle-deep,#5860a6);color:#fff;font-style:normal;font-size:10px;font-weight:800;display:grid;place-items:center;padding:0 3px}
  .sl-more{font-size:12px;font-weight:700;color:var(--ink-3,#667085);padding:0 6px}
  /* view switch */
  .sl-tabs{display:flex;gap:4px;border-bottom:1px solid var(--line-soft,#e4e7ec)}
  .sl-tab{font:inherit;font-size:13.5px;font-weight:700;border:0;background:none;padding:10px 14px;cursor:pointer;color:var(--ink-3,#667085);border-bottom:2.5px solid transparent;margin-bottom:-1px;display:inline-flex;gap:7px;align-items:center}
  .sl-tab.on{color:var(--ink,#23232a);border-bottom-color:var(--periwinkle-deep,#5860a6)} .sl-tab small{font-size:11.5px;font-weight:800;background:var(--paper-2,#f0f0ee);border-radius:999px;padding:1px 7px;color:var(--ink-2,#55555f)}
  .sl-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
  .sl-bulk{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:8px 12px;border-radius:12px;background:#23232a;color:#fff;font-size:13px;font-weight:700}
  .sl-bulk .sl-ib{background:transparent;color:#fff;border-color:rgba(255,255,255,.25)} .sl-bulk .sl-ib:hover{background:rgba(255,255,255,.1)} .sl-bulk .sl-sel{padding:5px 8px;font-size:12.5px}
  /* page grid */
  .sl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(176px,1fr));gap:12px}
  .sl-card{position:relative;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:12px;background:#fff;overflow:hidden;display:flex;flex-direction:column;cursor:pointer;transition:border-color .12s,box-shadow .12s}
  .sl-card:hover{border-color:#c9cde8} .sl-card.sel{border-color:var(--periwinkle-deep,#5860a6);box-shadow:0 0 0 3px color-mix(in srgb,var(--periwinkle-deep,#5860a6) 14%,transparent)}
  .sl-card .th{aspect-ratio:420/297;background:var(--paper-2,#f4f3ee)} .sl-card .th img{width:100%;height:100%;object-fit:cover;display:block}
  .sl-card .bd{padding:8px 10px;display:flex;flex-direction:column;gap:2px;min-width:0} .sl-card .bd b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sl-ck{position:absolute;left:8px;top:8px;width:20px;height:20px;border-radius:6px;background:rgba(255,255,255,.92);border:1.5px solid #c7cbd4;display:grid;place-items:center} .sl-card.sel .sl-ck{background:var(--periwinkle-deep,#5860a6);border-color:var(--periwinkle-deep,#5860a6)}
  .sl-card.sel .sl-ck::after{content:'';width:9px;height:5px;border:2px solid #fff;border-top:0;border-right:0;transform:rotate(-45deg) translate(1px,-1px)}
  .sl-warn{font-size:11.5px;color:#b54708;font-weight:700}
  .sl-empty{border:1.5px dashed var(--line-soft,#d0d5dd);border-radius:14px;padding:26px;text-align:center;color:var(--ink-2,#55555f);font-size:13.5px}
  /* pager */
  .sl-pg{display:flex;gap:6px;align-items:center;justify-content:flex-end;font-size:12.5px;color:var(--ink-3,#667085)}
  /* tables */
  .sl-tbl{width:100%;border-collapse:separate;border-spacing:0;font-size:13.5px;border:1px solid var(--line-soft,#e4e7ec);border-radius:12px;overflow:hidden;background:#fff}
  .sl-tbl th{text-align:left;font-size:11.5px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--ink-3,#667085);background:var(--paper,#f8f8f6);padding:9px 12px;border-bottom:1px solid var(--line-soft,#e4e7ec)}
  .sl-tbl td{padding:9px 12px;border-bottom:1px solid var(--line-soft,#eef0f3);vertical-align:middle} .sl-tbl tr:last-child td{border-bottom:0}
  .sl-tbl tr.click{cursor:pointer} .sl-tbl tr.click:hover td{background:#fafaf8} .sl-tbl .num{text-align:right;font-variant-numeric:tabular-nums} .sl-tbl .cb{width:34px}
  .sl-mini{display:flex;gap:4px;align-items:center} .sl-mini .sl-mt{width:46px}
  .sl-badge{font-size:11px;font-weight:800;color:var(--periwinkle-deep,#5860a6);background:var(--tint-peri,#eef0fa);border-radius:999px;padding:2px 8px;white-space:nowrap}
  /* group editor */
  .sl-ged{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:16px;align-items:start}
  @media(max-width:980px){.sl-ged{grid-template-columns:1fr}}
  .sl-pane{border:1px solid var(--line-soft,#e4e7ec);border-radius:14px;background:#fff;padding:12px;display:flex;flex-direction:column;gap:10px;min-width:0}
  .sl-pane h3{margin:0;font-size:14px;display:flex;align-items:center;gap:8px}
  .sl-ord{display:flex;flex-direction:column;gap:4px;max-height:560px;overflow:auto;padding-right:2px}
  .sl-or{display:grid;grid-template-columns:22px 64px minmax(0,1fr) auto;gap:10px;align-items:center;padding:5px 6px;border-radius:9px;border:1px solid transparent;background:#fff}
  .sl-or:hover{background:#fafaf8} .sl-or.drag{opacity:.4} .sl-or.over{border-color:var(--periwinkle-deep,#5860a6)}
  .sl-or .n{font-size:11.5px;font-weight:800;color:var(--ink-3,#667085);text-align:center;cursor:grab} .sl-or .sl-mt{width:64px} .sl-or b{font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sl-or .a{display:flex;gap:3px} .sl-or .a .sl-ib{padding:3px 7px}
  .sl-pick{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:8px}
  .sl-pk{border:1.5px solid var(--line-soft,#e4e7ec);border-radius:10px;overflow:hidden;cursor:pointer;background:#fff;display:flex;flex-direction:column;font-size:12px;font-weight:600;position:relative}
  .sl-pk .th{aspect-ratio:420/297;background:var(--paper-2,#f4f3ee)} .sl-pk .th img{width:100%;height:100%;object-fit:cover;display:block} .sl-pk span{padding:5px 7px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .sl-pk.in{border-color:var(--periwinkle-deep,#5860a6)} .sl-pk.in::after{content:'Added';position:absolute;right:5px;top:5px;font-size:10.5px;font-weight:800;background:var(--periwinkle-deep,#5860a6);color:#fff;border-radius:999px;padding:2px 7px}
  .sl-gtitle{font:inherit;font-size:20px;font-weight:800;border:1px solid transparent;border-radius:8px;padding:4px 8px;margin-left:-8px;background:transparent;color:var(--ink,#23232a);min-width:260px}
  .sl-gtitle:hover,.sl-gtitle:focus{border-color:var(--line-soft,#e4e7ec);background:#fff;outline:none}
  /* drawer (page details) */
  .sl-dw{position:fixed;inset:0;z-index:2500;background:rgba(22,24,28,.35);display:flex;justify-content:flex-end}
  .sl-dwp{width:min(460px,100%);height:100%;background:#fff;overflow:auto;padding:20px;display:flex;flex-direction:column;gap:14px;box-shadow:-12px 0 40px rgba(16,24,40,.18);animation:slDw .25s cubic-bezier(.22,.61,.36,1) both}
  @keyframes slDw{from{transform:translateX(24px);opacity:0}to{transform:none;opacity:1}}
  .sl-dwp .big{aspect-ratio:420/297;border-radius:10px;overflow:hidden;border:1px solid var(--line-soft,#e4e7ec)} .sl-dwp .big img{width:100%;height:100%;object-fit:cover;display:block}
  .sl-chips{display:flex;gap:6px;flex-wrap:wrap} .sl-chip{display:inline-flex;align-items:center;gap:4px;background:var(--tint-peri,#eceef9);border-radius:999px;padding:3px 10px;font-size:12.5px;font-weight:700}
  /* customer type-ahead */
  .sl-cf{position:relative;flex:0 1 280px;min-width:220px} .sl-cf .sl-in{width:100%}
  .sl-cfl{position:absolute;z-index:20;left:0;right:0;top:calc(100% + 4px);background:#fff;border:1px solid var(--line-soft,#e4e7ec);border-radius:10px;box-shadow:0 10px 28px rgba(16,24,40,.14);padding:5px;display:flex;flex-direction:column}
  .sl-cfo{padding:7px 9px;border-radius:7px;cursor:pointer;font-size:13px} .sl-cfo.on{background:#eef0fa} .sl-cfo small{display:block;font-size:11.5px;color:var(--muted,#9a9aa3)} .sl-cfo.none{cursor:default;color:var(--muted,#9a9aa3)}
  /* quote picker */
  .sl-qw{position:fixed;inset:0;z-index:3000;background:rgba(22,24,28,.45);display:grid;place-items:center;padding:16px}
  .sl-qm{background:#fff;border-radius:18px;width:min(640px,100%);max-height:90vh;overflow:auto;padding:20px 22px;display:flex;flex-direction:column;gap:14px;box-shadow:0 24px 60px rgba(16,24,40,.3);animation:slIn .3s cubic-bezier(.22,.61,.36,1) both}
  @keyframes slIn{from{opacity:0;transform:translateY(10px) scale(.98)}to{opacity:1;transform:none}}
  .sl-qh{display:flex;justify-content:space-between;align-items:flex-start} .sl-qh b{display:block;font-size:18px} .sl-qh span{font-size:13px;color:var(--muted,#9a9aa3)} .sl-qx{border:0;background:none;font-size:22px;cursor:pointer;color:var(--ink-3,#667085)}
  .sl-qf{display:flex;flex-direction:column;gap:6px} .sl-qf>span{font-size:12.5px;font-weight:700;color:var(--ink-2,#55555f)} .sl-qf select{font:inherit;font-size:14px;font-weight:700;border:1.5px solid var(--line-soft,#e4e7ec);border-radius:10px;padding:9px 12px;background:#fff}
  .sl-qp{display:flex;gap:8px;flex-wrap:wrap;min-height:60px;max-height:260px;overflow:auto;background:var(--paper,#f6f5f2);border-radius:12px;padding:10px;align-items:center} .sl-qp .sl-mt{width:112px}
  .sl-qd{display:flex;gap:8px;align-items:center;font-size:13.5px;cursor:pointer} .sl-qa{display:flex;align-items:center;gap:8px;flex-wrap:wrap}`;
  let styled=false; const style=()=>{ if(styled) return; styled=true; const s=document.createElement('style'); s.textContent=css; document.head.appendChild(s); };
  const ICON_S='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>';
  const strip=(pages,max,cls)=>pages.slice(0,max).map((x,i)=>`<span class="sl-mt${cls?' '+cls:''}" title="${esc(x.title||'')}"><img src="${esc(thumb(x))}" alt="" loading="lazy"><i>${i+1}</i></span>`).join('')+(pages.length>max?`<span class="sl-more">+${pages.length-max} more</span>`:'');
  const pager=(n,per,page,key)=>{ const pages=Math.max(1,Math.ceil(n/per)); if(n<=per) return n?`<div class="sl-pg">${n} result${n===1?'':'s'}</div>`:'';
    return `<div class="sl-pg">${page*per+1}–${Math.min(n,(page+1)*per)} of ${n}<button class="sl-ib" data-pg="${key}" data-to="${page-1}"${page<=0?' disabled':''}>‹ Prev</button><button class="sl-ib" data-pg="${key}" data-to="${page+1}"${page>=pages-1?' disabled':''}>Next ›</button></div>`; };
  const groupSelect=(cur,attrs,opts)=>{ opts=opts||{}; const G=groups().slice().sort((a,b)=>a.name.localeCompare(b.name));
    return `<select class="sl-sel" ${attrs}>${opts.placeholder?`<option value="">${esc(opts.placeholder)}</option>`:''}${opts.withDefault?`<option value="default"${cur==='default'?' selected':''}>Platform default (${esc(gName(platformDefault()))})</option>`:''}${G.map(g=>`<option value="${esc(g.id)}"${cur===g.id?' selected':''}>${esc(g.name)} (${g.pages.length})</option>`).join('')}<option value="none"${cur==='none'?' selected':''}>No extra pages</option></select>`; };

  /* ---------- Evermerch sustainability pages in quotes (Dec 2026): 'ms-quote-sus' {on} · on unless turned off; read by quote-sus.js ---------- */
  const susOn=()=>J('ms-quote-sus',{on:true}).on!==false;
  const setSusOn=v=>P('ms-quote-sus',{on:!!v,at:now(),by:who()});
  /* ---------- settings ---------- */
  const S={view:'pages', pq:'', pf:'all', ps:'new', pp:0, psel:new Set(), gq:'', gp:0, gopen:null, aq:'', ap:0, cq:'', cf:'', cp:0, csel:new Set()};
  const PER_P=24, PER_G=20, PER_C=25, PER_A=18;
  function settings(el){
    if(!el) return; style(); migrate();
    const draw=()=>{ const L=list(), G=groups(), M=overrides(), pd=platformDefault(), pdPages=resolve(pd), nOv=Object.keys(M).length;
      el.innerHTML=`<div class="card sl"><div class="card-h"><h2>Sales literature</h2><span class="tag">Quote PDF</span></div>
        <p class="sl-lede">Pages added to the end of quotes, after the product pages. Upload pages to the library, gather them into named groups such as <b>Winter pages</b> or <b>Exhibition pages</b>, then choose the group every customer gets by default. Give a customer its own group to override the default for them. Any quote can still use a different group when it is made.</p>
        <div class="sl-pd"><div><b>Platform default</b><p>Used for quotes for all your customers on your platform and store, unless a customer has its own group${nOv?` (${nOv.toLocaleString('en-GB')} customer${nOv===1?' does':'s do'})`:''}.</p></div>
          ${groupSelect(pd,'data-pdef')}
          <div class="sl-strip">${pd==='none'?'<span class="sl-meta">Quotes end after the product pages.</span>':pdPages.length?strip(pdPages,10):'<span class="sl-meta">This group has no pages yet.</span>'}</div></div>
        <div class="sl-pd sl-sus"><div><b>Evermerch sustainability pages</b><p>Adds “How sustainable is this merch?” after the product pages: the Evermerch score of each product, the average for the quote and highlights. Only products with an Evermerch score are listed. Applies to every quote, standard and with discounts.</p></div>
          <label class="sl-sw"><input type="checkbox" data-qsus${susOn()?' checked':''}><span></span><em>${susOn()?'On':'Off'}</em></label></div>
        <div class="sl-tabs" role="tablist">${[['pages','Pages',L.length],['groups','Groups',G.length],['cust','Customer overrides',nOv]].map(([k,l,n])=>`<button class="sl-tab${S.view===k?' on':''}" data-view="${k}" role="tab">${l}<small>${n.toLocaleString('en-GB')}</small></button>`).join('')}</div>
        <div data-body></div></div>`;
      const body=el.querySelector('[data-body]');
      if(S.view==='pages') pagesView(body,L,G); else if(S.view==='groups') (S.gopen&&G.some(g=>g.id===S.gopen)?groupEditor(body,L,G):groupsView(body,L,G,M)); else custView(body,G,M);
      el.querySelector('[data-pdef]').onchange=e=>{ setPlatformDefault(e.target.value); draw(); };
      el.querySelector('[data-qsus]').onchange=e=>{ setSusOn(e.target.checked); draw(); };
      el.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{ S.view=b.dataset.view; if(S.view!=='groups') S.gopen=null; draw(); });
    };
    const redraw=()=>{ const y=window.scrollY; draw(); window.scrollTo(0,y); };
    const pg=(body,map)=>body.querySelectorAll('[data-pg]').forEach(b=>b.onclick=()=>{ map[b.dataset.pg](+b.dataset.to); redraw(); });

    /* ----- Pages ----- */
    function pagesView(body,L,G){
      const inGroups={}; G.forEach(g=>g.pages.forEach(p=>{ (inGroups[p]=inGroups[p]||[]).push(g.name); }));
      const t=S.pq.trim().toLowerCase(), gf=S.pf;
      let R=L.filter(x=>(!t||(x.title||'').toLowerCase().includes(t))&&(gf==='all'||(gf==='unused'?!inGroups[x.id]:(G.find(g=>g.id===gf)||{pages:[]}).pages.includes(x.id))));
      R=S.ps==='az'?R.slice().sort((a,b)=>(a.title||'').localeCompare(b.title||'')):S.ps==='old'?R.slice().sort((a,b)=>(a.at||'').localeCompare(b.at||'')):R.slice().sort((a,b)=>(b.at||'').localeCompare(a.at||''));
      S.pp=Math.min(S.pp,Math.max(0,Math.ceil(R.length/PER_P)-1)); const V=R.slice(S.pp*PER_P,(S.pp+1)*PER_P);
      [...S.psel].forEach(id=>{ if(!L.some(x=>x.id===id)) S.psel.delete(id); });
      body.innerHTML=`<div class="sl" style="gap:12px">
        <div class="sl-bar"><label class="sl-srch">${ICON_S}<input class="sl-in" data-pq placeholder="Search ${L.length.toLocaleString('en-GB')} pages" value="${esc(S.pq)}"></label>
          <select class="sl-sel" data-pf><option value="all">All pages</option><option value="unused"${gf==='unused'?' selected':''}>Not in any group</option><optgroup label="In group">${G.slice().sort((a,b)=>a.name.localeCompare(b.name)).map(g=>`<option value="${esc(g.id)}"${gf===g.id?' selected':''}>${esc(g.name)}</option>`).join('')}</optgroup></select>
          <select class="sl-sel" data-ps><option value="new">Newest first</option><option value="old"${S.ps==='old'?' selected':''}>Oldest first</option><option value="az"${S.ps==='az'?' selected':''}>Title A–Z</option></select>
          <span class="sl-sp"></span><label class="btn" style="cursor:pointer">+ Upload pages<input type="file" accept="image/*" multiple hidden data-padd></label></div>
        <span class="sl-meta">Upload each page as an image at A3 landscape (420 × 297 mm, ideally 4961 × 3508 px or larger). Select pages to add them to a group in one go.</span>
        ${S.psel.size?`<div class="sl-bulk">${S.psel.size} selected<span class="sl-sp"></span>${groupSelect('','data-bg',{placeholder:'Add to group…'}).replace('<option value="none">No extra pages</option>','')}<button class="sl-ib" data-bnew>Add to a new group</button><button class="sl-ib" data-ball>Select all ${R.length}</button><button class="sl-ib" data-bdel>Delete</button><button class="sl-ib" data-bclr>Clear</button></div>`:''}
        ${V.length?`<div class="sl-grid">${V.map(x=>{ const odd=Math.abs((x.ratio||1.414)-1.414)>.06, n=(inGroups[x.id]||[]).length;
          return `<div class="sl-card${S.psel.has(x.id)?' sel':''}" data-pid="${esc(x.id)}"><span class="sl-ck" data-pck title="Select"></span><div class="th"><img src="${esc(thumb(x))}" alt="" loading="lazy"></div>
            <div class="bd"><b>${esc(x.title||'Untitled page')}</b><span class="sl-meta">${n?`In ${n} group${n===1?'':'s'}`:'Not in a group'} · ${fDate(x.at)}</span>${odd?'<span class="sl-warn">Not A3 landscape</span>':''}</div></div>`; }).join('')}</div>`
          :`<div class="sl-empty">${L.length?'No pages match.':'No pages yet. Upload brochure pages, case studies, reviews or a “why choose us” page.'}</div>`}
        ${pager(R.length,PER_P,S.pp,'p')}</div>`;
      const q=body.querySelector('[data-pq]'); q.oninput=()=>{ S.pq=q.value; S.pp=0; const pos=q.selectionStart; draw(); const n=el.querySelector('[data-pq]'); n.focus(); n.setSelectionRange(pos,pos); };
      body.querySelector('[data-pf]').onchange=e=>{ S.pf=e.target.value; S.pp=0; redraw(); };
      body.querySelector('[data-ps]').onchange=e=>{ S.ps=e.target.value; S.pp=0; redraw(); };
      body.querySelector('[data-padd]').onchange=async e=>{ for(const f of [...e.target.files]){ try{ const r=await readImg(f); const A=list(); A.push({id:uid('sl'),title:f.name.replace(/\.[^.]+$/,'').replace(/[-_]+/g,' '),img:r.url,th:r.th,ratio:r.ratio,at:now(),by:who()}); if(!save(A)) break; }catch(err){ alert(err.message); } } S.pf='all'; S.ps='new'; S.pp=0; redraw(); };
      body.querySelectorAll('[data-pid]').forEach(c=>c.onclick=e=>{ const id=c.dataset.pid; if(e.target.closest('[data-pck]')||S.psel.size){ S.psel.has(id)?S.psel.delete(id):S.psel.add(id); redraw(); } else pageDrawer(id); });
      pg(body,{p:v=>S.pp=v});
      const bg=body.querySelector('[data-bg]'); if(bg) bg.onchange=()=>{ const A=groups(), g=A.find(x=>x.id===bg.value); if(!g) return; const add=[...S.psel].filter(p=>!g.pages.includes(p)); g.pages=g.pages.concat(add); g.at=now(); g.by=who(); saveGroups(A); toast(`${add.length} page${add.length===1?'':'s'} added to ${g.name}`); S.psel.clear(); redraw(); };
      const bn=body.querySelector('[data-bnew]'); if(bn) bn.onclick=()=>{ const n=(prompt('Name the new group, e.g. Exhibition pages')||'').trim(); if(!n) return; const A=groups(), g={id:uid('sg'),name:n,pages:[...S.psel],at:now(),by:who()}; A.push(g); saveGroups(A); S.psel.clear(); S.view='groups'; S.gopen=g.id; redraw(); };
      const ba=body.querySelector('[data-ball]'); if(ba) ba.onclick=()=>{ R.forEach(x=>S.psel.add(x.id)); redraw(); };
      const bc=body.querySelector('[data-bclr]'); if(bc) bc.onclick=()=>{ S.psel.clear(); redraw(); };
      const bd=body.querySelector('[data-bdel]'); if(bd) bd.onclick=()=>{ const n=S.psel.size; if(!confirm(`Delete ${n} page${n===1?'':'s'}? They will be removed from every group and no longer appear in quotes.`)) return; deletePages([...S.psel]); S.psel.clear(); redraw(); };
    }
    function deletePages(ids){ const set=new Set(ids); save(list().filter(x=>!set.has(x.id))); const A=groups(); A.forEach(g=>g.pages=g.pages.filter(p=>!set.has(p))); saveGroups(A); }
    function pageDrawer(id){ const x=list().find(y=>y.id===id); if(!x) return; const G=groups().filter(g=>g.pages.includes(id));
      const w=document.createElement('div'); w.className='sl-dw';
      w.innerHTML=`<div class="sl-dwp" role="dialog" aria-label="Page details"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:16px">Page details</b><button class="sl-qx" data-x aria-label="Close">×</button></div>
        <div class="big"><img src="${esc(x.img)}" alt=""></div>
        <label class="sl-qf"><span>Title</span><input class="sl-in" data-t value="${esc(x.title||'')}" placeholder="Page title"></label>
        <span class="sl-meta">Added by ${esc(x.by||'—')} · ${fDate(x.at)}</span>
        ${Math.abs((x.ratio||1.414)-1.414)>.06?'<span class="sl-warn">Not A3 landscape: edges will be cropped to fit the page.</span>':''}
        <div class="sl-qf"><span>In ${G.length} group${G.length===1?'':'s'}</span><div class="sl-chips">${G.map(g=>`<span class="sl-chip">${esc(g.name)}</span>`).join('')||'<span class="sl-meta">Not in a group, so it is not in any quote yet.</span>'}</div></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><label class="sl-ib">Replace image<input type="file" accept="image/*" hidden data-r></label><button class="sl-ib del" data-d>Delete page</button></div></div>`;
      const close=()=>{ w.remove(); document.removeEventListener('keydown',k); redraw(); }, k=e=>{ if(e.key==='Escape') close(); };
      w.querySelector('[data-x]').onclick=close; w.addEventListener('mousedown',e=>{ if(e.target===w) close(); }); document.addEventListener('keydown',k);
      w.querySelector('[data-t]').onchange=e=>{ const A=list(), y=A.find(z=>z.id===id); if(y){ y.title=e.target.value.trim(); save(A); } };
      w.querySelector('[data-r]').onchange=async e=>{ try{ const r=await readImg(e.target.files[0]); const A=list(), y=A.find(z=>z.id===id); if(y){ Object.assign(y,{img:r.url,th:r.th,ratio:r.ratio,at:now(),by:who()}); save(A); w.querySelector('.big img').src=r.url; } }catch(err){ alert(err.message); } };
      w.querySelector('[data-d]').onclick=()=>{ if(!confirm(`Delete this page?${G.length?` It will be removed from ${G.length} group${G.length===1?'':'s'}.`:''}`)) return; deletePages([id]); close(); };
      document.body.appendChild(w); }

    /* ----- Groups ----- */
    function groupsView(body,L,G,M){
      const by={}; L.forEach(x=>by[x.id]=x); const uses={}; Object.values(M).forEach(o=>uses[o.g]=(uses[o.g]||0)+1); const pd=platformDefault();
      const t=S.gq.trim().toLowerCase(); const R=G.filter(g=>!t||g.name.toLowerCase().includes(t)).sort((a,b)=>(b.id===pd)-(a.id===pd)||a.name.localeCompare(b.name));
      S.gp=Math.min(S.gp,Math.max(0,Math.ceil(R.length/PER_G)-1)); const V=R.slice(S.gp*PER_G,(S.gp+1)*PER_G);
      body.innerHTML=`<div class="sl" style="gap:12px">
        <div class="sl-bar"><label class="sl-srch">${ICON_S}<input class="sl-in" data-gq placeholder="Search ${G.length.toLocaleString('en-GB')} groups" value="${esc(S.gq)}"></label><span class="sl-sp"></span>
          <input class="sl-in" data-gnew placeholder="New group name, e.g. Exhibition pages" style="min-width:260px"><button class="btn" data-gadd>+ Create group</button></div>
        ${V.length?`<table class="sl-tbl"><thead><tr><th>Group</th><th>Pages</th><th class="num">Customers</th><th>Updated</th><th></th></tr></thead><tbody>${V.map(g=>{ const pages=g.pages.map(p=>by[p]).filter(Boolean);
          return `<tr class="click" data-gopen="${esc(g.id)}"><td><b>${esc(g.name)}</b> ${g.id===pd?'<span class="sl-badge">Platform default</span>':''}</td>
            <td><div class="sl-mini">${pages.length?strip(pages,4):'<span class="sl-meta">No pages</span>'}${pages.length&&pages.length<=4?`<span class="sl-more">${pages.length}</span>`:''}</div></td>
            <td class="num">${uses[g.id]?`<button class="sl-ib" data-gcust="${esc(g.id)}">${uses[g.id].toLocaleString('en-GB')}</button>`:'<span class="sl-meta">0</span>'}</td>
            <td><span class="sl-meta">${fDate(g.at)}${g.by?' · '+esc(g.by):''}</span></td><td class="num"><span class="sl-ib">Edit</span></td></tr>`; }).join('')}</tbody></table>`
          :`<div class="sl-empty">${G.length?'No groups match.':'No groups yet. Create one, or select pages in the Pages view and add them to a new group.'}</div>`}
        ${pager(R.length,PER_G,S.gp,'g')}</div>`;
      const q=body.querySelector('[data-gq]'); q.oninput=()=>{ S.gq=q.value; S.gp=0; const pos=q.selectionStart; draw(); const n=el.querySelector('[data-gq]'); n.focus(); n.setSelectionRange(pos,pos); };
      const add=()=>{ const i=body.querySelector('[data-gnew]'), n=i.value.trim(); if(!n) return i.focus(); const A=groups(), g={id:uid('sg'),name:n,pages:[],at:now(),by:who()}; A.push(g); saveGroups(A); S.gopen=g.id; S.aq=''; S.ap=0; redraw(); };
      body.querySelector('[data-gadd]').onclick=add; body.querySelector('[data-gnew]').onkeydown=e=>{ if(e.key==='Enter') add(); };
      body.querySelectorAll('[data-gopen]').forEach(r=>r.onclick=e=>{ if(e.target.closest('[data-gcust]')) return; S.gopen=r.dataset.gopen; S.aq=''; S.ap=0; redraw(); });
      body.querySelectorAll('[data-gcust]').forEach(b=>b.onclick=()=>{ S.view='cust'; S.cf=b.dataset.gcust; S.cq=''; S.cp=0; redraw(); });
      pg(body,{g:v=>S.gp=v});
    }
    function groupEditor(body,L,G){
      const g=G.find(x=>x.id===S.gopen), by={}; L.forEach(x=>by[x.id]=x); const pages=g.pages.map(p=>by[p]).filter(Boolean), pd=platformDefault();
      const uses=Object.values(overrides()).filter(o=>o.g===g.id).length;
      const t=S.aq.trim().toLowerCase(), R=L.filter(x=>!t||(x.title||'').toLowerCase().includes(t)).sort((a,b)=>(b.at||'').localeCompare(a.at||''));
      S.ap=Math.min(S.ap,Math.max(0,Math.ceil(R.length/PER_A)-1)); const V=R.slice(S.ap*PER_A,(S.ap+1)*PER_A), inSet=new Set(g.pages);
      body.innerHTML=`<div class="sl" style="gap:14px">
        <div class="sl-bar"><button class="sl-ib" data-back>‹ All groups</button><span class="sl-sp"></span>
          ${g.id===pd?'<span class="sl-badge">Platform default</span>':`<button class="sl-ib" data-mkdef>Make platform default</button>`}
          ${uses?`<button class="sl-ib" data-gcust>Used by ${uses.toLocaleString('en-GB')} customer${uses===1?'':'s'}</button>`:''}
          <button class="sl-ib" data-dup>Duplicate</button><button class="sl-ib del" data-gdel>Delete group</button></div>
        <input class="sl-gtitle" data-gname value="${esc(g.name)}" aria-label="Group name">
        <div class="sl-ged">
          <div class="sl-pane"><h3>Pages in this group <span class="sl-badge">${pages.length}</span><span class="sl-sp"></span>${pages.length?'<button class="sl-ib" data-clear>Remove all</button>':''}</h3>
            <span class="sl-meta">This is the order they appear in the quote. Drag the number to reorder.</span>
            <div class="sl-ord">${pages.length?pages.map((x,i)=>`<div class="sl-or" draggable="true" data-oid="${esc(x.id)}"><span class="n" title="Drag to reorder">${i+1}</span><span class="sl-mt"><img src="${esc(thumb(x))}" alt="" loading="lazy"></span><b>${esc(x.title||'Untitled page')}</b>
              <span class="a"><button class="sl-ib" data-mv="-1"${i===0?' disabled':''} title="Move up">↑</button><button class="sl-ib" data-mv="1"${i===pages.length-1?' disabled':''} title="Move down">↓</button><button class="sl-ib del" data-rm title="Remove from group">×</button></span></div>`).join(''):'<div class="sl-empty">Add pages from the library on the right.</div>'}</div></div>
          <div class="sl-pane"><h3>Add pages from the library</h3>
            <div class="sl-bar"><label class="sl-srch" style="flex:1 1 auto">${ICON_S}<input class="sl-in" data-aq placeholder="Search ${L.length.toLocaleString('en-GB')} pages" value="${esc(S.aq)}"></label><button class="sl-ib" data-addall${R.every(x=>inSet.has(x.id))?' disabled':''}>Add all ${t?'matching':''} (${R.filter(x=>!inSet.has(x.id)).length})</button></div>
            ${V.length?`<div class="sl-pick">${V.map(x=>`<div class="sl-pk${inSet.has(x.id)?' in':''}" data-add="${esc(x.id)}" title="${inSet.has(x.id)?'Click to remove':'Click to add'}"><div class="th"><img src="${esc(thumb(x))}" alt="" loading="lazy"></div><span>${esc(x.title||'Untitled page')}</span></div>`).join('')}</div>`:'<div class="sl-empty">No pages match.</div>'}
            ${pager(R.length,PER_A,S.ap,'a')}</div></div></div>`;
      const upd=fn=>{ const A=groups(), x=A.find(y=>y.id===g.id); if(!x) return; fn(x); x.at=now(); x.by=who(); saveGroups(A); redraw(); };
      body.querySelector('[data-back]').onclick=()=>{ S.gopen=null; redraw(); };
      body.querySelector('[data-gname]').onchange=e=>upd(x=>{ x.name=e.target.value.trim()||x.name; });
      const mk=body.querySelector('[data-mkdef]'); if(mk) mk.onclick=()=>{ setPlatformDefault(g.id); redraw(); };
      const gc=body.querySelector('[data-gcust]'); if(gc) gc.onclick=()=>{ S.view='cust'; S.cf=g.id; S.cq=''; S.cp=0; S.gopen=null; redraw(); };
      body.querySelector('[data-dup]').onclick=()=>{ const A=groups(), c={id:uid('sg'),name:g.name+' (copy)',pages:g.pages.slice(),at:now(),by:who()}; A.push(c); saveGroups(A); S.gopen=c.id; redraw(); };
      body.querySelector('[data-gdel]').onclick=()=>{ const isPd=g.id===pd; if(!confirm(`Delete “${g.name}”?${uses?` ${uses} customer${uses===1?'':'s'} using it will go back to the platform default.`:''}${isPd?' It is the platform default, so quotes will have no extra pages until you choose another default.':''} The pages stay in the library.`)) return;
        saveGroups(groups().filter(x=>x.id!==g.id)); const Mo=J(OK,{}); Object.keys(Mo).forEach(c=>{ const v=Mo[c]; if((typeof v==='string'?v:v&&v.g)===g.id) delete Mo[c]; }); P(OK,Mo); if(isPd) setPlatformDefault('none'); S.gopen=null; redraw(); };
      const cl=body.querySelector('[data-clear]'); if(cl) cl.onclick=()=>{ if(confirm('Remove all pages from this group? They stay in the library.')) upd(x=>{ x.pages=[]; }); };
      body.querySelectorAll('[data-oid]').forEach(r=>{ const id=r.dataset.oid;
        r.querySelectorAll('[data-mv]').forEach(b=>b.onclick=()=>upd(x=>{ const i=x.pages.indexOf(id), j=i+(+b.dataset.mv); if(i<0||j<0||j>=x.pages.length) return; [x.pages[i],x.pages[j]]=[x.pages[j],x.pages[i]]; }));
        r.querySelector('[data-rm]').onclick=()=>upd(x=>{ x.pages=x.pages.filter(p=>p!==id); });
        r.ondragstart=e=>{ e.dataTransfer.setData('text/plain',id); r.classList.add('drag'); }; r.ondragend=()=>r.classList.remove('drag');
        r.ondragover=e=>{ e.preventDefault(); r.classList.add('over'); }; r.ondragleave=()=>r.classList.remove('over');
        r.ondrop=e=>{ e.preventDefault(); const from=e.dataTransfer.getData('text/plain'); if(!from||from===id) return; upd(x=>{ const a=x.pages.filter(p=>p!==from), j=a.indexOf(id); a.splice(j,0,from); x.pages=a; }); }; });
      const q=body.querySelector('[data-aq]'); q.oninput=()=>{ S.aq=q.value; S.ap=0; const pos=q.selectionStart; draw(); const n=el.querySelector('[data-aq]'); n.focus(); n.setSelectionRange(pos,pos); };
      body.querySelectorAll('[data-add]').forEach(c=>c.onclick=()=>upd(x=>{ const id=c.dataset.add; x.pages=x.pages.includes(id)?x.pages.filter(p=>p!==id):x.pages.concat(id); }));
      const aa=body.querySelector('[data-addall]'); if(aa) aa.onclick=()=>upd(x=>{ const s=new Set(x.pages); x.pages=x.pages.concat(R.map(y=>y.id).filter(id=>!s.has(id))); });
      pg(body,{a:v=>S.ap=v});
    }

    /* ----- Customer overrides ----- */
    function custView(body,G,M){
      const CM=custMap(), pd=platformDefault(), name=id=>(CM[id]&&CM[id].name)||id;
      const t=S.cq.trim().toLowerCase();
      const R=Object.keys(M).filter(c=>(!S.cf||M[c].g===S.cf)&&(!t||name(c).toLowerCase().includes(t)||((CM[c]&&CM[c].legalName)||'').toLowerCase().includes(t))).sort((a,b)=>name(a).localeCompare(name(b)));
      S.cp=Math.min(S.cp,Math.max(0,Math.ceil(R.length/PER_C)-1)); const V=R.slice(S.cp*PER_C,(S.cp+1)*PER_C);
      [...S.csel].forEach(c=>{ if(!M[c]) S.csel.delete(c); });
      const allOnPage=V.length&&V.every(c=>S.csel.has(c));
      body.innerHTML=`<div class="sl" style="gap:12px">
        <span class="sl-meta">Customers listed here get their own group instead of the platform default (${esc(gName(pd))}). Everyone else uses the platform default.</span>
        <div class="sl-bar"><label class="sl-srch">${ICON_S}<input class="sl-in" data-cq placeholder="Search ${Object.keys(M).length.toLocaleString('en-GB')} customers with their own group" value="${esc(S.cq)}"></label>
          ${groupSelect(S.cf,'data-cf',{placeholder:'Any group'})}<span class="sl-sp"></span></div>
        <div class="sl-bar" style="padding:10px 12px;border:1px dashed var(--line-soft,#d0d5dd);border-radius:12px"><b style="font-size:13px">Give a customer its own group</b>
          <span class="sl-cf"><input class="sl-in" data-cadd placeholder="Search customers…" autocomplete="off"><span class="sl-cfl" hidden></span></span>
          ${groupSelect(S.cf&&S.cf!=='none'?S.cf:'','data-cag',{placeholder:'Choose group…'})}<button class="btn" data-cgo disabled>Add</button></div>
        ${S.csel.size?`<div class="sl-bulk">${S.csel.size.toLocaleString('en-GB')} selected<span class="sl-sp"></span>${groupSelect('','data-bcg',{placeholder:'Change group to…'})}<button class="sl-ib" data-bcall>Select all ${R.length.toLocaleString('en-GB')}</button><button class="sl-ib" data-bcres>Use platform default</button><button class="sl-ib" data-bcclr>Clear</button></div>`:''}
        ${V.length?`<table class="sl-tbl"><thead><tr><th class="cb"><input type="checkbox" data-call${allOnPage?' checked':''} aria-label="Select page"></th><th>Customer</th><th>Group</th><th>Set by</th><th></th></tr></thead><tbody>${V.map(c=>`<tr data-cid="${esc(c)}"><td class="cb"><input type="checkbox" data-csel${S.csel.has(c)?' checked':''} aria-label="Select"></td>
            <td><b>${esc(name(c))}</b>${CM[c]?'':' <span class="sl-meta">(not an active customer)</span>'}</td><td>${groupSelect(M[c].g,'data-cg')}</td>
            <td><span class="sl-meta">${esc(M[c].by||'—')}${M[c].at?' · '+fDate(M[c].at):''}</span></td><td class="num"><button class="sl-ib" data-cres title="Go back to the platform default">Use platform default</button></td></tr>`).join('')}</tbody></table>`
          :`<div class="sl-empty">${Object.keys(M).length?'No customers match.':'No customer has its own group yet, so every quote uses the platform default.'}</div>`}
        ${pager(R.length,PER_C,S.cp,'c')}</div>`;
      const q=body.querySelector('[data-cq]'); q.oninput=()=>{ S.cq=q.value; S.cp=0; const pos=q.selectionStart; draw(); const n=el.querySelector('[data-cq]'); n.focus(); n.setSelectionRange(pos,pos); };
      body.querySelector('[data-cf]').onchange=e=>{ S.cf=e.target.value; S.cp=0; redraw(); };
      body.querySelectorAll('[data-cid]').forEach(r=>{ const c=r.dataset.cid;
        r.querySelector('[data-csel]').onchange=e=>{ e.target.checked?S.csel.add(c):S.csel.delete(c); redraw(); };
        r.querySelector('[data-cg]').onchange=e=>{ setOrgDefault(c,e.target.value); redraw(); };
        r.querySelector('[data-cres]').onclick=()=>{ setOrgDefault(c,''); S.csel.delete(c); redraw(); }; });
      const ca=body.querySelector('[data-call]'); if(ca) ca.onchange=()=>{ V.forEach(c=>ca.checked?S.csel.add(c):S.csel.delete(c)); redraw(); };
      const bulkSet=g=>{ const Mo=J(OK,{}), w=who(), n=now(); S.csel.forEach(c=>{ if(g) Mo[c]={g,at:n,by:w}; else delete Mo[c]; }); P(OK,Mo); S.csel.clear(); redraw(); };
      const bcg=body.querySelector('[data-bcg]'); if(bcg) bcg.onchange=()=>{ if(bcg.value) bulkSet(bcg.value); };
      const bca=body.querySelector('[data-bcall]'); if(bca) bca.onclick=()=>{ R.forEach(c=>S.csel.add(c)); redraw(); };
      const bcr=body.querySelector('[data-bcres]'); if(bcr) bcr.onclick=()=>{ const n=S.csel.size; if(confirm(`Put ${n.toLocaleString('en-GB')} customer${n===1?'':'s'} back on the platform default?`)) bulkSet(''); };
      const bcc=body.querySelector('[data-bcclr]'); if(bcc) bcc.onclick=()=>{ S.csel.clear(); redraw(); };
      // add: type-ahead over all customers (works for thousands; shows 8 matches)
      const inp=body.querySelector('[data-cadd]'), box=body.querySelector('.sl-cfl'), gsel=body.querySelector('[data-cag]'), go=body.querySelector('[data-cgo]'); let R2=[], hi=0, picked=null;
      const ready=()=>{ go.disabled=!(picked&&gsel.value); };
      const show=()=>{ picked=null; ready(); const s=inp.value.trim().toLowerCase(); if(!s){ box.hidden=true; return; }
        R2=custs().filter(c=>(c.name||'').toLowerCase().includes(s)||(c.legalName||'').toLowerCase().includes(s)).slice(0,8); hi=0;
        box.innerHTML=R2.length?R2.map((c,i)=>`<span class="sl-cfo${i===0?' on':''}" data-i="${i}"><b>${esc(c.name)}</b><small>${M[c.id]?'Now: '+esc(gName(M[c.id].g)):'Uses the platform default'}</small></span>`).join(''):'<span class="sl-cfo none">No customer matches</span>'; box.hidden=false;
        box.querySelectorAll('[data-i]').forEach(o=>o.onmousedown=e=>{ e.preventDefault(); pick(R2[+o.dataset.i]); }); };
      const pick=c=>{ if(!c) return; picked=c; inp.value=c.name; box.hidden=true; ready(); if(!gsel.value) gsel.focus(); };
      inp.oninput=show; inp.onblur=()=>setTimeout(()=>{ box.hidden=true; },120);
      inp.onkeydown=e=>{ if(box.hidden) return; if(e.key==='ArrowDown'){ e.preventDefault(); hi=Math.min(R2.length-1,hi+1); } else if(e.key==='ArrowUp'){ e.preventDefault(); hi=Math.max(0,hi-1); } else if(e.key==='Enter'){ e.preventDefault(); pick(R2[hi]); return; } else return; box.querySelectorAll('[data-i]').forEach(o=>o.classList.toggle('on',+o.dataset.i===hi)); };
      gsel.onchange=ready; go.onclick=()=>{ if(!picked||!gsel.value) return; setOrgDefault(picked.id,gsel.value); toast(`${picked.name} now uses ${gName(gsel.value)}`); redraw(); };
      pg(body,{c:v=>S.cp=v});
    }
    draw();
  }
  function toast(msg){ if(window.msToast){ try{ return msToast(msg); }catch(e){} } const t=document.createElement('div'); t.textContent=msg; t.style.cssText='position:fixed;left:50%;bottom:28px;transform:translateX(-50%);background:#23232a;color:#fff;padding:10px 16px;border-radius:10px;font-size:13px;font-weight:700;z-index:4000;box-shadow:0 10px 30px rgba(0,0,0,.25)'; document.body.appendChild(t); setTimeout(()=>t.remove(),2200); }

  /* ---------- choosing pages when a quote is made ----------
     pickForQuote(customerId, cb): starts on the customer’s own group, else the platform default. The pull-down lists the
     defaults first, then every group A–Z (with a filter box when there are many), then No extra pages.
     Can make the choice that customer’s own group. cb({sel, name, pages:[{id,title,img}]}) */
  function pickForQuote(cid,cb){ style(); migrate();
    const od=orgDefault(cid), pd=platformDefault(), def=od||pd, cn=(custMap()[cid]||{}).name||'';
    let sel=def, fq=''; const w=document.createElement('div'); w.className='sl-qw';
    const draw=()=>{ const pg=resolve(sel), G=groups().slice().sort((a,b)=>a.name.localeCompare(b.name)), t=fq.trim().toLowerCase();
      let hit=false; const opt=(v,l)=>{ const on=!hit&&v===sel; if(on) hit=true; return `<option value="${esc(v)}"${on?' selected':''}>${esc(l)}</option>`; };
      const cnt=id=>id==='none'?'':` (${resolve(id).length})`;
      const tops=[]; if(od) tops.push(opt(od,`${cn||'Customer'}’s group: ${gName(od)}${cnt(od)}`)); tops.push(opt(od&&od===pd?'__pd':pd,`Platform default: ${gName(pd)}${cnt(pd)}`));
      const rest=G.filter(g=>!t||g.name.toLowerCase().includes(t)||g.id===sel);
      w.innerHTML=`<div class="sl-qm" role="dialog" aria-modal="true" aria-label="Pages for this quote"><div class="sl-qh"><div><b>Quote PDF</b><span>Pages added after the products${cn?' · for '+esc(cn):''}</span></div><button class="sl-qx" data-qx aria-label="Close">×</button></div>
        <label class="sl-qf"><span>Pages at the end of the quote</span>
          ${G.length>12?`<input class="sl-in" data-qf placeholder="Filter ${G.length} groups…" value="${esc(fq)}">`:''}
          <select data-qsel><optgroup label="Defaults">${tops.join('')}</optgroup><optgroup label="All groups">${rest.map(g=>opt(g.id,g.name+cnt(g.id))).join('')}</optgroup>${opt('none','No extra pages')}</select></label>
        <div class="sl-qp">${pg.length?strip(pg,60):`<span class="sl-meta">${sel==='none'?'The quote ends after the product pages.':'No pages in this group yet. Add them in Distributor Settings › Sales literature.'}</span>`}</div>
        ${cid&&sel!==def&&sel!=='__pd'?`<label class="sl-qd"><input type="checkbox" data-qdef> Always use ${esc(gName(sel))} for ${esc(cn||'this customer')}</label>`:''}
        ${cid&&od&&sel===pd?`<label class="sl-qd"><input type="checkbox" data-qres> Put ${esc(cn||'this customer')} back on the platform default</label>`:''}
        <div class="sl-qa"><a class="sl-ib" href="Merchsmith Distributor Settings.html#tab=saleslit" target="_blank">Manage pages and groups</a><span style="flex:1"></span><button class="sl-ib" data-qx>Cancel</button><button class="btn" data-qgo>Create quote PDF</button></div></div>`;
      w.querySelectorAll('[data-qx]').forEach(b=>b.onclick=close);
      w.querySelector('[data-qsel]').onchange=e=>{ sel=e.target.value==='__pd'?pd:e.target.value; draw(); };
      const f=w.querySelector('[data-qf]'); if(f) f.oninput=()=>{ fq=f.value; const p=f.selectionStart; draw(); const n=w.querySelector('[data-qf]'); n.focus(); n.setSelectionRange(p,p); };
      w.querySelector('[data-qgo]').onclick=()=>{ const d=w.querySelector('[data-qdef]'), r=w.querySelector('[data-qres]'); if(d&&d.checked&&cid) setOrgDefault(cid,sel); if(r&&r.checked&&cid) setOrgDefault(cid,''); const P0=resolve(sel); close(); cb&&cb({sel,name:gName(sel),pages:P0.map(x=>({id:x.id,title:x.title,img:x.img}))}); }; };
    const close=()=>{ w.remove(); document.removeEventListener('keydown',k); }, k=e=>{ if(e.key==='Escape') close(); };
    document.addEventListener('keydown',k); w.addEventListener('mousedown',e=>{ if(e.target===w) close(); }); draw(); document.body.appendChild(w); }

  return {susOn,setSusOn,list,active,settings,groups,groupPages,platformDefault,setPlatformDefault,orgDefault,setOrgDefault,effective,resolve,pickForQuote};
})();
