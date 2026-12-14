/* ============================================================
   page-blocks.js — store content pages built from blocks (Dec 2026).
   Shared by the page editor (Distributor Settings › Store › Pages) and
   Merchsmith Page.html, so the preview and the live page render the same way.

   A page's content may carry  blocks:[{id,type,c:{…content},s:{…style},a:{…animation}}]
   (editorial and custom pages). Legal, FAQ and contact pages keep their own
   structure but their text fields are "rich text" (see below).

   Rich text ("hybrid" format, so older plain-text fields keep working):
     paragraphs are separated by a blank line; a paragraph that is plain text stays plain
     text (single newlines are line breaks); a paragraph that needs formatting is stored as a
     sanitised HTML chunk on one line (<p>, <h2>–<h4>, <ul>, <ol>, <blockquote>, <hr>).
     Inline: <b> <i> <u> <s> <sup> <sub> <a> <span class="pb-c-*|pb-hl-*">, <img data-mid>,
     <span data-video>. Links may use page:<slug> and product:<id>.
   Media (images, video, files) live in IndexedDB 'ms-media' (window.MSMEDIA); blocks keep ids.

   window.MSPB: TYPES · GROUPS · ICONS · newBlock(type) · render(page,opts) · header(page,opts) · hydrate(root,opts)
                rich(str) · toHTML(str) · sanitize(html) · serialize(el) · plain(str) · href(link)
                convert(page) · TEMPLATES · checks(page) · COLOURS · BGS
   window.MSMEDIA: upload(file) · get(id) · url(id) · all() · remove(id) · seed()
   ============================================================ */
(function(){
  'use strict';
  if(window.MSPB) return;
  const esc=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  const uid=p=>(p||'b')+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
  const clone=o=>JSON.parse(JSON.stringify(o));

  /* ---------------- media library (IndexedDB) ---------------- */
  const MSMEDIA=(function(){
    const DBN='ms-media', ST='files'; let dbp=null; const urls={};
    function db(){ if(dbp) return dbp; dbp=new Promise((res,rej)=>{ if(!window.indexedDB){ rej(new Error('no idb')); return; }
      const r=indexedDB.open(DBN,1); r.onupgradeneeded=()=>{ if(!r.result.objectStoreNames.contains(ST)) r.result.createObjectStore(ST,{keyPath:'id'}); };
      r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error); }); return dbp; }
    const tx=(mode,fn)=>db().then(d=>new Promise((res,rej)=>{ const t=d.transaction(ST,mode), s=t.objectStore(ST); const out=fn(s); t.oncomplete=()=>res(out&&out.result!==undefined?out.result:out); t.onerror=()=>rej(t.error); }));
    const get=id=>tx('readonly',s=>s.get(id)).catch(()=>null);
    const all=()=>tx('readonly',s=>s.getAll()).then(l=>(l||[]).map(r=>Object.assign({},r,{blob:undefined})).sort((a,b)=>String(b.at).localeCompare(String(a.at)))).catch(()=>[]);
    const put=rec=>tx('readwrite',s=>s.put(rec));
    const remove=id=>{ if(urls[id]){ URL.revokeObjectURL(urls[id]); delete urls[id]; } return tx('readwrite',s=>s.delete(id)); };
    function url(id){ if(!id) return Promise.resolve(''); if(urls[id]) return Promise.resolve(urls[id]);
      return get(id).then(r=>{ if(!r||!r.blob) return ''; urls[id]=URL.createObjectURL(r.blob); return urls[id]; }); }
    const LIM={image:8*1024*1024,video:50*1024*1024,file:10*1024*1024};
    function kindOf(f){ const t=f.type||''; if(/^image\//.test(t)) return 'image'; if(/^video\//.test(t)) return 'video'; return 'file'; }
    function resize(file){ return new Promise((res)=>{ const im=new Image(), u=URL.createObjectURL(file);
      im.onload=()=>{ const M=2400, k=Math.min(1,M/Math.max(im.naturalWidth,im.naturalHeight)); const w=Math.round(im.naturalWidth*k), h=Math.round(im.naturalHeight*k);
        if(/svg|gif/.test(file.type)){ URL.revokeObjectURL(u); res({blob:file,w:im.naturalWidth,h:im.naturalHeight}); return; }
        const c=document.createElement('canvas'); c.width=w; c.height=h; c.getContext('2d').drawImage(im,0,0,w,h); URL.revokeObjectURL(u);
        c.toBlob(b=>{ if(b&&b.size) res({blob:b,w,h}); else c.toBlob(j=>res({blob:j||file,w,h}),'image/jpeg',.86); },'image/webp',.86); };
      im.onerror=()=>{ URL.revokeObjectURL(u); res({blob:file,w:0,h:0}); }; im.src=u; }); }
    function upload(file){ const kind=kindOf(file);
      if(file.size>LIM[kind]) return Promise.reject(new Error((kind==='image'?'Images':kind==='video'?'Videos':'Files')+' can be up to '+(LIM[kind]/1048576)+' MB'));
      const base={id:uid('m_'),name:file.name,kind,mime:file.type,at:new Date().toISOString(),orig:file.size};
      return (kind==='image'?resize(file):Promise.resolve({blob:file,w:0,h:0})).then(r=>{ const rec=Object.assign(base,{blob:r.blob,size:r.blob.size,w:r.w,h:r.h});
        return put(rec).then(()=>Object.assign({},rec,{blob:undefined})); }); }
    // a few sample images so templates and the demo pages have something to show
    const SEEDS=[['Sample · studio',['#e9d6c2','#c49a76','#8f6a52']],['Sample · products',['#d9e1f2','#9fb0d8','#5860a6']],['Sample · team',['#dcefe6','#8cc5a8','#3f7f68']],
      ['Sample · event',['#f6dccf','#e59b85','#a2503f']],['Sample · warehouse',['#e3e5ea','#a8adb9','#555b6e']],['Sample · landscape',['#d6ebf2','#8ec3d6','#2f6f86']]];
    function seed(){ if(localStorage.getItem('ms-media-seeded')==='2') return Promise.resolve();
      try{ localStorage.setItem('ms-media-seeded','2'); }catch(e){}
      return Promise.all(SEEDS.map(([name,c],i)=>new Promise(res=>{ const cv=document.createElement('canvas'); cv.width=1600; cv.height=1067; const g=cv.getContext('2d');
        const gr=g.createLinearGradient(0,0,1600,1067); gr.addColorStop(0,c[0]); gr.addColorStop(.6,c[1]); gr.addColorStop(1,c[2]); g.fillStyle=gr; g.fillRect(0,0,1600,1067);
        g.globalAlpha=.18; g.fillStyle='#fff'; for(let k=0;k<5;k++){ g.beginPath(); g.arc(200+k*330+(i*57%120),300+((k*211+i*90)%520),90+((k*37+i*23)%140),0,7); g.fill(); }
        g.globalAlpha=.12; g.fillStyle='#000'; g.fillRect(0,820,1600,247); g.globalAlpha=1;
        cv.toBlob(b=>{ put({id:'m_seed'+(i+1),name:name+'.webp',kind:'image',mime:b.type,size:b.size,w:1600,h:1067,blob:b,at:'2026-01-0'+(i+1)+'T09:00:00Z',seed:true}).then(res,res); },'image/webp',.8); }))); }
    return {upload,get,url,all,remove,seed,put,LIM};
  })();
  window.MSMEDIA=MSMEDIA;

  /* ---------------- colours (store brand only) ---------------- */
  const COLOURS=[['brand','Brand','var(--periwinkle-deep)'],['ink','Ink','var(--brand-black,#1a1a1a)'],['accent','Accent','var(--flare)'],['green','Green','var(--spearmint)'],['muted','Muted','var(--slate,#6f7390)']];
  const HIGHLIGHTS=[['brand','Brand tint','var(--tint-peri)'],['accent','Accent tint','color-mix(in srgb,var(--flare) 16%,#fff)'],['zest','Yellow','color-mix(in srgb,var(--zest) 45%,#fff)'],['green','Green tint','var(--tint-green)']];
  // block backgrounds: [key,label,css,dark?]
  const BGS=[['none','None','transparent',false],['white','White','#fff',false],['paper','Paper','var(--paper)',false],['tint','Brand tint','var(--tint-peri)',false],
    ['brand','Brand','var(--periwinkle-deep)',true],['ink','Ink','var(--brand-black,#1a1a1a)',true],['accent','Accent tint','color-mix(in srgb,var(--flare) 12%,#fff)',false]];

  /* ---------------- rich text ---------------- */
  const SENT={}; // execCommand sentinel colours (editor) → token
  COLOURS.forEach(([k],i)=>SENT['rgb(1, 2, '+(10+i)+')']='c-'+k); HIGHLIGHTS.forEach(([k],i)=>SENT['rgb(1, 3, '+(10+i)+')']='hl-'+k);
  const SENTHEX={}; COLOURS.forEach(([k],i)=>SENTHEX['c-'+k]='#0102'+(10+i).toString(16).padStart(2,'0')); HIGHLIGHTS.forEach(([k],i)=>SENTHEX['hl-'+k]='#0103'+(10+i).toString(16).padStart(2,'0'));
  const KEEP={P:1,H2:1,H3:1,H4:1,B:1,I:1,U:1,S:1,SUP:1,SUB:1,A:1,UL:1,OL:1,LI:1,BLOCKQUOTE:1,HR:1,BR:1,SPAN:1,IMG:1};
  const MAP={STRONG:'B',EM:'I',STRIKE:'S',DEL:'S',H1:'H2',H5:'H4',H6:'H4',DIV:'P',FONT:'SPAN'};
  const DROP={SCRIPT:1,STYLE:1,IFRAME:1,OBJECT:1,EMBED:1,svg:1,SVG:1,META:1,LINK:1,TITLE:1,HEAD:1,NOSCRIPT:1,TEMPLATE:1,FORM:1,INPUT:1,BUTTON:1,SELECT:1,TEXTAREA:1,VIDEO:1,AUDIO:1,CANVAS:1};
  const safeHref=h=>{ h=String(h||'').trim(); if(/^(https?:|mailto:|tel:|#|page:|product:)/i.test(h)||/^[\w .%-]+\.html([?#].*)?$/i.test(h)) return h; return ''; };
  const rgbOf=v=>{ if(!v) return ''; v=v.trim().toLowerCase(); const m=/^#([0-9a-f]{6})$/.exec(v); if(m){ const n=parseInt(m[1],16); return 'rgb('+(n>>16)+', '+((n>>8)&255)+', '+(n&255)+')'; } return v.replace(/\s+/g,' ').replace(/,(\S)/g,', $1'); };
  function sanitize(html,opt){ opt=opt||{};
    const doc=new DOMParser().parseFromString('<div id="r">'+String(html||'')+'</div>','text/html'); const root=doc.getElementById('r');
    (function walk(el){ [...el.childNodes].forEach(n=>{
      if(n.nodeType===8){ n.remove(); return; }
      if(n.nodeType!==1) return;
      let tag=n.tagName.toUpperCase();
      if(DROP[tag]||DROP[n.tagName]){ n.remove(); return; }
      const st=n.getAttribute('style')||'', cls=[];
      // Google Docs / Word: bold and italic arrive as styles
      if(tag==='B'&&/font-weight:\s*(normal|400)/i.test(st)){ walk(n); n.replaceWith(...n.childNodes); return; }
      let wrapB=/font-weight:\s*(bold|[6-9]00)/i.test(st)&&tag==='SPAN', wrapI=/font-style:\s*italic/i.test(st)&&tag==='SPAN';
      const al=/text-align:\s*(left|center|right|justify)/i.exec(st); if(al&&/^(P|H2|H3|H4|DIV|H1|LI|BLOCKQUOTE)$/.test(tag)&&al[1]!=='left'&&al[1]!=='justify') cls.push('pb-al-'+al[1][0]);
      const col=/(?:^|;)\s*color:\s*([^;]+)/i.exec(st), bg=/background(?:-color)?:\s*([^;]+)/i.exec(st);
      if(col&&SENT[rgbOf(col[1])]) cls.push('pb-'+SENT[rgbOf(col[1])]);
      if(bg&&SENT[rgbOf(bg[1])]) cls.push('pb-'+SENT[rgbOf(bg[1])]);
      if(tag==='FONT'){ const c=n.getAttribute('color'); if(c&&SENT[rgbOf(c)]) cls.push('pb-'+SENT[rgbOf(c)]); }
      (n.getAttribute('class')||'').split(/\s+/).forEach(c=>{ if(/^pb-(al-[lcr]|small|c-[a-z]+|hl-[a-z]+)$/.test(c)&&cls.indexOf(c)<0) cls.push(c); });
      walk(n);
      if(MAP[tag]) tag=MAP[tag];
      if(!KEEP[tag]){ n.replaceWith(...n.childNodes); return; }
      if(tag==='IMG'&&!(opt.media&&n.getAttribute('data-mid'))){ n.remove(); return; }
      if(tag==='SPAN'&&n.getAttribute('data-video')&&opt.media){ const v=n.getAttribute('data-video'); const sp=doc.createElement('span'); sp.setAttribute('data-video',v); sp.textContent='▶ Video'; n.replaceWith(sp); return; }
      const out=doc.createElement(tag);
      if(tag==='A'){ const h=safeHref(n.getAttribute('href')); if(!h){ n.replaceWith(...n.childNodes); return; } out.setAttribute('href',h); if(n.getAttribute('target')==='_blank') out.setAttribute('target','_blank'); }
      if(tag==='IMG'){ out.setAttribute('data-mid',n.getAttribute('data-mid')); out.setAttribute('alt',n.getAttribute('alt')||''); }
      const keepCls=cls.filter(c=>tag==='SPAN'?/^pb-(c|hl)-/.test(c):/^pb-(al-|small)/.test(c)||(/^pb-(c|hl)-/.test(c)&&!/^(UL|OL|HR|BR)$/.test(tag)));
      if(keepCls.length) out.setAttribute('class',keepCls.join(' '));
      if(tag==='SPAN'&&!keepCls.length){ if(wrapB||wrapI){ let w=doc.createElement(wrapB?'B':'I'); w.append(...n.childNodes); if(wrapB&&wrapI){ const i=doc.createElement('I'); i.append(w); w=i; } n.replaceWith(w); } else n.replaceWith(...n.childNodes); return; }
      if(tag!=='IMG'&&tag!=='HR'&&tag!=='BR') out.append(...n.childNodes);
      let rep=out; if(wrapI){ const i=doc.createElement('I'); i.append(rep); rep=i; } if(wrapB){ const b=doc.createElement('B'); b.append(rep); rep=b; }
      n.replaceWith(rep);
    }); })(root);
    return root.innerHTML;
  }
  const BLOCKRE=/^<(p|h[2-4]|ul|ol|blockquote|hr)[\s>\/]/i;
  // hybrid string → editable / renderable HTML
  function toHTML(str,opt){ const s=String(str==null?'':str).replace(/\r/g,''); if(!s.trim()) return '';
    return s.split(/\n\s*\n/).map(ch=>{ const t=ch.trim(); if(!t) return '';
      if(BLOCKRE.test(t)) return sanitize(t,opt);
      return '<p>'+esc(t).replace(/\n/g,'<br>')+'</p>'; }).join(''); }
  // editor DOM → hybrid string
  function serialize(el,opt){ const html=sanitize(el.innerHTML,opt); const d=document.createElement('div'); d.innerHTML=html;
    // loose inline content at the top level → paragraphs
    const out=[]; let loose=null;
    [...d.childNodes].forEach(n=>{ const isBlock=n.nodeType===1&&/^(P|H2|H3|H4|UL|OL|BLOCKQUOTE|HR)$/.test(n.tagName);
      if(isBlock){ loose=null; out.push(n); } else { if(n.nodeType===3&&!n.textContent.trim()&&!loose) return; if(!loose){ loose=document.createElement('p'); out.push(loose); } loose.append(n.cloneNode(true)); } });
    return out.map(n=>{ if(n.tagName==='P'&&!n.getAttribute('class')&&![...n.children].some(c=>c.tagName!=='BR')){
        const t=[...n.childNodes].map(c=>c.nodeType===1?'\n':c.textContent).join('').replace(/ /g,' ').replace(/\n+$/,''); if(!t.trim()) return '';
        return t.trim().startsWith('<')?n.outerHTML:t; }
      if(n.tagName==='P'&&!n.textContent.trim()&&!n.querySelector('img,span[data-video]')) return '';
      return n.outerHTML.replace(/\n+/g,' '); }).filter(Boolean).join('\n\n'); }
  const plain=str=>{ const d=document.createElement('div'); d.innerHTML=toHTML(str).replace(/<\/(p|h[2-4]|li|blockquote)>|<br>/g,'$& '); return d.textContent.replace(/\s+/g,' ').trim(); };

  /* ---------------- links ---------------- */
  function href(l){ l=String(l||'').trim(); if(!l) return '';
    if(/^page:/.test(l)) return window.MSSITE?MSSITE.url(l.slice(5)):'Merchsmith Page.html?p='+encodeURIComponent(l.slice(5));
    if(/^product:/.test(l)) return 'Merchsmith Store.html#product='+encodeURIComponent(l.slice(8));
    if(/^dept:/.test(l)) return 'Merchsmith Store.html#dept='+encodeURIComponent(l.slice(5));
    if(/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(l)) return 'mailto:'+l;
    if(/^www\./i.test(l)) return 'https://'+l;
    return safeHref(l)||'';
  }
  const aTag=(link,inner,cls,newTab)=>{ const h=href(link); return h?`<a class="${cls||''}" href="${esc(h)}"${newTab?` target="_blank" rel="noopener"`:''}>${inner}</a>`:`<span class="${cls||''}">${inner}</span>`; };
  function rich(str,opt){ let h=toHTML(str,{media:true});
    h=h.replace(/href="(page:|product:|dept:)([^"]*)"/g,(m,a,b)=>'href="'+esc(href(a+b))+'"');
    h=h.replace(/<a href="(https?:[^"]*)" target="_blank">/g,'<a href="$1" target="_blank" rel="noopener">');
    h=h.replace(/<img data-mid="([^"]*)" alt="([^"]*)">/g,'<img class="pb-rimg" data-mid="$1" alt="$2" loading="lazy">');
    h=h.replace(/<span data-video="([^"]*)">[^<]*<\/span>/g,(m,u)=>videoHTML({url:u.replace(/&amp;/g,'&'),ratio:'16:9'}));
    return h; }

  /* ---------------- icons ---------------- */
  const ICONS={leaf:'M5 19c8 0 14-6 14-14C11 5 5 11 5 19zM5 19l7-7',truck:'M3 6h11v10H3zM14 9h4l3 3v4h-7M7 19a2 2 0 1 0 0-.1M17 19a2 2 0 1 0 0-.1',star:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
    check:'M4 12l5 5L20 6',heart:'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z',shield:'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
    gift:'M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-2-4-6-3-5 0M12 7c2-4 6-3 5 0',globe:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',users:'M9 11a3.5 3.5 0 1 0 0-.1M2.5 20c.5-3.5 3-5.5 6.5-5.5s6 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.8M18 14.5c2 .7 3.2 2.6 3.5 5.5',
    box:'M12 3l8 4.5v9L12 21l-8-4.5v-9zM4 7.5L12 12l8-4.5M12 12v9',sparkle:'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z',pound:'M16 6.5A3.5 3.5 0 0 0 9.5 8v9M7 12h7M7 19h10',
    phone:'M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a15 15 0 0 1-15-15z',mail:'M3 6h18v12H3zM3 7l9 6 9-6',pin:'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 10a2 2 0 1 0 0-.1',
    palette:'M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8zM7.5 11a1 1 0 1 0 0-.1M10 7a1 1 0 1 0 0-.1M15 7.5a1 1 0 1 0 0-.1',recycle:'M7 19H4l3-5M17 19h3l-3-5M12 4l-1.5 2.5M8 9l-3 5M16 9l3 5M10 4h4l3 5M7 19h10'};
  const icon=(k,c)=>`<svg class="${c||'pb-ic'}" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICONS[k]||ICONS.star}"/></svg>`;

  /* ---------------- images ---------------- */
  const RATIO={'16:9':'16/9','4:3':'4/3','1:1':'1/1','3:4':'3/4','21:9':'21/9','3:2':'3/2'};
  const IMG0={mid:'',alt:'',caption:'',link:'',size:'l',pos:'c',crop:'orig',corners:'round',shadow:false,mobile:'full',focal:[.5,.5]};
  const imgObj=o=>Object.assign({},IMG0,o||{});
  function imgTag(o,opt){ o=imgObj(o); opt=opt||{}; const crop=opt.crop||o.crop, r=RATIO[crop];
    const fp=(o.focal||[.5,.5]).map(x=>Math.round(x*100)+'%').join(' ');
    const st=(r?`aspect-ratio:${r};object-fit:cover;`:'')+`object-position:${fp};`;
    if(!o.mid&&!o.url) return opt.editing||opt.always?`<span class="pb-imgph${r?'':' pb-imgph-n'}" style="${r?'aspect-ratio:'+r:''}">${icon('sparkle','pb-phic')}<em>${esc(opt.ph||'Add an image')}</em></span>`:'';
    const src=o.url?` src="${esc(o.url)}"`:'';
    return `<img${src} ${o.mid?`data-mid="${esc(o.mid)}"`:''} alt="${esc(o.alt)}" loading="lazy" decoding="async" style="${st}" class="pb-img pb-cn-${o.corners}${o.shadow?' pb-shadow':''}">`; }

  /* ---------------- video ---------------- */
  function vidId(u){ u=String(u||''); let m=/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{6,})/.exec(u); if(m) return {kind:'yt',id:m[1]};
    m=/vimeo\.com\/(?:video\/)?(\d+)/.exec(u); if(m) return {kind:'vimeo',id:m[1]}; return null; }
  function videoHTML(c,ctx){ ctx=ctx||{}; const r=RATIO[c.ratio||'16:9']||'16/9';
    if(c.source==='upload'&&c.media) return `<div class="pb-vid" style="aspect-ratio:${r}"><video data-midv="${esc(c.media)}" ${c.poster&&c.poster.mid?`data-midp="${esc(c.poster.mid)}"`:''} ${c.autoplay?'autoplay muted playsinline':''} ${c.loop?'loop':''} ${c.controls!==false?'controls':''} preload="metadata"></video></div>`;
    const v=vidId(c.url);
    if(!v) return ctx.editing?`<div class="pb-vid pb-vidph" style="aspect-ratio:${r}">${icon('sparkle','pb-phic')}<em>Paste a YouTube or Vimeo link, or upload a video</em></div>`:'';
    const emb=v.kind==='yt'?`https://www.youtube-nocookie.com/embed/${v.id}?rel=0${c.autoplay?'&autoplay=1&mute=1':''}${c.loop?'&loop=1&playlist='+v.id:''}`:`https://player.vimeo.com/video/${v.id}?dnt=1${c.autoplay?'&autoplay=1&muted=1':''}${c.loop?'&loop=1':''}`;
    const watch=v.kind==='yt'?'https://www.youtube.com/watch?v='+v.id:'https://vimeo.com/'+v.id;
    return `<div class="pb-vid pb-vidlazy" style="aspect-ratio:${r}" data-emb="${esc(emb)}">
      ${c.poster&&c.poster.mid?`<img data-mid="${esc(c.poster.mid)}" alt="" class="pb-vidposter">`:''}
      <button type="button" class="pb-play" aria-label="Play video"><svg viewBox="0 0 24 24"><path d="M8 5l11 7-11 7z"/></svg></button>
      <a class="pb-vidlink" href="${esc(watch)}" target="_blank" rel="noopener">Watch on ${v.kind==='yt'?'YouTube':'Vimeo'}</a></div>`; }

  /* ---------------- buttons ---------------- */
  const btn=(b,cls)=>b&&b.text?aTag(b.link,esc(b.text),'pb-btn '+(b.style==='secondary'?'pb-btn2':'')+' '+(cls||''),b.newTab):'';

  /* ---------------- store data (products, departments) ---------------- */
  const PIMG=new Set(['cable','pen','garden','mouse','bag','book'].concat((window.STORE&&STORE.assets)||[]));
  const PALIAS={notebook:'book',tote:'bag',pencil:'pen',pouch:'desk',tshirt:'clothing',cup:'drinkware'};
  const prods=()=>(window.STORE&&STORE.products)||[];
  function prodImg(p){ if(p.imgUrl) return p.imgUrl; const b=PALIAS[p.img]||p.img; return PIMG.has(b)?'assets/products/'+b+'.png':''; }
  function prodPrice(p){ const pb=p.priceBreaks; const u=pb&&pb.length?pb[pb.length-1].unit:p.priceGuide; return u?'From £'+Number(u).toFixed(2):''; }

  /* ---------------- block registry ---------------- */
  const GROUPS=[['text','Text'],['media','Media'],['layout','Layout'],['content','Content'],['store','Store']];
  const L=(t,l)=>({t,l});
  const T={
    heading:{label:'Heading',group:'text',icon:'M6 4v16M18 4v16M6 12h12',
      def:()=>({text:'New heading',level:'h2',kicker:''}),
      fields:[{k:'kicker',t:'text',l:'Small label above (optional)',ph:'e.g. OUR STORY'},{k:'text',t:'text',l:'Heading'},{k:'level',t:'seg',l:'Level',opts:[['h2','Heading 2'],['h3','Heading 3'],['h4','Heading 4']]}],
      render:c=>`${c.kicker?`<div class="pb-kick">${esc(c.kicker)}</div>`:''}<${c.level||'h2'} class="pb-h pb-${c.level||'h2'}">${esc(c.text)}</${c.level||'h2'}>`},
    text:{label:'Text',group:'text',icon:'M4 6h16M4 10h16M4 14h10M4 18h13',
      def:()=>({html:'Start writing here. Use the toolbar for headings, bold, lists, quotes and links.',cols:1}),
      fields:[{k:'html',t:'rich',l:'Text'},{k:'cols',t:'seg',l:'Text columns',opts:[[1,'One'],[2,'Two']]}],
      render:(c,x)=>`<div class="pb-rt${+c.cols===2?' pb-rt2':''}">${rich(c.html)||(x.editing?'<p class="pb-ph">Empty text block</p>':'')}</div>`},
    quote:{label:'Quote / testimonial',group:'text',icon:'M7 7h4v4H8c0 2 1 3 3 3v2c-3 0-5-2-5-5zM14 7h4v4h-3c0 2 1 3 3 3v2c-3 0-5-2-5-5z',
      def:()=>({text:'They turned a three-week brief round in nine days, and the hoodies are still being worn.',name:'Sarah Kemp',role:'Head of Marketing',company:'Northern Rail',photo:imgObj(),style:'line'}),
      fields:[{k:'text',t:'area',l:'Quote'},{k:'name',t:'text',l:'Name'},{k:'role',t:'text',l:'Role'},{k:'company',t:'text',l:'Company'},{k:'photo',t:'image',l:'Photo or logo (optional)',simple:true},{k:'style',t:'seg',l:'Style',opts:[['line','Line'],['card','Card'],['large','Large, centred']]}],
      render:(c,x)=>{ const who=[c.name,[c.role,c.company].filter(Boolean).join(', ')].filter(Boolean);
        return `<figure class="pb-quote pb-q-${c.style||'line'}"><blockquote>“${esc(c.text)}”</blockquote>${who.length?`<figcaption>${c.photo&&(c.photo.mid||c.photo.url)?imgTag(Object.assign({},c.photo,{corners:'circle'}),{crop:'1:1'}):''}<span><b>${esc(c.name)}</b>${who[1]?`<em>${esc(who[1])}</em>`:''}</span></figcaption>`:''}</figure>`; }},
    pullquote:{label:'Pull quote',group:'text',icon:'M4 12h16M8 7h8M8 17h8',
      def:()=>({text:'Merch should be something people keep, not something they bin.',cite:''}),
      fields:[{k:'text',t:'area',l:'Quote'},{k:'cite',t:'text',l:'Attribution (optional)'}],
      render:c=>`<figure class="pb-pull"><blockquote>${esc(c.text)}</blockquote>${c.cite?`<figcaption>${esc(c.cite)}</figcaption>`:''}</figure>`},
    iconlist:{label:'List with icons',group:'text',icon:'M4 6h2M4 12h2M4 18h2M9 6h11M9 12h11M9 18h11',
      def:()=>({cols:1,items:[{icon:'check',title:'Free visuals within 24 hours',text:''},{icon:'truck',title:'UK delivery tracked to the door',text:''},{icon:'leaf',title:'Evermerch-rated products',text:''}]}),
      fields:[{k:'cols',t:'seg',l:'Columns',opts:[[1,'One'],[2,'Two'],[3,'Three']]},{k:'items',t:'list',l:'Items',add:'Add item',title:i=>i.title,item:[{k:'icon',t:'icon',l:'Icon'},{k:'title',t:'text',l:'Text'},{k:'text',t:'text',l:'Detail (optional)'}]}],
      render:c=>`<ul class="pb-ilist pb-cols-${c.cols||1} pb-stag">${(c.items||[]).map((it,i)=>`<li style="--i:${i}">${icon(it.icon)}<span><b>${esc(it.title)}</b>${it.text?`<em>${esc(it.text)}</em>`:''}</span></li>`).join('')}</ul>`},
    table:{label:'Table',group:'text',icon:'M3 5h18v14H3zM3 10h18M3 15h18M9 5v14M15 5v14',
      def:()=>({head:true,striped:true,rows:[['Service','Turnaround','Included'],['Visuals','24 hours','Yes'],['Samples','3–5 days','On request'],['Production','10 days','Yes']]}),
      fields:[{k:'rows',t:'table',l:'Table'},{k:'head',t:'toggle',l:'First row is a header'},{k:'striped',t:'toggle',l:'Striped rows'}],
      render:c=>{ const R=c.rows||[]; const h=c.head&&R.length?R[0]:null, b=h?R.slice(1):R;
        return `<div class="pb-tblw"><table class="pb-tbl${c.striped?' pb-striped':''}">${h?`<thead><tr>${h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead>`:''}<tbody>${b.map(r=>`<tr>${r.map(x=>`<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`; }},

    image:{label:'Image',group:'media',icon:'M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6M15.5 9a1.5 1.5 0 1 0 0-.1',
      def:()=>({image:imgObj({mid:'m_seed1'}),html:''}),
      fields:[{k:'image',t:'image',l:'Image',full:true},{k:'html',t:'rich',l:'Text beside the image (optional)',hint:'With a small or medium image on the left or right, this text wraps round it.'}],
      render:(c,x)=>{ const o=imgObj(c.image); const wrap=(o.pos==='l'||o.pos==='r')&&(o.size==='s'||o.size==='m');
        const fig=`<figure class="pb-fig pb-sz-${o.size} pb-pos-${o.pos}${wrap?' pb-wrap':''}${o.mobile==='keep'?' pb-mkeep':''}">${o.link?aTag(o.link,imgTag(o,{editing:x.editing})):imgTag(o,{editing:x.editing})}${o.caption?`<figcaption>${esc(o.caption)}</figcaption>`:''}</figure>`;
        return wrap&&c.html?`<div class="pb-wrapbox">${fig}<div class="pb-rt">${rich(c.html)}</div></div>`:fig+(c.html?`<div class="pb-rt" style="margin-top:18px">${rich(c.html)}</div>`:''); }},
    imagetext:{label:'Image + text',group:'media',icon:'M3 6h8v12H3zM14 8h7M14 12h7M14 16h5',
      def:()=>({heading:'Who we are',html:'Tell your story here.',image:imgObj({mid:'m_seed1',crop:'4:3'}),side:'left',split:'1/2',valign:'c',button:{text:'',link:'',style:'primary'}}),
      fields:[{k:'heading',t:'text',l:'Heading'},{k:'html',t:'rich',l:'Text'},{k:'image',t:'image',l:'Image',crop:true},{k:'side',t:'seg',l:'Image side',opts:[['left','Left'],['right','Right']]},{k:'split',t:'seg',l:'Image width',opts:[['1/3','⅓'],['1/2','½'],['2/3','⅔']]},{k:'valign',t:'seg',l:'Line up',opts:[['t','Top'],['c','Centre']]},{k:'button',t:'button',l:'Button (optional)'}],
      render:(c,x)=>`<div class="pb-it pb-it-${c.side||'left'} pb-sp-${String(c.split||'1/2').replace('/','-')} pb-va-${c.valign||'c'}"><div class="pb-it-img">${imgTag(c.image,{editing:x.editing})}</div><div class="pb-it-txt">${c.heading?`<h2 class="pb-h pb-h2">${esc(c.heading)}</h2>`:''}<div class="pb-rt">${rich(c.html)}</div>${btn(c.button,'pb-mt')}</div></div>`},
    gallery:{label:'Gallery',group:'media',icon:'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z',
      def:()=>({cols:3,gap:'m',crop:'1:1',captions:false,lightbox:true,images:[1,2,3,4,5,6].map(i=>imgObj({mid:'m_seed'+i}))}),
      fields:[{k:'images',t:'images',l:'Images'},{k:'cols',t:'seg',l:'Columns',opts:[[2,'2'],[3,'3'],[4,'4']]},{k:'gap',t:'seg',l:'Gap',opts:[['s','Small'],['m','Medium'],['l','Large']]},{k:'crop',t:'seg',l:'Shape',opts:[['1:1','Square'],['4:3','4:3'],['3:4','Portrait'],['orig','Natural']]},{k:'captions',t:'toggle',l:'Show captions'},{k:'lightbox',t:'toggle',l:'Click to enlarge'}],
      render:(c,x)=>`<div class="pb-gal pb-cols-${c.cols||3} pb-gap-${c.gap||'m'} pb-stag${c.crop==='orig'?' pb-gal-n':''}">${(c.images||[]).map((im,i)=>`<figure style="--i:${i}" ${c.lightbox?'data-lb':''}>${imgTag(im,{crop:c.crop==='orig'?'orig':c.crop,editing:x.editing})}${c.captions&&im.caption?`<figcaption>${esc(im.caption)}</figcaption>`:''}</figure>`).join('')||(x.editing?'<p class="pb-ph">Add images to the gallery</p>':'')}</div>`},
    carousel:{label:'Carousel',group:'media',icon:'M6 6h12v12H6zM2 9v6M22 9v6',
      def:()=>({ratio:'16:9',arrows:true,dots:true,autoplay:5,slides:[1,2,3].map(i=>({image:imgObj({mid:'m_seed'+i}),caption:''}))}),
      fields:[{k:'slides',t:'list',l:'Slides',add:'Add slide',title:(s,i)=>s.caption||'Slide '+(i+1),item:[{k:'image',t:'image',l:'Image',simple:true},{k:'caption',t:'text',l:'Caption (optional)'}]},{k:'ratio',t:'seg',l:'Shape',opts:[['16:9','16:9'],['21:9','Wide'],['4:3','4:3'],['1:1','Square']]},{k:'arrows',t:'toggle',l:'Arrows'},{k:'dots',t:'toggle',l:'Dots'},{k:'autoplay',t:'seg',l:'Move on by itself',opts:[[0,'Off'],[3,'3 s'],[5,'5 s'],[8,'8 s']]}],
      render:(c,x)=>`<div class="pb-car" data-auto="${+c.autoplay||0}"><div class="pb-car-track">${(c.slides||[]).map((s,i)=>`<figure class="pb-car-s${i?'':' on'}">${imgTag(s.image,{crop:c.ratio||'16:9',editing:x.editing,always:true})}${s.caption?`<figcaption>${esc(s.caption)}</figcaption>`:''}</figure>`).join('')}</div>
        ${c.arrows&&(c.slides||[]).length>1?'<button type="button" class="pb-car-p" aria-label="Previous">‹</button><button type="button" class="pb-car-n" aria-label="Next">›</button>':''}
        ${c.dots&&(c.slides||[]).length>1?`<div class="pb-car-d">${c.slides.map((s,i)=>`<button type="button" class="${i?'':'on'}" aria-label="Slide ${i+1}"></button>`).join('')}</div>`:''}</div>`},
    video:{label:'Video',group:'media',icon:'M3 5h18v14H3zM10 9l5 3-5 3z',
      def:()=>({source:'link',url:'',media:'',poster:imgObj(),ratio:'16:9',autoplay:false,loop:false,controls:true,caption:''}),
      fields:[{k:'source',t:'seg',l:'Source',opts:[['link','YouTube or Vimeo link'],['upload','Upload']]},{k:'url',t:'text',l:'Link',ph:'https://www.youtube.com/watch?v=…',when:c=>c.source!=='upload'},{k:'media',t:'media',l:'Video file (MP4, up to 50 MB)',accept:'video/*',when:c=>c.source==='upload'},
        {k:'poster',t:'image',l:'Cover image (optional)',simple:true},{k:'ratio',t:'seg',l:'Shape',opts:[['16:9','16:9'],['4:3','4:3'],['1:1','1:1'],['9:16','9:16']]},{k:'autoplay',t:'toggle',l:'Play automatically (muted)'},{k:'loop',t:'toggle',l:'Loop'},{k:'controls',t:'toggle',l:'Show controls',when:c=>c.source==='upload'},{k:'caption',t:'text',l:'Caption (optional)'}],
      render:(c,x)=>`<figure class="pb-fig pb-sz-l">${videoHTML(Object.assign({},c,{ratio:c.ratio==='9:16'?'9:16':c.ratio}),x)}${c.caption?`<figcaption>${esc(c.caption)}</figcaption>`:''}</figure>`},
    hero:{label:'Hero banner',group:'media',icon:'M3 4h18v12H3zM7 9h7M7 12h4M3 20h18',
      def:()=>({image:imgObj({mid:'m_seed6'}),overlay:45,tone:'dark',kicker:'',heading:'Merch that people keep',html:'Branded products, sourced responsibly and delivered on time.',btn1:{text:'Browse the store',link:'Merchsmith Store.html',style:'primary'},btn2:{text:'',link:'',style:'secondary'},height:'m',place:'ml'}),
      fields:[{k:'image',t:'image',l:'Background image',simple:true},{k:'overlay',t:'range',l:'Overlay strength',min:0,max:80,step:5,unit:'%'},{k:'tone',t:'seg',l:'Overlay',opts:[['dark','Dark'],['light','Light']]},{k:'kicker',t:'text',l:'Small label (optional)'},{k:'heading',t:'text',l:'Heading'},{k:'html',t:'rich',l:'Text',mini:true},
        {k:'btn1',t:'button',l:'Button'},{k:'btn2',t:'button',l:'Second button (optional)'},{k:'height',t:'seg',l:'Height',opts:[['s','Short'],['m','Medium'],['l','Tall'],['f','Full screen']]},{k:'place',t:'place',l:'Text position'}],
      render:(c,x)=>{ const o=imgObj(c.image); const fp=(o.focal||[.5,.5]).map(v=>Math.round(v*100)+'%').join(' ');
        return `<div class="pb-hero pb-hh-${c.height||'m'} pb-pl-${c.place||'ml'} pb-tone-${c.tone||'dark'}">${o.mid?`<img data-mid="${esc(o.mid)}" alt="${esc(o.alt)}" class="pb-hero-bg" style="object-position:${fp}">`:'<span class="pb-hero-bg pb-hero-none"></span>'}
          <span class="pb-hero-ov" style="opacity:${(+c.overlay||0)/100}"></span>
          <div class="pb-hero-in">${c.kicker?`<div class="pb-kick">${esc(c.kicker)}</div>`:''}${c.heading?`<h2 class="pb-hero-h">${esc(c.heading)}</h2>`:''}${c.html?`<div class="pb-rt">${rich(c.html)}</div>`:''}${c.btn1&&c.btn1.text||c.btn2&&c.btn2.text?`<div class="pb-btns">${btn(c.btn1)}${btn(Object.assign({style:'secondary'},c.btn2))}</div>`:''}</div></div>`; }},

    columns:{label:'Columns',group:'layout',icon:'M3 4h8v16H3zM13 4h8v16h-8z',
      def:()=>({cols:2,items:[{image:imgObj(),heading:'First column',html:'Text for the first column.',button:{text:'',link:''}},{image:imgObj(),heading:'Second column',html:'Text for the second column.',button:{text:'',link:''}}]}),
      fields:[{k:'cols',t:'seg',l:'Columns',opts:[[2,'2'],[3,'3']],onSet:(c)=>{ const n=+c.cols; while(c.items.length<n) c.items.push({image:imgObj(),heading:'New column',html:'',button:{text:'',link:''}}); c.items=c.items.slice(0,n); }},
        {k:'items',t:'list',l:'Columns',fixed:true,title:(it,i)=>it.heading||'Column '+(i+1),item:[{k:'image',t:'image',l:'Image (optional)',crop:true},{k:'heading',t:'text',l:'Heading'},{k:'html',t:'rich',l:'Text'},{k:'button',t:'button',l:'Button (optional)'}]}],
      render:(c,x)=>`<div class="pb-colsb pb-cols-${c.cols||2} pb-stag">${(c.items||[]).slice(0,+c.cols||2).map((it,i)=>`<div style="--i:${i}">${it.image&&(it.image.mid||it.image.url)?`<div class="pb-colimg">${imgTag(it.image)}</div>`:''}${it.heading?`<h3 class="pb-h pb-h3">${esc(it.heading)}</h3>`:''}<div class="pb-rt">${rich(it.html)}</div>${btn(it.button,'pb-mt')}</div>`).join('')}</div>`},
    cards:{label:'Feature cards',group:'layout',icon:'M3 5h8v14H3zM13 5h8v14h-8z',
      def:()=>({cols:3,style:'card',items:[{icon:'leaf',image:imgObj(),heading:'Responsibly sourced',text:'Every product chosen for how it’s made.',link:''},{icon:'clock',image:imgObj(),heading:'On time',text:'Dates we commit to, tracked to the door.',link:''},{icon:'palette',image:imgObj(),heading:'Free visuals',text:'See your design before you decide.',link:''}]}),
      fields:[{k:'cols',t:'seg',l:'Columns',opts:[[2,'2'],[3,'3'],[4,'4']]},{k:'style',t:'seg',l:'Style',opts:[['card','Cards'],['plain','Plain'],['tint','Tinted']]},
        {k:'items',t:'list',l:'Cards',add:'Add card',title:it=>it.heading,item:[{k:'icon',t:'icon',l:'Icon'},{k:'image',t:'image',l:'Or an image',simple:true},{k:'heading',t:'text',l:'Heading'},{k:'text',t:'area',l:'Text'},{k:'link',t:'link',l:'Link (optional)'}]}],
      render:c=>`<div class="pb-cards pb-cols-${c.cols||3} pb-cs-${c.style||'card'} pb-stag">${(c.items||[]).map((it,i)=>{ const inner=`${it.image&&it.image.mid?`<div class="pb-cardimg">${imgTag(it.image,{crop:'16:9'})}</div>`:it.icon?`<span class="pb-cardic">${icon(it.icon)}</span>`:''}<h3>${esc(it.heading)}</h3>${it.text?`<p>${esc(it.text)}</p>`:''}${it.link?'<span class="pb-more">Find out more →</span>':''}`;
        return it.link?aTag(it.link,inner,'pb-card').replace('<a ','<a style="--i:'+i+'" '):`<div class="pb-card" style="--i:${i}">${inner}</div>`; }).join('')}</div>`},
    accordion:{label:'Accordion',group:'layout',icon:'M4 6h16M4 12h16M4 18h16M17 4l2 2-2 2',
      def:()=>({first:true,items:[{h:'How long does an order take?',html:'Most orders arrive within 10 working days of proof approval.'},{h:'Can I see a sample first?',html:'Yes. Order a sample from any product page.'}]}),
      fields:[{k:'items',t:'list',l:'Items',add:'Add item',title:it=>it.h,item:[{k:'h',t:'text',l:'Heading'},{k:'html',t:'rich',l:'Text',media:true}]},{k:'first',t:'toggle',l:'Start with the first item open'}],
      render:c=>`<div class="pb-acc">${(c.items||[]).map((it,i)=>`<details class="pb-acc-i"${c.first&&!i?' open':''}><summary>${esc(it.h)}</summary><div class="pb-rt">${rich(it.html)}</div></details>`).join('')}</div>`},
    tabs:{label:'Tabs',group:'layout',icon:'M3 8h18v12H3zM3 8V5h6v3M9 5h6v3',
      def:()=>({items:[{h:'Apparel',html:'Embroidery and screen print on organic cotton.'},{h:'Drinkware',html:'Engraving and full-colour print.'},{h:'Bags',html:'Recycled and natural fibres.'}]}),
      fields:[{k:'items',t:'list',l:'Tabs',add:'Add tab',title:it=>it.h,item:[{k:'h',t:'text',l:'Tab name'},{k:'html',t:'rich',l:'Text',media:true}]}],
      render:c=>`<div class="pb-tabs"><div class="pb-tabs-b" role="tablist">${(c.items||[]).map((it,i)=>`<button type="button" role="tab" class="${i?'':'on'}" aria-selected="${!i}">${esc(it.h)}</button>`).join('')}</div>${(c.items||[]).map((it,i)=>`<div class="pb-tabs-p pb-rt" role="tabpanel"${i?' hidden':''}>${rich(it.html)}</div>`).join('')}</div>`},
    spacer:{label:'Spacer',group:'layout',icon:'M12 4v16M8 8l4-4 4 4M8 16l4 4 4-4',
      def:()=>({size:'m'}),fields:[{k:'size',t:'seg',l:'Height',opts:[['xs','XS'],['s','S'],['m','M'],['l','L'],['xl','XL']]}],
      render:(c,x)=>`<div class="pb-spacer pb-spz-${c.size||'m'}">${x.editing?'<span>Spacer</span>':''}</div>`},
    divider:{label:'Divider',group:'layout',icon:'M3 12h18',
      def:()=>({style:'line'}),fields:[{k:'style',t:'seg',l:'Style',opts:[['line','Line'],['short','Short line'],['dots','Dots']]}],
      render:c=>`<hr class="pb-hr pb-hr-${c.style||'line'}">`},

    stats:{label:'Stat band',group:'content',icon:'M4 20V10M10 20V4M16 20v-7M22 20H2',
      def:()=>({count:true,items:[{v:'19',l:'Years in business'},{v:'2.4m',l:'Products delivered'},{v:'62%',l:'Evermerch-rated range'}]}),
      fields:[{k:'items',t:'list',l:'Figures',add:'Add figure',title:it=>[it.v,it.l].filter(Boolean).join(' · '),item:[{k:'v',t:'text',l:'Figure'},{k:'l',t:'text',l:'Label'}]},{k:'count',t:'toggle',l:'Count up when it scrolls into view'}],
      render:c=>`<div class="pb-stats pb-stag">${(c.items||[]).map((s,i)=>`<div class="pb-stat" style="--i:${i}"><b${c.count?` data-count="${esc(s.v)}"`:''}>${esc(s.v)}</b><span>${esc(s.l)}</span></div>`).join('')}</div>`},
    logos:{label:'Logo strip',group:'content',icon:'M3 9h4v6H3zM10 9h4v6h-4zM17 9h4v6h-4z',
      def:()=>({heading:'Trusted by',grey:true,size:'m',items:[{image:imgObj(),name:'Northern Rail',link:''},{image:imgObj(),name:'Leeds Rhinos',link:''},{image:imgObj(),name:'Citrix',link:''},{image:imgObj(),name:'Yorkshire Tea',link:''}]}),
      fields:[{k:'heading',t:'text',l:'Heading (optional)'},{k:'items',t:'list',l:'Logos',add:'Add logo',title:it=>it.name,item:[{k:'image',t:'image',l:'Logo',simple:true},{k:'name',t:'text',l:'Name'},{k:'link',t:'link',l:'Link (optional)'}]},{k:'grey',t:'toggle',l:'Show in grey (colour on hover)'},{k:'size',t:'seg',l:'Size',opts:[['s','Small'],['m','Medium'],['l','Large']]}],
      render:c=>`${c.heading?`<div class="pb-kick pb-tc">${esc(c.heading)}</div>`:''}<div class="pb-logos pb-lz-${c.size||'m'}${c.grey?' pb-grey':''} pb-stag">${(c.items||[]).map((it,i)=>{ const inner=it.image&&it.image.mid?imgTag(Object.assign({},it.image,{alt:it.image.alt||it.name}),{}):`<span class="pb-logotxt">${esc(it.name)}</span>`; return `<span class="pb-logo" style="--i:${i}">${it.link?aTag(it.link,inner):inner}</span>`; }).join('')}</div>`},
    timeline:{label:'Timeline',group:'content',icon:'M12 3v18M12 7h6M12 13h-6M12 18h5',
      def:()=>({items:[{date:'2007',h:'Mojo Promotions founded',text:'Two people and a van in Leeds.'},{date:'2016',h:'First B Corp application',text:''},{date:'2024',h:'Evermerch range launched',text:'Every product scored for sustainability.'}]}),
      fields:[{k:'items',t:'list',l:'Steps',add:'Add step',title:it=>[it.date,it.h].filter(Boolean).join(' · '),item:[{k:'date',t:'text',l:'Date or step'},{k:'h',t:'text',l:'Heading'},{k:'text',t:'area',l:'Text'}]}],
      render:c=>`<ol class="pb-tl pb-stag">${(c.items||[]).map((it,i)=>`<li style="--i:${i}"><span class="pb-tl-d">${esc(it.date)}</span><div><b>${esc(it.h)}</b>${it.text?`<p>${esc(it.text)}</p>`:''}</div></li>`).join('')}</ol>`},
    team:{label:'Team members',group:'content',icon:'M9 11a3.5 3.5 0 1 0 0-.1M2.5 20c.5-3.5 3-5.5 6.5-5.5s6 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.8M18 14.5c2 .7 3.2 2.6 3.5 5.5',
      def:()=>({cols:4,items:[{photo:imgObj(),name:'Jess Doyle',role:'Account Director',bio:'',email:'',linkedin:''},{photo:imgObj(),name:'Dan Hughes',role:'Studio Lead',bio:'',email:'',linkedin:''},{photo:imgObj(),name:'Priya Shah',role:'Production',bio:'',email:'',linkedin:''},{photo:imgObj(),name:'Tom Reed',role:'Sustainability',bio:'',email:'',linkedin:''}]}),
      fields:[{k:'cols',t:'seg',l:'Columns',opts:[[2,'2'],[3,'3'],[4,'4']]},{k:'items',t:'list',l:'People',add:'Add person',title:it=>it.name,item:[{k:'photo',t:'image',l:'Photo',simple:true},{k:'name',t:'text',l:'Name'},{k:'role',t:'text',l:'Role'},{k:'bio',t:'area',l:'Short bio (optional)'},{k:'email',t:'text',l:'Email (optional)'},{k:'linkedin',t:'text',l:'LinkedIn link (optional)'}]}],
      render:c=>`<div class="pb-team pb-cols-${c.cols||4} pb-stag">${(c.items||[]).map((p,i)=>`<div class="pb-person" style="--i:${i}">${p.photo&&p.photo.mid?imgTag(Object.assign({},p.photo,{corners:'round',alt:p.photo.alt||p.name}),{crop:'1:1'}):`<span class="pb-av">${esc(String(p.name||'?').split(/\s+/).map(w=>w[0]).slice(0,2).join(''))}</span>`}<b>${esc(p.name)}</b><em>${esc(p.role)}</em>${p.bio?`<p>${esc(p.bio)}</p>`:''}${p.email||p.linkedin?`<span class="pb-plinks">${p.email?`<a href="mailto:${esc(p.email)}">Email</a>`:''}${p.linkedin?`<a href="${esc(href(p.linkedin))}" target="_blank" rel="noopener">LinkedIn</a>`:''}</span>`:''}</div>`).join('')}</div>`},
    downloads:{label:'Downloads',group:'content',icon:'M12 4v11M7 10l5 5 5-5M5 20h14',
      def:()=>({heading:'Downloads',items:[]}),
      fields:[{k:'heading',t:'text',l:'Heading (optional)'},{k:'items',t:'list',l:'Files',add:'Add file',title:it=>it.name||'File',item:[{k:'media',t:'media',l:'File (PDF, up to 10 MB)',accept:'.pdf,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip'},{k:'name',t:'text',l:'Name shown'}]}],
      render:(c,x)=>!x.editing&&!(c.items||[]).some(it=>it.media)?'':`${c.heading?`<h3 class="pb-h pb-h3">${esc(c.heading)}</h3>`:''}<div class="pb-dl">${(c.items||[]).map(it=>`<a class="pb-dl-i" data-midf="${esc(it.media)}" data-name="${esc(it.name)}" href="#"><span class="pb-dl-ic">${icon('box')}</span><span><b>${esc(it.name||'File')}</b><em data-midinfo="${esc(it.media)}"></em></span><span class="pb-dl-go">Download</span></a>`).join('')||(x.editing?'<p class="pb-ph">Add files to download</p>':'')}</div>`},
    button:{label:'Button / call to action',group:'content',icon:'M3 8h18v8H3zM8 12h8',
      def:()=>({b1:{text:'Browse the store',link:'Merchsmith Store.html',style:'primary'},b2:{text:'',link:'',style:'secondary'},size:'m'}),
      fields:[{k:'b1',t:'button',l:'Button'},{k:'b2',t:'button',l:'Second button (optional)'},{k:'size',t:'seg',l:'Size',opts:[['s','Small'],['m','Medium'],['l','Large']]}],
      render:c=>`<div class="pb-btns pb-bz-${c.size||'m'}">${btn(c.b1)}${btn(Object.assign({style:'secondary'},c.b2))}</div>`},
    cta:{label:'Call to action band',group:'content',icon:'M3 7h18v10H3zM14 12h4',
      def:()=>({heading:'Work with us',text:'Tell us what you’re trying to achieve and we’ll tell you honestly whether we can help.',button:{text:"Let's Talk.",link:'page:contact',style:'primary'},style:'band'}),
      fields:[{k:'heading',t:'text',l:'Heading'},{k:'text',t:'area',l:'Text'},{k:'button',t:'button',l:'Button'},{k:'style',t:'seg',l:'Style',opts:[['band','Band'],['card','Card'],['centre','Centred']]}],
      render:c=>`<div class="pb-cta pb-cta-${c.style||'band'}"><div><h3>${esc(c.heading)}</h3>${c.text?`<p>${esc(c.text)}</p>`:''}</div>${btn(c.button)}</div>`},

    products:{label:'Products',group:'store',store:true,icon:'M6 7h12l1 13H5zM9 7a3 3 0 0 1 6 0',
      def:()=>({mode:'recommended',ids:[],dept:'',count:4,cols:4,price:true,heading:'From our range'}),
      fields:[{k:'heading',t:'text',l:'Heading (optional)'},{k:'mode',t:'seg',l:'Show',opts:[['recommended','Recommended'],['pick','Products I pick'],['dept','A category']]},{k:'ids',t:'products',l:'Products',when:c=>c.mode==='pick'},{k:'dept',t:'dept',l:'Category',when:c=>c.mode==='dept'},
        {k:'count',t:'seg',l:'How many',opts:[[3,'3'],[4,'4'],[6,'6'],[8,'8']],when:c=>c.mode!=='pick'},{k:'cols',t:'seg',l:'Columns',opts:[[2,'2'],[3,'3'],[4,'4']]},{k:'price',t:'toggle',l:'Show prices'}],
      render:(c,x)=>{ const P=prods(); let L=c.mode==='pick'?(c.ids||[]).map(id=>P.find(p=>p.id===id)).filter(Boolean):c.mode==='dept'?P.filter(p=>p.dept===c.dept):P.filter(p=>p.recommended).concat(P.filter(p=>!p.recommended));
        if(c.mode!=='pick') L=L.slice(0,+c.count||4);
        return `${c.heading?`<h3 class="pb-h pb-h3">${esc(c.heading)}</h3>`:''}<div class="pb-prods pb-cols-${c.cols||4} pb-stag">${L.map((p,i)=>{ const im=prodImg(p);
          return `<a class="pb-prod" style="--i:${i}" href="${esc(href('product:'+p.id))}"><span class="pb-prodimg">${im?`<img src="${esc(im)}" alt="${esc(p.name)}" loading="lazy">`:icon('box','pb-phic')}</span><b>${esc(p.name)}</b>${c.price?`<em>${esc(prodPrice(p))}</em>`:''}</a>`; }).join('')||(x.editing?'<p class="pb-ph">No products to show yet</p>':'')}</div>`; }},
    category:{label:'Product category',group:'store',store:true,icon:'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
      def:()=>({heading:'Shop by category',depts:[],cols:4}),
      fields:[{k:'heading',t:'text',l:'Heading (optional)'},{k:'depts',t:'depts',l:'Categories (none ticked = all)'},{k:'cols',t:'seg',l:'Columns',opts:[[3,'3'],[4,'4'],[5,'5']]}],
      render:c=>{ const D=((window.STORE&&STORE.departments)||[]).filter(d=>!(c.depts||[]).length||(c.depts||[]).indexOf(d.id)>=0);
        return `${c.heading?`<h3 class="pb-h pb-h3">${esc(c.heading)}</h3>`:''}<div class="pb-depts pb-cols-${c.cols||4} pb-stag">${D.map((d,i)=>`<a class="pb-dept" style="--i:${i}" href="${esc(href('dept:'+d.id))}"><span class="pb-deptimg"><img src="assets/products/${esc(d.img||d.id)}.png" alt="" loading="lazy" onerror="this.remove()"></span><b>${esc(d.name)}</b></a>`).join('')}</div>`; }},
    evermerch:{label:'Evermerch badge',group:'store',store:true,icon:'M5 19c8 0 14-6 14-14C11 5 5 11 5 19zM5 19l7-7',
      def:()=>({heading:'How we score product sustainability',text:'Every product in our store carries an independent Evermerch sustainability score out of 100, worked out the same way for every product.',style:'band'}),
      fields:[{k:'heading',t:'text',l:'Heading'},{k:'text',t:'area',l:'Text'},{k:'style',t:'seg',l:'Style',opts:[['band','Band'],['compact','Compact']]}],
      render:c=>`<div class="pb-ever pb-ever-${c.style||'band'}"><span class="pb-ever-badge">${icon('leaf')}<b>Evermerch</b></span><div><h3>${esc(c.heading)}</h3>${c.text&&c.style!=='compact'?`<p>${esc(c.text)}</p>`:''}</div><a class="pb-btn pb-btn2" href="${esc(href('page:evermerch-scoring'))}">How products are scored</a></div>`},
    form:{label:'Contact form',group:'store',store:true,icon:'M4 5h16v14H4zM7 9h10M7 13h6',
      def:()=>({heading:'Get in touch',intro:'Tell us a little about what you need and we’ll come back within one working day.',company:true,phone:true,topic:true,topics:'A new project\nAn existing order\nSomething else',button:'Send enquiry',thanks:'Thanks — message sent. We’ll come back to you within one working day.'}),
      fields:[{k:'heading',t:'text',l:'Heading'},{k:'intro',t:'area',l:'Intro'},{k:'company',t:'toggle',l:'Ask for company'},{k:'phone',t:'toggle',l:'Ask for phone'},{k:'topic',t:'toggle',l:'Ask what it’s about'},{k:'topics',t:'area',l:'Topics (one per line)',when:c=>c.topic},{k:'button',t:'text',l:'Button'},{k:'thanks',t:'area',l:'Message after sending'}],
      render:(c,x)=>`<div class="pb-form">${c.heading?`<h3 class="pb-h pb-h3">${esc(c.heading)}</h3>`:''}${c.intro?`<p class="pb-lead">${esc(c.intro)}</p>`:''}<form class="pb-fform" data-thanks="${esc(c.thanks)}" novalidate>
        <div class="pb-frow"><label>Your name<input name="name" required></label>${c.company?'<label>Company<input name="company"></label>':''}</div>
        <div class="pb-frow"><label>Email<input name="email" type="email" required></label>${c.phone?'<label>Phone<input name="phone"></label>':''}</div>
        ${c.topic?`<label>What is this about?<select name="topic">${String(c.topics||'').split('\n').map(t=>t.trim()).filter(Boolean).map(t=>`<option>${esc(t)}</option>`).join('')}</select></label>`:''}
        <label>Your message<textarea name="message" required></textarea></label><button class="pb-btn" type="submit"${x.editing?' disabled':''}>${esc(c.button||'Send')}</button></form></div>`},
    map:{label:'Map',group:'store',store:true,icon:'M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11zM12 10a2 2 0 1 0 0-.1',
      def:()=>({label:'Head office',address:'{Registered office}',height:'m',hours:''}),
      fields:[{k:'label',t:'text',l:'Label'},{k:'address',t:'area',l:'Address',hint:'Leave {Registered office} to use the address from your Organisation profile.'},{k:'hours',t:'text',l:'Opening hours (optional)'},{k:'height',t:'seg',l:'Height',opts:[['s','Short'],['m','Medium'],['l','Tall']]}],
      render:c=>{ const addr=window.MSORGD?MSORGD.fill(c.address||'',{lines:true}):c.address; const q=encodeURIComponent(String(addr||'').replace(/\n/g,', '));
        return `<div class="pb-map pb-mh-${c.height||'m'}"><div class="pb-map-art" aria-hidden="true"><span class="pb-map-pin">${icon('pin')}</span></div><div class="pb-map-card"><b>${esc(c.label)}</b><address>${esc(addr)}</address>${c.hours?`<em>${esc(c.hours)}</em>`:''}<a href="https://www.google.com/maps/search/?api=1&query=${q}" target="_blank" rel="noopener">Open in Google Maps →</a></div></div>`; }},
    reviews:{label:'Reviews',group:'store',store:true,icon:'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
      def:()=>({heading:'What our customers say',cols:3,stars:true,items:[{rating:5,text:'Brilliant service from brief to delivery. The samples arrived in two days.',name:'Hannah Cole',company:'Citrix'},{rating:5,text:'The only supplier who tells us exactly where our products come from.',name:'Mark Ellis',company:'Leeds Rhinos'},{rating:4,text:'Great quality and the visuals made sign-off easy.',name:'Ruth Adeyemi',company:'Yorkshire Tea'}]}),
      fields:[{k:'heading',t:'text',l:'Heading (optional)'},{k:'items',t:'list',l:'Reviews',add:'Add review',title:it=>it.name,item:[{k:'rating',t:'rating',l:'Rating'},{k:'text',t:'area',l:'Review'},{k:'name',t:'text',l:'Name'},{k:'company',t:'text',l:'Company'}]},{k:'cols',t:'seg',l:'Columns',opts:[[1,'1'],[2,'2'],[3,'3']]},{k:'stars',t:'toggle',l:'Show stars'}],
      hint:'Reviews you add here. The store doesn’t collect reviews yet; when it does, this block can show them automatically.',
      render:c=>`${c.heading?`<h3 class="pb-h pb-h3">${esc(c.heading)}</h3>`:''}<div class="pb-revs pb-cols-${c.cols||3} pb-stag">${(c.items||[]).map((r,i)=>`<figure class="pb-rev" style="--i:${i}">${c.stars?`<span class="pb-stars" aria-label="${+r.rating||5} out of 5">${'★'.repeat(+r.rating||5)}<i>${'★'.repeat(5-(+r.rating||5))}</i></span>`:''}<blockquote>${esc(r.text)}</blockquote><figcaption><b>${esc(r.name)}</b>${r.company?`<em>${esc(r.company)}</em>`:''}</figcaption></figure>`).join('')}</div>`},
  };

  /* ---------------- style + animation ---------------- */
  const S0={bg:'none',tx:'auto',width:'content',sa:'m',sb:'m',align:'l',show:'all',anchor:'',hidden:false};
  const A0={type:'none',speed:'normal',delay:0,stagger:true};
  const WIDE_DEF={hero:'full',stats:'content',logos:'content',cta:'content',map:'wide',carousel:'wide'};
  function newBlock(type){ const d=T[type]; if(!d) return null; return {id:uid('b'),type,c:d.def(),s:Object.assign({},S0,WIDE_DEF[type]?{width:WIDE_DEF[type]}:{},type==='hero'?{sa:'none',sb:'none'}:{},type==='spacer'||type==='divider'?{sa:'none',sb:'none'}:{}),a:Object.assign({},A0)}; }
  const dark=bg=>(BGS.find(b=>b[0]===bg)||[])[3];

  function blockHTML(b,opt){ const d=T[b.type]; if(!d) return '';
    const s=Object.assign({},S0,b.s||{}), a=Object.assign({},A0,b.a||{});
    if(s.hidden&&!opt.editing) return '';
    const txt=s.tx==='auto'?(dark(s.bg)?'light':'dark'):s.tx;
    const cls=['pb-b','pb-t-'+b.type,'pb-bg-'+s.bg,'pb-tx-'+txt,'pb-w-'+s.width,'pb-sa-'+s.sa,'pb-sb-'+s.sb,'pb-al-'+s.align[0],'pb-show-'+s.show];
    if(a.type!=='none'){ cls.push('pb-anim','pb-an-'+a.type,'pb-asp-'+a.speed); if(a.stagger) cls.push('pb-astag'); }
    if(s.hidden) cls.push('pb-hiddenb');
    if(opt.sel===b.id) cls.push('pb-sel');
    let inner=''; try{ inner=d.render(b.c||{},opt); }catch(e){ inner=opt.editing?'<p class="pb-ph">This block could not be shown</p>':''; }
    return `<section class="${cls.join(' ')}" data-bid="${esc(b.id)}"${s.anchor?` id="${esc(s.anchor)}"`:''} style="--pb-delay:${(+a.delay||0)}s">${opt.editing?`<span class="pb-tag">${esc(d.label)}${s.hidden?' · hidden':''}${s.show!=='all'?' · '+(s.show==='desktop'?'desktop only':'mobile only'):''}</span>`:''}<div class="pb-in">${inner}</div></section>`; }

  function header(p,opt){ opt=opt||{}; const mode=p.headerMode||'standard'; if(mode==='none') return '';
    return `<header class="pb-head${mode==='title'?' pb-head-t':''}"><div class="pb-in">${p.nav&&mode!=='title'?`<div class="pb-kick">${esc(p.nav)}</div>`:''}<h1>${esc(p.title)}</h1>${mode==='standard'&&p.standfirst?`<p class="pb-stand">${esc(p.standfirst)}</p>`:''}</div></header>`; }
  function render(p,opt){ opt=opt||{}; return `<div class="pb-root${opt.editing?' pb-editing':''}${opt.static?' pb-static':''}">${opt.noHeader?'':header(p,opt)}${(p.blocks||[]).map(b=>blockHTML(b,opt)).join('')}${opt.editing&&!(p.blocks||[]).length?'<div class="pb-empty">Add your first block from the left.</div>':''}</div>`; }

  /* ---------------- hydrate (media, interactions, animation) ---------------- */
  function hydrate(root,opt){ if(!root) return; opt=opt||{};
    // sample images are made on first use in each browser (templates point at them)
    if(root.querySelector('[data-mid^="m_seed"]')&&localStorage.getItem('ms-media-seeded')!=='2'){ MSMEDIA.seed().then(()=>hydrate(root,opt)); return; }
    root.querySelectorAll('img[data-mid]').forEach(im=>MSMEDIA.url(im.dataset.mid).then(u=>{ if(u) im.src=u; else if(opt.editing){ im.replaceWith(Object.assign(document.createElement('span'),{className:'pb-imgph',innerHTML:'<em>Image missing</em>'})); } else im.remove(); }));
    root.querySelectorAll('video[data-midv]').forEach(v=>{ MSMEDIA.url(v.dataset.midv).then(u=>{ if(u) v.src=u; }); if(v.dataset.midp) MSMEDIA.url(v.dataset.midp).then(u=>{ if(u) v.poster=u; }); });
    root.querySelectorAll('a[data-midf]').forEach(a=>{ const id=a.dataset.midf; if(!id){ a.removeAttribute('href'); return; }
      MSMEDIA.get(id).then(r=>{ if(!r) return; const em=a.querySelector('[data-midinfo]'); if(em) em.textContent=(r.name.split('.').pop()||'').toUpperCase()+' · '+(r.size>1048576?(r.size/1048576).toFixed(1)+' MB':Math.max(1,Math.round(r.size/1024))+' KB'); });
      MSMEDIA.url(id).then(u=>{ if(u){ a.href=u; a.download=a.dataset.name||'download'; } }); });
    if(opt.editing) return;   // the editor preview isn't interactive beyond images
    // video: load the player on click
    root.querySelectorAll('.pb-vidlazy').forEach(w=>{ const go=()=>{ if(w.querySelector('iframe')) return; const f=document.createElement('iframe'); f.src=w.dataset.emb+(w.dataset.emb.indexOf('autoplay')<0?(w.dataset.emb.indexOf('?')<0?'?':'&')+'autoplay=1':''); f.allow='autoplay; fullscreen; picture-in-picture'; f.allowFullscreen=true; f.title='Video'; w.appendChild(f); w.classList.add('pb-playing'); };
      const b=w.querySelector('.pb-play'); if(b) b.onclick=go; if(/autoplay=1/.test(w.dataset.emb)) go(); });
    // carousel
    root.querySelectorAll('.pb-car').forEach(c=>{ const S=[...c.querySelectorAll('.pb-car-s')], D=[...c.querySelectorAll('.pb-car-d button')]; let i=0, t=null;
      const show=n=>{ i=(n+S.length)%S.length; S.forEach((s,k)=>s.classList.toggle('on',k===i)); D.forEach((d,k)=>d.classList.toggle('on',k===i)); };
      const p=c.querySelector('.pb-car-p'), n=c.querySelector('.pb-car-n'); if(p) p.onclick=()=>{ show(i-1); restart(); }; if(n) n.onclick=()=>{ show(i+1); restart(); }; D.forEach((d,k)=>d.onclick=()=>{ show(k); restart(); });
      const sec=+c.dataset.auto; function restart(){ if(t) clearInterval(t); if(sec&&S.length>1&&!matchMedia('(prefers-reduced-motion: reduce)').matches) t=setInterval(()=>show(i+1),sec*1000); } restart(); });
    // tabs
    root.querySelectorAll('.pb-tabs').forEach(tb=>{ const B=[...tb.querySelectorAll('.pb-tabs-b button')], P=[...tb.querySelectorAll('.pb-tabs-p')];
      B.forEach((b,k)=>b.onclick=()=>{ B.forEach((x,j)=>{ x.classList.toggle('on',j===k); x.setAttribute('aria-selected',j===k); }); P.forEach((x,j)=>x.hidden=j!==k); }); });
    // lightbox
    root.querySelectorAll('.pb-gal figure[data-lb] img').forEach(im=>{ im.style.cursor='zoom-in'; im.onclick=()=>{ const o=document.createElement('div'); o.className='pb-lbox'; o.innerHTML=`<img src="${im.src}" alt="${esc(im.alt)}"><button type="button" aria-label="Close">×</button>`; o.onclick=()=>o.remove(); document.body.appendChild(o); }; });
    // contact form → a lead for the distributor's team (leads.js)
    root.querySelectorAll('.pb-fform').forEach(f=>f.addEventListener('submit',e=>{ e.preventDefault(); if(!f.checkValidity()){ f.reportValidity(); return; }
      const g=n=>((f.elements[n]||{}).value||'').trim(); let lead=null;
      if(window.MSLEADS&&MSLEADS.fromWeb) try{ lead=MSLEADS.fromWeb({name:g('name'),company:g('company'),email:g('email'),phone:g('phone'),topic:g('topic')||'Website enquiry',message:g('message')+(opt.slug?'\n\n(Sent from the '+opt.slug+' page)':'')}); }catch(err){}
      f.outerHTML=`<div class="pb-sent"><b>${esc(f.dataset.thanks||'Thanks — message sent.')}</b>${lead&&opt.staff?`<span>Prototype: this is now lead <a href="Merchsmith Leads.html#lead=${esc(lead.id)}">${esc(lead.id)}</a> in Leads.</span>`:''}</div>`; }));
    animate(root);
  }
  function animate(root){ const reduce=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    const A=[...root.querySelectorAll('.pb-anim')], C=[...root.querySelectorAll('[data-count]')];
    if(reduce||!('IntersectionObserver' in window)){ A.forEach(a=>a.classList.add('pb-inview')); return; }
    const io=new IntersectionObserver(es=>es.forEach(e=>{ if(!e.isIntersecting) return; io.unobserve(e.target);
      if(e.target.hasAttribute('data-count')) count(e.target); else e.target.classList.add('pb-inview'); }),{threshold:.15,rootMargin:'0px 0px -40px 0px'});
    A.forEach(a=>io.observe(a)); C.forEach(c=>io.observe(c)); }
  function count(el){ const raw=el.dataset.count, m=/^([^\d]*)([\d,.]+)(.*)$/.exec(raw); if(!m) return; const n=parseFloat(m[2].replace(/,/g,'')); if(isNaN(n)) return;
    const dec=(m[2].split('.')[1]||'').length, comma=/,/.test(m[2]), t0=performance.now(), D=1200;
    const fmt=v=>{ let s=v.toFixed(dec); if(comma) s=Number(s).toLocaleString('en-GB',{minimumFractionDigits:dec,maximumFractionDigits:dec}); return m[1]+s+m[3]; };
    (function step(t){ const k=Math.min(1,(t-t0)/D), e=1-Math.pow(1-k,3); el.textContent=fmt(n*e); if(k<1) requestAnimationFrame(step); else el.textContent=raw; })(t0); }
  function replay(root){ root.classList.remove('pb-static'); root.querySelectorAll('.pb-anim').forEach(a=>a.classList.remove('pb-inview')); void root.offsetWidth; animate(root); }

  /* ---------------- legacy editorial pages → blocks ---------------- */
  function convert(p){ const out=[]; let side='right';
    (p.sections||[]).forEach(s=>{ if(s.img){ const b=newBlock('imagetext'); b.c.heading=s.h||''; b.c.html=s.body||''; b.c.image=imgObj({crop:'4:3'}); b.c.side=side; side=side==='right'?'left':'right'; out.push(b); }
      else { const b=newBlock('text'); b.c.html=(s.h?'<h2>'+esc(s.h)+'</h2>\n\n':'')+(s.body||''); out.push(b); } });
    if((p.stats||[]).length){ const b=newBlock('stats'); b.c.items=clone(p.stats); b.c.count=false; out.push(b); }
    if(p.susLink){ out.push(newBlock('evermerch')); }
    if(p.cta&&(p.cta.h||p.cta.t)){ const b=newBlock('cta'); b.c.heading=p.cta.h||''; b.c.text=p.cta.b||''; b.c.button={text:p.cta.t||'Contact us',link:'page:contact',style:'primary'}; out.push(b); }
    return out; }

  /* ---------------- templates ---------------- */
  function mk(type,c,s,a){ const b=newBlock(type); Object.assign(b.c,c||{}); Object.assign(b.s,s||{}); Object.assign(b.a,a||{}); return b; }
  const TEMPLATES=[
    {k:'blank',l:'Blank',d:'Start with a heading and text.',header:'standard',make:()=>[mk('text',{html:'Start writing here.'})]},
    {k:'case',l:'Case study',d:'Hero, the brief, gallery, quote, results.',header:'none',make:()=>[mk('hero',{heading:'Case study: client name',html:'One line on what you made and why it worked.',btn1:{text:'',link:''},height:'m'}),
      mk('imagetext',{heading:'The brief',html:'What the client needed, by when, and what mattered most to them.',image:imgObj({mid:'m_seed1',crop:'4:3'})}),mk('gallery',{cols:3}),mk('quote',{style:'large'},{bg:'paper'}),
      mk('stats',{items:[{v:'9',l:'Days from brief to delivery'},{v:'1,200',l:'Units'},{v:'0',l:'Plastic packaging'}],count:true},{},{type:'up'}),mk('cta',{heading:'Want results like this?'})]},
    {k:'landing',l:'Landing page',d:'Hero, features, products, call to action.',header:'none',make:()=>[mk('hero',{height:'l',place:'mc'}),mk('cards',{},{},{type:'up'}),mk('products',{}),mk('logos',{}),mk('cta',{style:'centre'},{bg:'tint'})]},
    {k:'services',l:'Services',d:'Intro, feature cards, process timeline.',header:'standard',make:()=>[mk('text',{html:'What you do, who it’s for and how you work.'}),mk('cards',{cols:3}),mk('heading',{text:'How it works'}),mk('timeline',{items:[{date:'1',h:'Tell us the brief',text:''},{date:'2',h:'Free visuals within 24 hours',text:''},{date:'3',h:'Sample and approve',text:''},{date:'4',h:'Delivered on time',text:''}]}),mk('cta',{})]},
    {k:'team',l:'Team',d:'Intro and team members.',header:'standard',make:()=>[mk('text',{html:'A line or two about the team.'}),mk('team',{},{},{type:'up'}),mk('cta',{heading:'Come and work with us',button:{text:'Get in touch',link:'page:contact'}})]},
    {k:'event',l:'Event or campaign',d:'Hero, dates, products, form.',header:'none',make:()=>[mk('hero',{heading:'Christmas gifting 2026',html:'Order by 1 December for delivery before the break.',kicker:'LIMITED TIME'}),mk('iconlist',{cols:3,items:[{icon:'clock',title:'Order by 1 December',text:''},{icon:'gift',title:'Gift wrapping included',text:''},{icon:'truck',title:'Free UK delivery over £250',text:''}]}),mk('products',{heading:'Gift ideas'}),mk('form',{heading:'Ask us about gifting'})]},
    {k:'copy',l:'Copy an existing page',d:'Duplicate one of yours.',copy:true},
    {k:'simple',l:'Simple text',d:'For policies or notices.',header:'title',make:()=>[mk('text',{html:'Your text here.'},{width:'narrow'})]},
  ];

  /* ---------------- checks before publishing ---------------- */
  function checks(p){ const out=[], B=p.blocks||[];
    const label=b=>(T[b.type]||{}).label||b.type;
    // alt text
    const noAlt=[]; const imgs=(o,b)=>{ if(o&&o.mid&&!String(o.alt||'').trim()) noAlt.push(b); };
    B.forEach(b=>{ const c=b.c||{}; ['image','photo','poster'].forEach(k=>imgs(c[k],b)); (c.images||[]).forEach(o=>imgs(o,b)); (c.slides||[]).forEach(s=>imgs(s.image,b)); (c.items||[]).forEach(it=>{ imgs(it.image,b); imgs(it.photo,b); }); });
    out.push(noAlt.length?{lvl:'w',k:'alt',t:'Images without alt text',d:noAlt.length+' image'+(noAlt.length>1?'s':'')+' in '+[...new Set(noAlt.map(label))].join(', ')+'. Describe each image for people using screen readers.',bid:noAlt[0].id}:{lvl:'ok',t:'Every image has alt text'});
    // heading levels
    const H=[]; B.forEach(b=>{ const c=b.c||{}; if(b.s&&b.s.hidden) return;
      if(b.type==='heading') H.push([+String(c.level||'h2').slice(1),c.text,b]); if(b.type==='imagetext'&&c.heading) H.push([2,c.heading,b]); if(b.type==='hero'&&c.heading) H.push([2,c.heading,b]);
      ['html'].forEach(k=>{ if(c[k]){ const d=document.createElement('div'); d.innerHTML=toHTML(c[k]); d.querySelectorAll('h2,h3,h4').forEach(h=>H.push([+h.tagName[1],h.textContent,b])); } });
      if(/^(columns|cards|team|products|category|downloads|form|reviews)$/.test(b.type)) H.push([3,'',b]); });
    let prev=(p.headerMode||'standard')==='none'?1:1, skip=null; H.forEach(([lv,t,b])=>{ if(!skip&&lv>prev+1) skip={t,lv,prev,b}; prev=lv; });
    out.push(skip?{lvl:'w',k:'head',t:'Heading levels skip',d:(skip.t?'“'+skip.t+'” is':'A heading is')+' a Heading '+skip.lv+' after a Heading '+skip.prev+'. Screen readers use headings to navigate.',bid:skip.b.id}:{lvl:'ok',t:'Heading levels are in order'});
    // contrast
    const bad=B.find(b=>{ const s=Object.assign({},S0,b.s||{}); if(s.tx==='auto') return false; return (s.tx==='light'&&!dark(s.bg)&&s.bg!=='none')||(s.tx==='light'&&s.bg==='none')||(s.tx==='dark'&&dark(s.bg)); });
    out.push(bad?{lvl:'w',k:'contrast',t:'Low contrast',d:'The '+label(bad)+' block has '+(bad.s.tx==='light'?'light text on a light':'dark text on a dark')+' background, which is hard to read.',bid:bad.id}:{lvl:'ok',t:'Text contrast looks fine'});
    // links
    const links=[]; const addL=(l,b)=>{ if(l) links.push([l,b]); };
    B.forEach(b=>{ const c=b.c||{}; ['link'].forEach(k=>addL(c[k],b)); ['button','btn1','btn2','b1','b2'].forEach(k=>c[k]&&c[k].text&&addL(c[k].link,b)); if(c.image) addL(c.image.link,b);
      (c.items||[]).forEach(it=>{ addL(it.link,b); if(it.button&&it.button.text) addL(it.button.link,b); });
      if(c.html){ (String(c.html).match(/href="([^"]+)"/g)||[]).forEach(m=>addL(m.slice(6,-1),b)); } (c.items||[]).forEach(it=>{ if(it.html) (String(it.html).match(/href="([^"]+)"/g)||[]).forEach(m=>addL(m.slice(6,-1),b)); }); });
    const P=prods(), pages=window.MSSITE?(MSSITE.all?MSSITE.all():MSSITE.PAGES):[];
    const broken=links.find(([l])=>{ if(/^page:/.test(l)) return !pages.some(x=>x.slug===l.slice(5)); if(/^product:/.test(l)) return P.length&&!P.some(x=>x.id===l.slice(8)); if(/^#/.test(l)) return l.length>1&&!B.some(b=>b.s&&b.s.anchor===l.slice(1)); return !href(l); });
    out.push(broken?{lvl:'x',k:'link',t:'Broken link',d:'A link in the '+label(broken[1])+' block points to “'+broken[0].replace(/^(page|product):/,'')+'”, which doesn’t exist any more.',bid:broken[1].id}:{lvl:'ok',t:'Links point to pages and products that exist'});
    // empty blocks
    const empty=B.find(b=>{ const c=b.c||{}; return (b.type==='text'&&!plain(c.html))||(b.type==='image'&&!(c.image&&c.image.mid))||(b.type==='video'&&!(c.url||c.media))||(/^(gallery)$/.test(b.type)&&!(c.images||[]).length)||(b.type==='downloads'&&!(c.items||[]).some(i=>i.media)); });
    if(empty) out.push({lvl:'w',k:'empty',t:'Empty block',d:'The '+label(empty)+' block has nothing in it yet, so visitors won’t see it.',bid:empty.id});
    if(!(p.seo&&String(p.seo.desc||'').trim())) out.push({lvl:'w',k:'seo',t:'No search description',d:'Add one in Page settings so search results and shared links show a summary.'});
    return out; }

  window.MSPB={TYPES:T,GROUPS,ICONS,icon,COLOURS,HIGHLIGHTS,BGS,SENTHEX,S0,A0,newBlock,render,header,blockHTML,hydrate,replay,rich,toHTML,sanitize,serialize,plain,href,convert,TEMPLATES,checks,imgObj,imgTag,vidId,esc,uid,clone,prods,prodImg,prodPrice};
})();
