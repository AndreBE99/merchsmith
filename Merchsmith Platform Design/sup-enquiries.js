/* ============================================================
   sup-enquiries.js — the supplier's Enquiries page (Supplier Portal #tab=enquiries) and Settings › Saved replies (#tab=replies), Dec 2026.
   Data and actions live in sup-work.js (MSSUPENQ); this file is the page.
     · Figures: To answer, Overdue, Due today, Answered this week, Average response — each one filters the table
     · Search (product, code, distributor, person, project, note) · type buttons · distributor (shared MSSUPDIST), person, project, due
     · Status tabs: To answer · Waiting on distributor · Answered · Declined & expired · All
     · Table: sortable headers, product thumbnail + code (opens MSSUPPROD panel), distributor logo (company page), person avatar
       (MSUSER profile), time-left badge, expandable row (note, email sent, history, team comments), columns menu, density, pages 25/50/100
     · Answer form per type with a message and quick replies; part stock; back-in date; earliest date; ask a question back (also sent in chat);
       decline with a reason; edit or withdraw an answer
     · Chat (MSChat.chatWith) and email per row · bulk: mark viewed, export CSV, answer several stock checks for one product together
   Prefs: localStorage 'ms-sup-enqview' {st,type,person,project,due,sort,dir,hidden[],density,perPage,q}
   window.MSSUPENQUI: TABS · html(tab,sup) · wire(tab,root,sup,redraw,toast)
   ============================================================ */
window.MSSUPENQUI=window.MSSUPENQUI||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k)||'null')||d; }catch(e){ return d; } };
  const E=()=>window.MSSUPENQ;
  const TABS={enquiries:'Enquiries',replies:'Saved replies'};
  const PK='ms-sup-enqview';
  const pref=()=>Object.assign({st:'open',type:'',person:'',project:'',due:'',sort:'due',dir:1,hidden:['at'],density:'comfy',perPage:25,q:''},J(PK,{}));
  const setPref=o=>{ try{ localStorage.setItem(PK,JSON.stringify(Object.assign(pref(),o))); }catch(e){} };
  let page=1, openRows=new Set(), sel=new Set();
  const DIST0='Mojo Promotions';
  const fromOf=e=>e.from||DIST0;
  const n=v=>Number(v||0).toLocaleString('en-GB');
  const fDay=t=>t?new Date(t).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}):'';
  const fDT=t=>{ if(!t) return ''; const d=new Date(t); return d.toLocaleDateString('en-GB',{day:'numeric',month:'short'})+' '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}); };
  const isoD=t=>{ const d=new Date(t); return isNaN(d)?'':d.toISOString().slice(0,10); };
  const disp=iso=>iso?new Date(iso).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'}):'';
  const addD=days=>isoD(Date.now()+days*864e5);
  const TY={stock:['Stock check','b-rec'],delivery:['Delivery date','b-feat'],quote:['Quote request','b-pend']};

  /* ---------- lookups ---------- */
  const prodOf=(sup,e)=>((window.MSCAT&&MSCAT.all())||[]).find(p=>p.supplier===sup&&p.name===e.product)||null;
  const codeOf=p=>p&&window.MSSUPPROD&&MSSUPPROD.codeOf?MSSUPPROD.codeOf(p):(p&&p.code)||'';
  const imgOf=p=>{ if(!p) return ''; const s=(window.STORE&&STORE.products||[]).find(x=>x.supplier===p.supplier&&(x.id===p.id||x.name===p.name))||{}; return p.image||s.imgUrl||'assets/products/'+String(p.dept||'lifestyle').toLowerCase().replace(/[^a-z]/g,'')+'.png'; };
  const X=()=>window.MSSUPX;
  const personOf=e=>{ let u=null; try{ const C=X()&&X().company?X().company(fromOf(e)):null; u=C?X().people(C).find(x=>x.n===e.by):null; }catch(err){} return u||{n:e.by||'',email:''}; };
  const ini=s=>String(s||'?').split(/\s+/).map(w=>w[0]).join('').slice(0,2).toUpperCase();
  const hue=s=>[...String(s)].reduce((h,c)=>(h*31+c.charCodeAt(0))>>>0,7)%360;
  const face=u=>X()&&X().face?X().face(u):`<span class="se-av" style="background:hsl(${hue(u.n)} 40% 45%)">${esc(ini(u.n))}</span>`;
  const logo=(name,sz)=>window.MSLOGOS&&MSLOGOS.mark?MSLOGOS.mark(name,sz):`<span class="se-av" style="background:hsl(${hue(name)} 45% 42%);border-radius:7px">${esc(ini(name))}</span>`;

  /* ---------- state of each enquiry ---------- */
  const stOf=e=>E().expired(e)?'expired':e.status==='withdrawn'?'expired':e.status;   // open · asked · answered · declined · expired
  const ST={open:['To answer','#5860a6'],asked:['Waiting on distributor','#b54708'],answered:['Answered','#067647'],declined:['Declined','#b42318'],expired:['Expired','#667085']};
  const bucket=e=>{ const s=stOf(e); return s==='declined'||s==='expired'?'closed':s; };
  const left=e=>{ if(stOf(e)!=='open') return ''; const ms=new Date(e.due||e.at)-Date.now(), h=Math.round(ms/36e5);
    if(ms<0){ const d=Math.ceil(-ms/864e5); return `<span class="se-tl late">Overdue${-ms>=864e5?' · '+d+' day'+(d>1?'s':''):' · '+Math.max(1,-h)+'h'}</span>`; }
    if(h<24) return `<span class="se-tl soon">${Math.max(1,h)}h left</span>`; const d=Math.round(h/24); return `<span class="se-tl">${d} day${d>1?'s':''} left</span>`; };
  const today=t=>{ const d=new Date(t), x=new Date(); return d.toDateString()===x.toDateString(); };
  const thisWeek=t=>Date.now()-new Date(t)<7*864e5;
  const dueBand=e=>{ if(stOf(e)!=='open') return ''; const d=new Date(e.due||e.at); return d<new Date()?'overdue':today(d)?'today':d-Date.now()<7*864e5?'week':'later'; };
  const respH=L=>{ const A=L.filter(e=>e.reply&&e.reply.at&&!e.reply.declined).map(e=>(new Date(e.reply.at)-new Date(e.at))/36e5).filter(h=>h>=0); return A.length?A.reduce((a,b)=>a+b,0)/A.length:null; };
  const fH=h=>h==null?'—':h<1?'Under 1h':h<48?Math.round(h)+'h':Math.round(h/24)+' days';

  // a quote that turned into an order: a line for this product from the same distributor placed after the reply
  function orderFor(sup,e){ if(e.type!=='quote'||!e.reply||!e.reply.at) return null; const O=J('ms-orders',[]);
    for(const o of O){ if((o.distributor||DIST0)!==fromOf(e)) continue; const i=(o.lines||[]).findIndex(l=>(l.supOv||l.supplier)===sup&&l.name===e.product); if(i>=0&&new Date(o.placedAt||o.placed||0)>=new Date(e.reply.at)-864e5) return {ref:o.ref,href:'Merchsmith Orders.html#order='+o.id+'&item='+i}; }
    return null; }

  /* ---------- filtering ---------- */
  function rows(sup,F){ const DF=window.MSSUPDIST?MSSUPDIST.get():''; let L=E().list({supplier:sup}).filter(e=>!DF||fromOf(e)===DF);
    const all=L;
    if(F.type) L=L.filter(e=>e.type===F.type);
    if(F.person) L=L.filter(e=>e.by===F.person);
    if(F.project) L=L.filter(e=>(e.project||'')===F.project);
    if(F.due) L=L.filter(e=>F.due==='answeredweek'?(e.status==='answered'&&e.reply&&thisWeek(e.reply.at)):dueBand(e)===F.due);
    if(F.q){ const q=F.q.toLowerCase(); L=L.filter(e=>{ const p=prodOf(sup,e); return [e.product,codeOf(p),e.variant,fromOf(e),e.by,e.project,e.notes,(e.reply||{}).message,(e.comments||[]).map(c=>c.t).join(' ')].join(' ').toLowerCase().includes(q); }); }
    const counts={open:0,asked:0,answered:0,closed:0,all:L.length}; L.forEach(e=>counts[bucket(e)]++);
    if(F.st!=='all') L=L.filter(e=>bucket(e)===F.st);
    const key={type:e=>e.type,product:e=>e.product,qty:e=>+e.qty||0,from:e=>fromOf(e),by:e=>e.by||'',project:e=>e.project||'',at:e=>+new Date(e.at),due:e=>+new Date(e.due||e.at),status:e=>Object.keys(ST).indexOf(stOf(e))}[F.sort]||(e=>+new Date(e.due||e.at));
    L=L.slice().sort((a,b)=>{ const x=key(a), y=key(b); return (x>y?1:x<y?-1:0)*F.dir; });
    return {L,all,counts}; }

  /* ---------- page ---------- */
  const COLS=[['qty','Quantity'],['from','Distributor'],['by','Person'],['project','Project'],['at','Received'],['due','Answer by'],['status','Status']];
  const CSS=`<style id="seCss">
    .se-figs{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:10px;margin:0 0 16px} .se-fig{font:inherit;text-align:left;background:#fff;border:1.5px solid var(--line-soft,#e6e4dc);border-radius:14px;padding:12px 14px;cursor:pointer}
    .se-fig:hover{border-color:var(--periwinkle,#8f96e0)} .se-fig.on{border-color:var(--ink,#101828);box-shadow:inset 0 0 0 1px var(--ink,#101828)} .se-fig span{display:block;font-size:12px;font-weight:700;color:var(--text-soft,#667085)} .se-fig b{font-size:22px;letter-spacing:-.01em} .se-fig.warn b{color:#b42318}
    .se-bar{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 10px} .se-q{font:inherit;font-size:13.5px;border:1.5px solid var(--line-soft,#e6e4dc);border-radius:999px;padding:7px 14px;min-width:240px;flex:1 1 240px;max-width:360px;background:#fff}
    .se-sel{font:inherit;font-weight:700;font-size:13px;border:1.5px solid var(--line-soft,#e6e4dc);border-radius:999px;padding:6px 12px;background:#fff;color:var(--ink);cursor:pointer}
    .se-pill{font:inherit;font-weight:700;font-size:13px;border-radius:999px;padding:7px 13px;cursor:pointer;border:1.5px solid var(--line-soft,#e6e4dc);background:#fff;color:var(--ink)} .se-pill.on{background:var(--ink);border-color:var(--ink);color:#fff}
    .se-tabs{display:flex;gap:2px;border-bottom:1.5px solid var(--line-soft,#e6e4dc);margin:4px 0 12px;flex-wrap:wrap} .se-tab{font:inherit;font-weight:700;font-size:13.5px;background:none;border:0;border-bottom:2.5px solid transparent;margin-bottom:-1.5px;padding:9px 12px;cursor:pointer;color:var(--text-soft,#667085)}
    .se-tab.on{color:var(--ink);border-bottom-color:var(--periwinkle-deep,#5860a6)} .se-tab i{font-style:normal;font-size:11.5px;background:var(--paper,#f2f1ec);border-radius:999px;padding:1px 7px;margin-left:5px}
    .se-link{font:inherit;font-weight:700;font-size:13px;background:none;border:0;color:var(--periwinkle-deep,#5860a6);cursor:pointer;padding:4px 6px}
    .se-menu{position:relative} .se-pop{position:absolute;right:0;top:calc(100% + 6px);background:#fff;border:1px solid var(--line-soft,#e6e4dc);border-radius:12px;box-shadow:0 14px 40px rgba(16,24,40,.14);padding:10px 12px;z-index:30;min-width:200px;font-size:13px}
    .se-pop label{display:flex;gap:8px;align-items:center;padding:4px 0;font-weight:600} .se-pop h5{margin:6px 0 4px;font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--text-soft,#667085)}
    .se-t{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border:1px solid var(--line-soft,#e6e4dc);border-radius:14px;overflow:hidden;font-size:13.5px}
    .se-t th{text-align:left;font-size:12px;font-weight:800;color:var(--text-soft,#667085);padding:10px 10px;border-bottom:1px solid var(--line-soft,#e6e4dc);background:var(--paper,#faf9f6);white-space:nowrap}
    .se-t th[data-sort]{cursor:pointer} .se-t th[data-sort]:hover{color:var(--ink)} .se-t th .ar{font-size:10px;margin-left:3px}
    .se-t td{padding:11px 10px;border-bottom:1px solid var(--line-soft,#efeee8);vertical-align:top} .se-t.compact td{padding:6px 10px}
    .se-t tr.new td:first-child{box-shadow:inset 3px 0 0 var(--periwinkle-deep,#5860a6)} .se-t tr.new .se-pn{font-weight:800}
    .se-t tr.x td{background:var(--paper,#faf9f6)} .se-sm{font-size:12px;color:var(--text-soft,#667085)}
    .se-prod{display:flex;gap:10px;align-items:flex-start;cursor:pointer;background:none;border:0;padding:0;font:inherit;text-align:left;color:inherit} .se-prod img{width:40px;height:40px;border-radius:9px;object-fit:cover;background:var(--paper,#f2f1ec);flex:none}
    .se-t.compact .se-prod img{width:28px;height:28px} .se-prod:hover .se-pn{text-decoration:underline} .mono{font-family:ui-monospace,Menlo,monospace;font-size:11.5px}
    .se-who{display:flex;gap:8px;align-items:flex-start;background:none;border:0;padding:0;font:inherit;color:inherit;cursor:pointer;text-align:left;text-decoration:none} .se-who .nm{white-space:nowrap;padding-top:4px;display:inline-block} .se-who .se-sm{white-space:nowrap} .se-who:hover .nm{text-decoration:underline}
    .se-who .sx-av,.se-av{width:26px;height:26px;border-radius:50%;display:inline-grid;place-items:center;color:#fff;font-size:10.5px;font-weight:800;overflow:hidden;flex:none} .se-who .sx-av img{width:100%;height:100%;object-fit:cover}
    .se-tl{display:inline-block;font-size:11.5px;font-weight:800;border-radius:999px;padding:2px 8px;background:var(--paper,#f2f1ec);color:#475467;margin-top:3px} .se-tl.soon{background:#fef0c7;color:#93370d} .se-tl.late{background:#fee4e2;color:#b42318}
    .se-st{font-size:12px;font-weight:800} .se-ic{font:inherit;width:32px;height:32px;border-radius:9px;border:1.5px solid var(--line-soft,#e6e4dc);background:#fff;cursor:pointer;display:inline-grid;place-items:center;color:var(--ink);text-decoration:none;font-size:14px}
    .se-ic:hover{border-color:var(--periwinkle,#8f96e0)} .se-act{display:flex;gap:6px;justify-content:flex-end;align-items:center;white-space:nowrap}
    .se-btn{font:inherit;font-weight:800;font-size:13px;border:0;border-radius:10px;padding:8px 14px;cursor:pointer;background:var(--periwinkle-deep,#5860a6);color:#fff} .se-btn.g{background:#fff;color:var(--ink);border:1.5px solid var(--line-soft,#e6e4dc)}
    .se-exp{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:18px;padding:6px 4px 4px} .se-exp h5{margin:0 0 6px;font-size:11.5px;text-transform:uppercase;letter-spacing:.04em;color:var(--text-soft,#667085)}
    .se-exp p{margin:0 0 8px;line-height:1.5} .se-mail{background:#fff;border:1px solid var(--line-soft,#e6e4dc);border-radius:10px;padding:10px 12px;font-size:12.5px;white-space:pre-wrap;max-height:180px;overflow:auto}
    .se-hist{list-style:none;margin:0;padding:0;font-size:12.5px} .se-hist li{padding:0 0 7px 14px;position:relative} .se-hist li:before{content:'';position:absolute;left:0;top:6px;width:6px;height:6px;border-radius:50%;background:var(--periwinkle,#8f96e0)}
    .se-cm{background:#fff;border:1px solid var(--line-soft,#e6e4dc);border-radius:10px;padding:8px 10px;font-size:12.5px;margin-bottom:6px} .se-cmf{display:flex;gap:6px} .se-cmf input{flex:1;font:inherit;font-size:13px;border:1.5px solid var(--line-soft,#e6e4dc);border-radius:9px;padding:7px 10px}
    .se-bulk{display:flex;gap:8px;align-items:center;background:var(--ink,#101828);color:#fff;border-radius:12px;padding:8px 12px;margin:0 0 10px;font-size:13px;font-weight:700;flex-wrap:wrap} .se-bulk button{font:inherit;font-weight:800;font-size:12.5px;border:1.5px solid rgba(255,255,255,.35);background:none;color:#fff;border-radius:9px;padding:6px 11px;cursor:pointer} .se-bulk button[disabled]{opacity:.4;cursor:not-allowed}
    .se-pg{display:flex;justify-content:space-between;align-items:center;margin:10px 2px;font-size:13px;color:var(--text-soft,#667085)} .se-pg button{font:inherit;font-weight:700;border:1.5px solid var(--line-soft,#e6e4dc);background:#fff;border-radius:9px;padding:5px 11px;cursor:pointer} .se-pg button[disabled]{opacity:.4;cursor:default}
    .se-link2{color:var(--periwinkle-deep,#5860a6);font-weight:700;text-decoration:none} .se-link2:hover{text-decoration:underline}
    @media (max-width:900px){ .se-figs{grid-template-columns:repeat(2,minmax(0,1fr))} .se-exp{grid-template-columns:1fr} }
  </style>`;

  function figures(sup){ const DF=window.MSSUPDIST?MSSUPDIST.get():''; const L=E().list({supplier:sup}).filter(e=>!DF||fromOf(e)===DF), F=pref();
    const open=L.filter(e=>stOf(e)==='open'), over=open.filter(e=>dueBand(e)==='overdue').length, tod=open.filter(e=>dueBand(e)==='today').length, wk=L.filter(e=>e.status==='answered'&&e.reply&&thisWeek(e.reply.at)).length;
    const fig=(k,l,v,warn)=>`<button class="se-fig${warn?' warn':''}${k&&((k==='open'&&F.st==='open'&&!F.due)||F.due===k)?' on':''}" data-sefig="${k}"><span>${l}</span><b>${v}</b></button>`;
    return `<div class="se-figs">${fig('open','To answer',open.length)}${fig('overdue','Overdue',over,over>0)}${fig('today','Due today',tod)}${fig('answeredweek','Answered this week',wk)}<button class="se-fig" data-sefig="" title="From when an enquiry arrives to your answer"><span>Average response</span><b>${fH(respH(L))}</b></button></div>`; }

  function enquiriesHTML(sup){ if(!E()) return '<div class="card">Enquiries aren’t available on this page.</div>';
    E().sweep&&E().sweep(); const F=pref(), {L,all,counts}=rows(sup,F), hid=new Set(F.hidden), show=k=>!hid.has(k)&&!(k==='status'&&F.st==='open');   // everything in To answer has the same status
    const people=[...new Set(all.map(e=>e.by).filter(Boolean))].sort(), projects=[...new Set(all.map(e=>e.project).filter(Boolean))].sort();
    const pages=Math.max(1,Math.ceil(L.length/F.perPage)); if(page>pages) page=pages; const P=L.slice((page-1)*F.perPage,page*F.perPage);
    const filtered=F.q||F.type||F.person||F.project||F.due||(window.MSSUPDIST&&MSSUPDIST.get());
    const th=(k,l)=>`<th data-sort="${k}">${l}${F.sort===k?`<span class="ar">${F.dir>0?'▲':'▼'}</span>`:''}</th>`;
    const opt=(v,l,cur)=>`<option value="${esc(v)}"${v===cur?' selected':''}>${esc(l)}</option>`;
    const selN=[...sel].filter(id=>L.some(e=>e.id===id)).length;
    return CSS+`<p class="psub" style="margin:-6px 0 16px">Distributors ask you to confirm stock, delivery dates and prices here. Your answer goes straight back to them. <button class="se-link" data-segoreplies>Saved replies</button></p>
      ${figures(sup)}
      <div class="se-bar"><input class="se-q" type="search" placeholder="Search product, code, distributor, person, project or note" value="${esc(F.q)}" data-seq aria-label="Search enquiries">
        ${[['','All types'],['stock','Stock checks'],['delivery','Delivery dates'],['quote','Quotes']].map(([k,l])=>`<button class="se-pill${F.type===k?' on':''}" data-setype="${k}">${l}</button>`).join('')}</div>
      <div class="se-bar">${window.MSSUPDIST?MSSUPDIST.select(sup,'se-sel'):''}
        <select class="se-sel" data-sef="person" aria-label="Person">${opt('','Anyone',F.person)}${people.map(p=>opt(p,p,F.person)).join('')}</select>
        <select class="se-sel" data-sef="project" aria-label="Project">${opt('','All projects',F.project)}${projects.map(p=>opt(p,p,F.project)).join('')}</select>
        <select class="se-sel" data-sef="due" aria-label="Answer by">${opt('','Any due date',F.due)}${opt('overdue','Overdue',F.due)}${opt('today','Due today',F.due)}${opt('week','Due this week',F.due)}${opt('later','Due later',F.due)}${opt('answeredweek','Answered this week',F.due)}</select>
        ${filtered?'<button class="se-link" data-seclear>Clear filters</button>':''}
        <span style="flex:1"></span>
        <div class="se-menu"><button class="se-sel" data-sepop="cols" aria-expanded="false">Columns &amp; view</button><div class="se-pop" data-sepopbox="cols" hidden>
          <h5>Columns</h5>${COLS.map(([k,l])=>`<label><input type="checkbox" data-secol="${k}"${show(k)?' checked':''}> ${l}</label>`).join('')}
          <h5>Rows</h5><label><input type="radio" name="seden" data-seden="comfy"${F.density!=='compact'?' checked':''}> Comfortable</label><label><input type="radio" name="seden" data-seden="compact"${F.density==='compact'?' checked':''}> Compact</label></div></div>
        <button class="se-sel" data-secsv title="Export the enquiries shown as a CSV file">Export CSV</button></div>
      <div class="se-tabs" role="tablist">${[['open','To answer'],['asked','Waiting on distributor'],['answered','Answered'],['closed','Declined & expired'],['all','All']].map(([k,l])=>`<button class="se-tab${F.st===k?' on':''}" role="tab" aria-selected="${F.st===k}" data-sest="${k}">${l}<i>${counts[k]}</i></button>`).join('')}</div>
      ${selN?bulkBar(sup,L):''}
      ${P.length?`<div style="overflow-x:auto"><table class="se-t${F.density==='compact'?' compact':''}"><thead><tr><th style="width:28px"><input type="checkbox" data-seall aria-label="Select all shown"${P.every(e=>sel.has(e.id))?' checked':''}></th>${th('type','Enquiry')}${th('product','Product')}
        ${show('qty')?th('qty','Quantity'):''}${show('from')?th('from','Distributor'):''}${show('by')?th('by','Person'):''}${show('project')?th('project','Project'):''}${show('at')?th('at','Received'):''}${show('due')?th('due','Answer by'):''}${show('status')?th('status','Status'):''}<th></th></tr></thead><tbody>
        ${P.map(e=>rowHTML(sup,e,show)).join('')}</tbody></table></div>
        <div class="se-pg"><span>${L.length?((page-1)*F.perPage+1)+'–'+Math.min(L.length,page*F.perPage)+' of '+L.length:''}</span><span style="display:flex;gap:6px;align-items:center">
          <select class="se-sel" data-sepp aria-label="Rows per page">${[25,50,100].map(v=>`<option${v===F.perPage?' selected':''}>${v}</option>`).join('')}</select>
          <button data-sepg="-1"${page<=1?' disabled':''}>Previous</button><button data-sepg="1"${page>=pages?' disabled':''}>Next</button></span></div>`
      :`<div class="card"><h3 style="margin:0 0 4px">${filtered?'No enquiries match':F.st==='open'?'Nothing to answer':'Nothing here yet'}</h3><p style="margin:0;color:var(--text-soft)">${filtered?'Try clearing the filters.':F.st==='open'?'When a distributor asks you to check stock, confirm a delivery date or quote, it shows here.':'Enquiries move here as you answer them.'}</p></div>`}`; }

  function bulkBar(sup,L){ const S=L.filter(e=>sel.has(e.id)), st=S.filter(e=>e.type==='stock'&&stOf(e)==='open'), same=st.length>=2&&st.length===S.length&&new Set(st.map(e=>e.product)).size===1;
    return `<div class="se-bulk"><span>${S.length} selected</span><button data-sebulk="viewed">Mark as viewed</button><button data-sebulk="csv">Export CSV</button>
      <button data-sebulk="stock"${same?'':' disabled'} title="${same?'One answer for all of them':'Select two or more open stock checks for the same product'}">Answer stock checks together</button><span style="flex:1"></span><button data-sebulk="none">Clear</button></div>`; }

  function rowHTML(sup,e,show){ const p=prodOf(sup,e), u=personOf(e), s=stOf(e), x=openRows.has(e.id), isNew=!e.viewedAt&&s==='open', ord=orderFor(sup,e), r=e.reply||{};
    const statusCell=s==='open'?`<span class="se-st" style="color:${ST.open[1]}">${e.withdrawn?'Answer withdrawn':'To answer'}</span>`:
      s==='answered'||s==='declined'?`<b style="font-size:13px">${esc(E().replyText(e))}</b><div class="se-sm">${esc(r.by||'')} · ${fDT(r.at)}</div>${r.message?`<div class="se-sm" style="max-width:240px">“${esc(r.message)}”</div>`:''}${e.type==='stock'&&r.available&&r.reservedUntilISO&&!r.released?'<a class="se-link2 se-sm" href="#tab=reservations">See reservation</a>':''}${ord?`<div class="se-sm">Ordered · <a class="se-link2" href="${esc(ord.href)}">${esc(ord.ref)}</a></div>`:''}`:
      s==='asked'?`<span class="se-st" style="color:${ST.asked[1]}">Waiting on distributor</span><div class="se-sm" style="max-width:240px">You asked: “${esc((e.question||{}).t||'')}”</div>`:`<span class="se-st" style="color:${ST.expired[1]}">Expired</span><div class="se-sm">Not answered in time</div>`;
    const chat=`<button class="se-ic" data-sechat="${esc(e.id)}" title="Chat with ${esc(e.by||fromOf(e))}" aria-label="Chat">💬</button>`;
    const mail=u.email?`<a class="se-ic" href="mailto:${esc(u.email)}?subject=${encodeURIComponent('Re: '+TY[e.type][0]+' · '+e.product)}" title="Email ${esc(u.email)}" aria-label="Email">✉</a>`:'';
    const main=s==='open'?`<button class="se-btn" data-ser="${esc(e.id)}">Reply</button>`:s==='asked'?`<button class="se-btn g" data-seresume="${esc(e.id)}" title="They’ve answered your question">Back to answer</button>`:s==='answered'?`<button class="se-btn g" data-ser="${esc(e.id)}">Edit</button>`:'';
    return `<tr class="${isNew?'new':''}${x?' x':''}" data-serow="${esc(e.id)}"><td><input type="checkbox" data-sesel="${esc(e.id)}"${sel.has(e.id)?' checked':''} aria-label="Select"></td>
      <td><span class="badge ${TY[e.type][1]}">${TY[e.type][0]}</span>${isNew?'<div class="se-sm" style="font-weight:800;color:var(--periwinkle-deep,#5860a6);margin-top:3px">New</div>':''}</td>
      <td><button class="se-prod" data-seprod="${esc(e.id)}" title="${p?'Open product':''}"><img src="${esc(imgOf(p))}" alt="" onerror="this.style.visibility='hidden'"><span><span class="se-pn">${esc(e.product)}</span>${p?`<div class="mono se-sm">${esc(codeOf(p))}</div>`:''}${e.variant?`<div class="se-sm">${esc(e.variant)}</div>`:''}</span></button>
        ${e.notes&&!x?`<div class="se-sm" style="max-width:300px;margin-top:4px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">“${esc(e.notes)}”</div>`:''}</td>
      ${show('qty')?`<td>${e.qty?n(e.qty):'—'}${e.type==='delivery'&&e.needBy?`<div class="se-sm">needed ${fDay(e.needBy)}</div>`:''}</td>`:''}
      ${show('from')?`<td><a class="se-who" href="#tab=distributors&d=${encodeURIComponent(fromOf(e))}" title="Open ${esc(fromOf(e))}">${logo(fromOf(e),26)}<span class="nm">${esc(fromOf(e))}</span></a></td>`:''}
      ${show('by')?`<td>${e.by?`<button class="se-who" data-seperson="${esc(e.id)}" title="Open profile">${face(u)}<span><span class="nm">${esc(e.by)}</span>${u.title?`<div class="se-sm">${esc(u.title)}</div>`:''}</span></button>`:'—'}</td>`:''}
      ${show('project')?`<td style="white-space:nowrap">${esc(e.project||'—')}</td>`:''}
      ${show('at')?`<td style="white-space:nowrap">${fDT(e.at)}</td>`:''}
      ${show('due')?`<td style="white-space:nowrap">${fDT(e.due||e.at)}<div>${left(e)}</div></td>`:''}
      ${show('status')?`<td>${statusCell}</td>`:''}
      <td><div class="se-act">${main}${chat}${mail}<button class="se-ic" data-sex="${esc(e.id)}" aria-expanded="${x}" title="${x?'Hide details':'Details, history and comments'}">${x?'▴':'▾'}</button></div></td></tr>
      ${x?`<tr class="x"><td></td><td colspan="20">${expHTML(sup,e,s)}</td></tr>`:''}`; }

  function expHTML(sup,e,s){ const H=[{at:e.at,t:'Received from '+(e.by?e.by+', ':'')+fromOf(e)+(e.to?' · emailed to '+e.to:'')}];
    if(e.viewedAt&&!(e.log||[]).some(l=>l.ev==='viewed')) H.push({at:e.viewedAt,t:'Viewed'});
    (e.log||[]).forEach(l=>H.push({at:l.at,t:({viewed:'Viewed',answered:'Answered',edited:'Answer changed',asked:'Question sent',declined:'Declined',withdrawn:'Answer withdrawn',reopened:'Back to To answer'}[l.ev]||l.ev)+(l.by&&l.ev!=='viewed'?' by '+l.by:'')+(l.t?' · '+l.t:'')}));
    if(e.reply&&!(e.log||[]).some(l=>l.ev==='answered'||l.ev==='declined')) H.push({at:e.reply.at,t:'Answered'+(e.reply.by?' by '+e.reply.by:'')+' · '+E().replyText(e)});
    H.sort((a,b)=>new Date(a.at)-new Date(b.at));
    const r=e.reply||{}, extra=s==='answered'||s==='declined'?`<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">${s==='answered'?`<button class="se-btn g" data-ser="${esc(e.id)}">Edit answer</button>`:''}<button class="se-btn g" data-sewd="${esc(e.id)}">Withdraw ${s==='declined'?'decline':'answer'}</button></div>`:
      s==='open'?`<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap"><button class="se-btn g" data-ser="${esc(e.id)}" data-semode="ask">Ask a question</button><button class="se-btn g" data-ser="${esc(e.id)}" data-semode="decline">Decline</button></div>`:'';
    return `<div class="se-exp"><div><h5>Their note</h5><p>${e.notes?esc(e.notes):'<span class="se-sm">No note.</span>'}</p>
        ${e.type==='delivery'&&e.needBy?`<p class="se-sm">Delivery needed by <b style="color:var(--ink)">${fDay(e.needBy)}</b></p>`:''}
        ${e.email?`<h5>Email sent to you</h5><div class="se-mail"><b>${esc(e.email.subject||'')}</b>\n\n${esc(e.email.body||'')}</div>`:''}
        ${r.message?`<h5 style="margin-top:10px">Your message</h5><p>“${esc(r.message)}”</p>`:''}${extra}</div>
      <div><h5>History</h5><ul class="se-hist">${H.map(h=>`<li><span class="se-sm">${fDT(h.at)}</span><br>${esc(h.t)}</li>`).join('')}</ul></div>
      <div><h5>Team comments</h5><p class="se-sm" style="margin-top:-2px">Only your team sees these.</p>${(e.comments||[]).map(c=>`<div class="se-cm"><b>${esc(c.by)}</b> <span class="se-sm">${fDT(c.at)}</span><div>${esc(c.t)}</div></div>`).join('')}
        <form class="se-cmf" data-secm="${esc(e.id)}"><input placeholder="Add a comment" aria-label="Add a comment"><button class="se-btn g" type="submit">Add</button></form></div></div>`; }

  /* ---------- the answer form ---------- */
  const REASONS=['We don’t supply this','Can’t meet the quantity','Can’t brand it that way','Can’t meet the price or date','Other'];
  function form(sup,ids,mode,toast,redraw){ const es=ids.map(id=>E().get(id)).filter(Boolean); if(!es.length) return; const e=es[0], r=(e.status==='answered'&&e.reply)||{}, multi=es.length>1;
    const QR=E().replies(sup).filter(q=>q.type==='any'||q.type===e.type);
    const w=document.createElement('div'); w.className='sef-scrim';
    const need=e.needBy?new Date(e.needBy):null, ML=window.MSLead, wd=(d,k)=>ML?isoD(ML.subWorkingDays(d,k)):isoD(+d-k*1.4*864e5);
    const answerFields=e.type==='stock'?`<div class="sef-rad" data-sefst>${[['in','In stock'],['part','Part stock'],['out','Out of stock']].map(([k,l],i)=>`<label><input type="radio" name="sefst" value="${k}"${(r.partial?'part':r.available===false?'out':'in')===k?' checked':''}> ${l}</label>`).join('')}</div>
        <div class="sef-g" data-show="part"><label class="sef-f">Available now<input type="number" min="0" data-k="now" value="${esc(r.partial?r.partial.now:'')}" placeholder="${multi?'':esc(Math.round((+e.qty||0)/2))}"></label><label class="sef-f">The rest by<input type="date" data-k="rest" value="${esc(r.partial?isoD(r.partial.restISO):addD(14))}"></label></div>
        <div class="sef-g" data-show="in part"><label class="sef-f"><span><input type="checkbox" data-k="hold"${r.reservedUntilISO||!e.reply?' checked':''}> Reserve it until</span><input type="date" data-k="until" value="${esc(r.reservedUntilISO?isoD(r.reservedUntilISO):ML?isoD(ML.addWorkingDays(new Date(),10)):addD(14))}"></label></div>
        <div class="sef-g" data-show="out"><label class="sef-f">Back in stock<input type="date" data-k="back" value="${esc(r.backISO?isoD(r.backISO):'')}"></label></div>`
      :e.type==='delivery'?`<div class="sef-rad" data-sefst>${[['in','We can meet it'],['out','We can’t meet it']].map(([k,l])=>`<label><input type="radio" name="sefst" value="${k}"${(r.achievable===false?'out':'in')===k?' checked':''}> ${l}</label>`).join('')}</div>
        <p class="sef-p">Delivery needed by <b>${need?fDay(need):'the date asked'}</b>.</p>
        <div class="sef-g" data-show="in"><label class="sef-f">Order needed by<input type="date" data-k="order" value="${esc(r.orderRequiredISO?isoD(r.orderRequiredISO):need?wd(need,8):addD(5))}"></label><label class="sef-f">Proof approved by<input type="date" data-k="proof" value="${esc(r.proofISO?isoD(r.proofISO):need?wd(need,9):addD(4))}"></label></div>
        <div class="sef-g" data-show="out"><label class="sef-f">Earliest date we can do<input type="date" data-k="alt" value="${esc(r.altISO?isoD(r.altISO):need?isoD(+need+7*864e5):'')}"></label></div>
        <div class="sef-g"><label class="sef-f">Stock<select data-k="stk"><option value="">Not checked</option><option value="y"${r.stockAvailable===true?' selected':''}>In stock — reserve it</option><option value="n"${r.stockAvailable===false?' selected':''}>Out of stock</option></select></label><label class="sef-f">Reserve until<input type="date" data-k="until" value="${esc(r.reservedUntilISO?isoD(r.reservedUntilISO):ML?isoD(ML.addWorkingDays(new Date(),10)):addD(14))}"></label></div>`
      :`<div class="sef-g"><label class="sef-f">Unit price (£, inc. branding)<input data-k="unit" type="number" min="0" step="0.01" value="${esc(r.unit||'')}"></label><label class="sef-f">Setup (£, one-off)<input data-k="setup" type="number" min="0" step="0.01" value="${esc(r.setup!=null?r.setup:0)}"></label>
        <label class="sef-f">Lead time (working days)<input data-k="lead" type="number" min="1" step="1" value="${esc(r.leadDays||10)}"></label><label class="sef-f">Valid for (days)<input data-k="valid" type="number" min="1" step="1" value="${esc(r.validDays||30)}"></label></div>`;
    w.innerHTML=`<style>.sef-m [hidden]{display:none!important} .sef-scrim{position:fixed;inset:0;background:rgba(16,24,40,.45);z-index:2100;display:grid;place-items:center;padding:16px;font-family:var(--sans,inherit)}
      .sef-m{background:#fff;border-radius:16px;width:min(560px,100%);max-height:calc(100vh - 32px);overflow:auto;padding:22px 24px;box-shadow:0 30px 80px rgba(16,24,40,.25)} .sef-m h3{margin:0 0 4px;font-size:18px} .sef-p{margin:0 0 12px;color:#667085;font-size:13px}
      .sef-modes{display:flex;gap:4px;background:#f2f4f7;border-radius:10px;padding:3px;margin:0 0 14px} .sef-modes button{flex:1;font:inherit;font-weight:700;font-size:13px;border:0;background:none;border-radius:8px;padding:7px;cursor:pointer;color:#475467} .sef-modes button.on{background:#fff;color:#101828;box-shadow:0 1px 3px rgba(16,24,40,.12)}
      .sef-rad{display:flex;gap:14px;margin:0 0 12px;font-size:14px;font-weight:700;flex-wrap:wrap} .sef-rad label{display:flex;gap:6px;align-items:center;cursor:pointer}
      .sef-g{display:grid;grid-template-columns:1fr 1fr;gap:10px} .sef-f{display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:700;color:#475467;margin-bottom:10px} .sef-f span{display:flex;gap:6px;align-items:center}
      .sef-f input:not([type=checkbox]),.sef-f textarea,.sef-f select{font:inherit;font-size:14px;font-weight:500;border:1.5px solid #e4e7ec;border-radius:10px;padding:9px 11px;color:#101828}
      .sef-qr{display:flex;gap:6px;flex-wrap:wrap;margin:-4px 0 10px} .sef-qr button{font:inherit;font-size:12px;font-weight:700;border:1.5px solid #e4e7ec;background:#fff;border-radius:999px;padding:4px 10px;cursor:pointer} .sef-qr button:hover{border-color:#8f96e0}
      .sef-chk{display:flex;gap:7px;align-items:center;font-size:13px;font-weight:600;color:#475467;margin:0 0 10px}
      .sef-ft{display:flex;justify-content:flex-end;gap:8px;margin-top:6px} .sef-b{font:inherit;font-weight:800;font-size:13.5px;border-radius:10px;padding:10px 16px;cursor:pointer;border:0;background:var(--periwinkle-deep,#5860a6);color:#fff} .sef-b.g{background:#fff;color:#344054;border:1.5px solid #e4e7ec} .sef-e{color:#b42318;font-size:13px;margin:0;min-height:0}</style>
      <div class="sef-m" role="dialog" aria-modal="true" aria-label="Reply to enquiry">
        <h3>${multi?es.length+' stock checks':TY[e.type][0]} · ${esc(e.product)}</h3>
        <p class="sef-p">${multi?es.map(x=>esc(fromOf(x))+' · '+n(x.qty)).join(' · '):`${esc(fromOf(e))}${e.by?' · '+esc(e.by):''}${e.qty?' · '+n(e.qty):''}${e.variant?' × '+esc(e.variant):''}${e.notes?' · “'+esc(e.notes)+'”':''}`}</p>
        ${multi?'':`<div class="sef-modes">${[['answer','Answer'],['ask','Ask a question'],['decline','Decline']].map(([k,l])=>`<button type="button" data-m="${k}" class="${k===mode?'on':''}">${l}</button>`).join('')}</div>`}
        <div data-pane="answer">${answerFields}</div>
        <div data-pane="decline"><label class="sef-f">Reason<select data-k="reason">${REASONS.map(x=>`<option>${x}</option>`).join('')}</select></label></div>
        <div data-pane="ask"><p class="sef-p" style="margin-top:-4px">The enquiry waits for their answer under “Waiting on distributor”.</p></div>
        <label class="sef-f"><span data-msgl>Message to ${esc(multi?'the distributors':e.by||fromOf(e))}</span><textarea data-k="msg" rows="3" placeholder="Anything they should know">${esc(r.message||r.notes||'')}</textarea></label>
        ${QR.length?`<div class="sef-qr" data-pane="answer decline"><span class="se-sm" style="align-self:center">Quick replies:</span>${QR.map(q=>`<button type="button" data-qr="${esc(q.id)}" title="${esc(q.text)}">${esc(q.title)}</button>`).join('')}</div>`:''}
        <label class="sef-chk" data-pane="answer decline"><input type="checkbox" data-k="save"> Save this message as a quick reply</label>
        <label class="sef-chk" data-pane="ask"><input type="checkbox" data-k="chat" checked> Also send it in chat</label>
        <p class="sef-e" data-e></p>
        <div class="sef-ft"><button class="sef-b g" data-x>Cancel</button><button class="sef-b" data-ok>Send</button></div></div>`;
    document.body.appendChild(w); const q=s=>w.querySelector(s), qa=s=>w.querySelectorAll(s), k=s=>q('[data-k="'+s+'"]'), close=()=>w.remove();
    const st=()=>{ const x=q('[name=sefst]:checked'); return x?x.value:'in'; };
    const sync=()=>{ qa('[data-pane]').forEach(el=>el.hidden=!el.dataset.pane.split(' ').includes(mode)); qa('[data-show]').forEach(el=>el.hidden=!el.dataset.show.split(' ').includes(st()));
      qa('[data-m]').forEach(b=>b.classList.toggle('on',b.dataset.m===mode)); q('[data-ok]').textContent=mode==='ask'?'Send question':mode==='decline'?'Decline':e.status==='answered'?'Send changed answer':'Send answer';
      q('[data-msgl]').textContent=mode==='ask'?'Your question':'Message to '+(multi?'the distributors':e.by||fromOf(e)); k('msg').placeholder=mode==='ask'?'What do you need to know?':'Anything they should know'; };
    qa('[data-m]').forEach(b=>b.onclick=()=>{ mode=b.dataset.m; sync(); }); qa('[name=sefst]').forEach(x=>x.onchange=sync);
    qa('[data-qr]').forEach(b=>b.onclick=()=>{ const t=(QR.find(x=>x.id===b.dataset.qr)||{}).text||''; const m=k('msg'); m.value=m.value?m.value.replace(/\s*$/,' ')+t:t; m.focus(); });
    q('[data-x]').onclick=close; w.addEventListener('mousedown',ev=>{ if(ev.target===w) close(); }); sync(); setTimeout(()=>(mode==='answer'&&e.type==='quote'?k('unit'):k('msg')).focus(),30);
    const fail=t=>{ q('[data-e]').textContent=t; return null; };
    const at17=d=>d?d+'T17:00':'';
    q('[data-ok]').onclick=()=>{ const msg=k('msg').value.trim(), keep=k('save').checked;
      if(mode==='ask'){ if(!msg) return fail('Write your question.'); E().ask(e.id,msg); if(k('chat').checked&&window.MSChat&&MSChat.chatWith){ const u=personOf(e); try{ MSChat.chatWith({name:e.by,email:u.email,orgName:fromOf(e)}); }catch(err){} }
        close(); toast('Question sent to '+(e.by||fromOf(e))); return redraw(); }
      if(mode==='decline'){ E().decline(e.id,k('reason').value,msg); saveQR(sup,e.type,msg,keep); close(); toast('Declined · '+fromOf(e)+' has been told'); return redraw(); }
      let rep;
      if(e.type==='stock'){ const s=st(), hold=k('hold').checked&&s!=='out', u=k('until').value;
        if(hold&&!u) return fail('Choose a reserve-until date, or untick it.');
        rep={available:s!=='out',reservedUntilISO:hold?at17(u):'',reservedUntilDisplay:hold?disp(at17(u)):''};
        if(s==='part'){ const now=+k('now').value, rest=k('rest').value; if(!(now>0)) return fail('How many are available now?'); if(!rest) return fail('When will the rest be in?'); rep.partial={now,restISO:at17(rest),restDisplay:disp(at17(rest))}; }
        if(s==='out'&&k('back').value){ rep.backISO=at17(k('back').value); rep.backDisplay=disp(rep.backISO); } }
      else if(e.type==='delivery'){ const ok=st()==='in', stk=k('stk').value, u=k('until').value;
        rep={achievable:ok,stockAvailable:stk==='y'?true:stk==='n'?false:undefined};
        if(ok){ if(!k('order').value||!k('proof').value) return fail('Add the order-by and proof-by dates.'); rep.orderRequiredISO=k('order').value+'T12:00'; rep.orderRequiredDisplay=disp(rep.orderRequiredISO); rep.proofISO=k('proof').value+'T12:00'; rep.proofDisplay=disp(rep.proofISO); }
        else if(k('alt').value){ rep.altISO=at17(k('alt').value); rep.altDisplay=disp(rep.altISO); }
        if(stk==='y'&&u){ rep.reservedUntilISO=at17(u); rep.reservedUntilDisplay=disp(rep.reservedUntilISO); } }
      else { const u=+k('unit').value; if(!(u>0)) return fail('Add a unit price.'); rep={unit:u,setup:+k('setup').value||0,leadDays:+k('lead').value||0,validDays:+k('valid').value||30,notes:msg}; }
      rep.message=msg; es.forEach(x=>E().answer(x.id,Object.assign({},rep)));
      saveQR(sup,e.type,msg,keep); close(); sel.clear(); toast((multi?'Sent to '+es.length+' distributors':'Sent to '+fromOf(e))+' · '+E().replyText(E().get(e.id))); redraw(); }; }
  function saveQR(sup,type,msg,keep){ if(!keep||!msg) return; const L=E().replies(sup); L.push({id:'r'+Date.now().toString(36),type,title:msg.split(/\s+/).slice(0,3).join(' '),text:msg}); E().setReplies(sup,L); }

  function withdrawForm(e,toast,redraw){ const w=document.createElement('div'); w.className='sef-scrim'; w.style.cssText='position:fixed;inset:0;background:rgba(16,24,40,.45);z-index:2100;display:grid;place-items:center;padding:16px';
    w.innerHTML=`<div style="background:#fff;border-radius:16px;width:min(460px,100%);padding:22px 24px;box-shadow:0 30px 80px rgba(16,24,40,.25)" role="dialog" aria-modal="true" aria-label="Withdraw answer"><h3 style="margin:0 0 4px;font-size:18px">Withdraw your ${e.status==='declined'?'decline':'answer'}?</h3>
      <p style="margin:0 0 12px;color:#667085;font-size:13px">${esc(fromOf(e))} is told straight away and the enquiry goes back to To answer.${e.type==='stock'&&e.reply&&e.reply.reservedUntilISO?' Any stock you reserved is released.':''}</p>
      <label style="display:flex;flex-direction:column;gap:4px;font-size:12.5px;font-weight:700;color:#475467">Why (they’ll see this)<textarea rows="2" data-why style="font:inherit;font-size:14px;font-weight:500;border:1.5px solid #e4e7ec;border-radius:10px;padding:9px 11px"></textarea></label>
      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:14px"><button class="se-btn g" data-x>Cancel</button><button class="se-btn" data-ok style="background:#b42318">Withdraw</button></div></div>`;
    document.body.appendChild(w); const close=()=>w.remove(); w.querySelector('[data-x]').onclick=close; w.addEventListener('mousedown',ev=>{ if(ev.target===w) close(); });
    w.querySelector('[data-ok]').onclick=()=>{ E().withdraw(e.id,w.querySelector('[data-why]').value.trim()); close(); toast('Withdrawn · '+fromOf(e)+' has been told'); redraw(); }; }

  function csv(sup,L){ const head=['Enquiry','Product','Code','Variant','Quantity','Distributor','Person','Project','Received','Answer by','Status','Answer','Message','Note'];
    const lines=[head].concat(L.map(e=>{ const p=prodOf(sup,e); return [TY[e.type][0],e.product,codeOf(p),e.variant||'',e.qty||'',fromOf(e),e.by||'',e.project||'',fDT(e.at),fDT(e.due||e.at),ST[stOf(e)][0],e.reply?E().replyText(e):'',(e.reply||{}).message||'',e.notes||'']; }));
    const blob=new Blob([lines.map(r=>r.map(c=>'"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n')],{type:'text/csv'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='enquiries.csv'; document.body.appendChild(a); a.click(); a.remove(); }

  const NEED=[['ORG_DATA','org-data.js?v=14'],['MSPEOPLE','people.js?v=22'],['MSAM','acct-manager.js?v=3'],['MSNOTES','product-notes.js?v=5'],['MSFLAG','flags.js?v=2'],['MSUSER','dist-users.js?v=18']];
  const load=src=>new Promise(res=>{ if(document.querySelector('script[src^="'+src.split('?')[0]+'"]')) return setTimeout(res,30); const s=document.createElement('script'); s.src=src; s.onload=s.onerror=res; document.body.appendChild(s); });
  async function openPerson(e){ for(const [g,src] of NEED) if(!window[g]) await load(src); const u=personOf(e); if(window.MSUSER) MSUSER.open({name:e.by,email:u.email,org:fromOf(e)});
    // the panel is written for a distributor viewer: to a supplier these people are the distributor's team, not "Your team"
    setTimeout(()=>document.querySelectorAll('.du-dh .du-type.t-team,.du-dh .du-st.s-deactivated').forEach(t=>{ if(/Your team|Not in directory/.test(t.textContent)){ t.textContent=fromOf(e); t.className='du-type t-customer'; } }),40); }

  function wireEnq(root,sup,redraw,toast){ const q=s=>root.querySelector(s), qa=s=>root.querySelectorAll(s), F=pref(), {L}=rows(sup,F);
    const go=o=>{ setPref(o); page=1; redraw(); };
    qa('[data-sefig]').forEach(b=>b.onclick=()=>{ const k=b.dataset.sefig; if(!k) return; go(k==='open'?{st:'open',due:''}:k==='answeredweek'?{st:'answered',due:'answeredweek'}:{st:'open',due:F.due===k?'':k}); });
    const qi=q('[data-seq]'); let tm; if(qi) qi.oninput=()=>{ clearTimeout(tm); tm=setTimeout(()=>{ const p=qi.selectionStart; setPref({q:qi.value}); page=1; redraw(); const n2=document.querySelector('[data-seq]'); if(n2){ n2.focus(); n2.setSelectionRange(p,p); } },180); };
    qa('[data-setype]').forEach(b=>b.onclick=()=>go({type:b.dataset.setype}));
    qa('[data-sef]').forEach(s=>s.onchange=()=>go({[s.dataset.sef]:s.value}));
    qa('[data-sest]').forEach(b=>b.onclick=()=>go({st:b.dataset.sest,due:b.dataset.sest==='answered'||b.dataset.sest==='all'?F.due:(F.due==='answeredweek'?'':F.due)}));
    const cl=q('[data-seclear]'); if(cl) cl.onclick=()=>{ if(window.MSSUPDIST) MSSUPDIST.set(''); go({q:'',type:'',person:'',project:'',due:''}); };
    qa('[data-sort]').forEach(t=>t.onclick=()=>go({sort:t.dataset.sort,dir:F.sort===t.dataset.sort?-F.dir:1}));
    qa('[data-sepop]').forEach(b=>b.onclick=ev=>{ ev.stopPropagation(); const p=q('[data-sepopbox="'+b.dataset.sepop+'"]'); p.hidden=!p.hidden; b.setAttribute('aria-expanded',!p.hidden);
      if(!p.hidden) setTimeout(()=>document.addEventListener('click',function off(e2){ if(!p.contains(e2.target)){ p.hidden=true; b.setAttribute('aria-expanded','false'); document.removeEventListener('click',off); } }),0); });
    qa('[data-secol]').forEach(c=>c.onchange=()=>{ const H=new Set(pref().hidden); c.checked?H.delete(c.dataset.secol):H.add(c.dataset.secol); setPref({hidden:[...H]}); redraw(); const b=document.querySelector('[data-sepop="cols"]'); if(b) b.click(); });
    qa('[data-seden]').forEach(c=>c.onchange=()=>{ setPref({density:c.dataset.seden}); redraw(); });
    const pp=q('[data-sepp]'); if(pp) pp.onchange=()=>go({perPage:+pp.value});
    qa('[data-sepg]').forEach(b=>b.onclick=()=>{ page+=+b.dataset.sepg; redraw(); window.scrollTo(0,0); });
    const cs=q('[data-secsv]'); if(cs) cs.onclick=()=>{ csv(sup,L); toast('Exported '+L.length+' enquir'+(L.length===1?'y':'ies')); };
    const all=q('[data-seall]'); if(all) all.onchange=()=>{ qa('[data-sesel]').forEach(c=>all.checked?sel.add(c.dataset.sesel):sel.delete(c.dataset.sesel)); redraw(); };
    qa('[data-sesel]').forEach(c=>c.onchange=()=>{ c.checked?sel.add(c.dataset.sesel):sel.delete(c.dataset.sesel); redraw(); });
    qa('[data-sebulk]').forEach(b=>b.onclick=()=>{ const S=L.filter(e=>sel.has(e.id)), k=b.dataset.sebulk;
      if(k==='none'){ sel.clear(); return redraw(); } if(k==='csv'){ csv(sup,S); return toast('Exported '+S.length+' enquir'+(S.length===1?'y':'ies')); }
      if(k==='viewed'){ S.forEach(e=>E().markViewed(e.id)); sel.clear(); toast('Marked as viewed'); return redraw(); }
      if(k==='stock') form(sup,S.map(e=>e.id),'answer',toast,redraw); });
    qa('[data-ser]').forEach(b=>b.onclick=ev=>{ ev.stopPropagation(); E().markViewed(b.dataset.ser); form(sup,[b.dataset.ser],b.dataset.semode||'answer',toast,redraw); });
    qa('[data-seresume]').forEach(b=>b.onclick=()=>{ E().resume(b.dataset.seresume); toast('Back in To answer'); redraw(); });
    qa('[data-sewd]').forEach(b=>b.onclick=()=>{ const e=E().get(b.dataset.sewd); if(e) withdrawForm(e,toast,redraw); });
    qa('[data-sex]').forEach(b=>b.onclick=()=>{ const id=b.dataset.sex; if(openRows.has(id)) openRows.delete(id); else { openRows.add(id); E().markViewed(id); } redraw(); });
    qa('[data-sechat]').forEach(b=>b.onclick=()=>{ const e=E().get(b.dataset.sechat); if(!e) return; const u=personOf(e); if(window.MSChat&&MSChat.chatWith) MSChat.chatWith({name:e.by,email:u.email,orgName:fromOf(e)}); else location.href='Merchsmith Chat.html'; });
    qa('[data-seperson]').forEach(b=>b.onclick=()=>{ const e=E().get(b.dataset.seperson); if(e) openPerson(e); });
    qa('[data-seprod]').forEach(b=>b.onclick=()=>{ const e=E().get(b.dataset.seprod), p=e&&prodOf(sup,e); if(p&&window.MSSUPPROD) MSSUPPROD.open(p,sup); else if(e) toast(e.product+' isn’t in your product feed'); });
    qa('[data-secm]').forEach(f=>f.onsubmit=ev=>{ ev.preventDefault(); const t=f.querySelector('input').value.trim(); if(!t) return; E().comment(f.dataset.secm,t); redraw(); });
    const gr=q('[data-segoreplies]'); if(gr) gr.onclick=()=>{ location.hash='tab=replies'; }; }

  /* ---------- Settings › Saved replies ---------- */
  const TL={any:'Any enquiry',stock:'Stock checks',delivery:'Delivery dates',quote:'Quotes'};
  function repliesHTML(sup){ const L=E().replies(sup);
    return CSS+`<p class="psub" style="margin:-6px 0 16px">Short messages you can drop into an answer with one click. Each one shows on the enquiry types you choose.</p>
      <table class="se-t"><thead><tr><th>Name</th><th>Shows on</th><th>Message</th><th></th></tr></thead><tbody>
      ${L.map(r=>`<tr data-srrow="${esc(r.id)}"><td><input data-srk="title" value="${esc(r.title)}" class="se-q" style="min-width:0;max-width:180px;border-radius:9px"></td>
        <td><select data-srk="type" class="se-sel">${Object.entries(TL).map(([k,l])=>`<option value="${k}"${r.type===k?' selected':''}>${l}</option>`).join('')}</select></td>
        <td><textarea data-srk="text" rows="2" style="font:inherit;font-size:13.5px;width:100%;min-width:280px;border:1.5px solid var(--line-soft,#e6e4dc);border-radius:9px;padding:7px 10px">${esc(r.text)}</textarea></td>
        <td style="text-align:right"><button class="se-link" data-srdel="${esc(r.id)}" style="color:#b42318">Delete</button></td></tr>`).join('')||'<tr><td colspan="4" class="se-sm">No saved replies yet.</td></tr>'}</tbody></table>
      <div style="display:flex;gap:8px;margin-top:12px"><button class="se-btn g" data-sradd>Add a reply</button><button class="se-btn" data-srsave>Save</button></div>`; }
  function wireReplies(root,sup,redraw,toast){ const read=()=>[...root.querySelectorAll('[data-srrow]')].map(tr=>({id:tr.dataset.srrow,title:tr.querySelector('[data-srk=title]').value.trim()||'Untitled',type:tr.querySelector('[data-srk=type]').value,text:tr.querySelector('[data-srk=text]').value.trim()})).filter(r=>r.text);
    root.querySelector('[data-sradd]').onclick=()=>{ E().setReplies(sup,read().concat([{id:'r'+Date.now().toString(36),type:'any',title:'New reply',text:'…'}])); redraw(); };
    root.querySelector('[data-srsave]').onclick=()=>{ E().setReplies(sup,read()); toast('Saved replies updated'); redraw(); };
    root.querySelectorAll('[data-srdel]').forEach(b=>b.onclick=()=>{ E().setReplies(sup,read().filter(r=>r.id!==b.dataset.srdel)); toast('Reply deleted'); redraw(); }); }

  return {TABS,
    html:(tab,sup)=>tab==='replies'?repliesHTML(sup):enquiriesHTML(sup),
    wire:(tab,root,sup,redraw,toast)=>{ toast=toast||(()=>{}); if(!E()) return; if(tab==='replies') wireReplies(root,sup,redraw,toast); else { if(window.MSSUPDIST) MSSUPDIST.wire(root,()=>{ page=1; redraw(); }); wireEnq(root,sup,redraw,toast); } }};
})();
