/* ============================================================
   page-editor.js — Distributor Settings › Store › Pages (Dec 2026).
   The pages list, New page (templates), the full-width block editor with live
   preview (desktop / tablet / mobile), the rich text toolbar used by every page
   type, the media library, page settings, version history, preview links,
   checks before publishing, scheduling and admin-only publishing.
   Rendering is page-blocks.js (MSPB); data is site-content.js (MSSITE).

   window.MSRTE:  mount(host,value,{media,tokens,mini,onChange,placeholder}) → {get,set,el,focus}
   window.MSPGED: list(host,{openStructured}) · open(slug) · newPage() · media(opts,cb) · sortable(list,sel,onMove)
                  canPublish() · who() · miniBlocks(host,arr,{types,onChange}) · history(slug,onRestore) · previewLink(slug) · settings(slug,P,onDone)
   ============================================================ */
(function(){
  'use strict';
  if(window.MSPGED||!window.MSPB||!window.MSSITE) return;
  const B=MSPB, T=B.TYPES, esc=B.esc, clone=B.clone;
  const $=(s,r)=>(r||document).querySelector(s), $$=(s,r)=>[...(r||document).querySelectorAll(s)];
  function h(tag,attrs,...kids){ const el=document.createElement(tag); if(attrs) Object.keys(attrs).forEach(k=>{ const v=attrs[k]; if(v==null||v===false) return;
      if(k==='class') el.className=v; else if(k==='html') el.innerHTML=v; else if(k==='text') el.textContent=v; else if(k.slice(0,2)==='on') el.addEventListener(k.slice(2),v); else if(k==='style') el.setAttribute('style',v); else el.setAttribute(k,v===true?'':v); });
    kids.flat().forEach(k=>{ if(k==null||k===false) return; el.append(k.nodeType?k:document.createTextNode(String(k))); }); return el; }
  const toast=m=>{ if(window.toast&&typeof window.toast==='function'){ try{ window.toast(m); return; }catch(e){} } const t=$('#toast'); if(t){ t.textContent=m; t.classList.add('on'); clearTimeout(toast._t); toast._t=setTimeout(()=>t.classList.remove('on'),2600); } };
  const deb=(fn,ms)=>{ let t; const f=(...a)=>{ clearTimeout(t); t=setTimeout(()=>fn(...a),ms); }; f.now=(...a)=>{ clearTimeout(t); fn(...a); }; f.cancel=()=>clearTimeout(t); return f; };
  const fmtD=s=>{ const d=new Date(s); return isNaN(d)?'':d.toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); };
  const fmtDT=s=>{ const d=new Date(s); return isNaN(d)?'':d.toLocaleDateString('en-GB',{day:'numeric',month:'short'})+' '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}); };
  const ago=s=>{ const m=Math.round((Date.now()-Date.parse(s))/60000); if(isNaN(m)) return ''; if(m<1) return 'just now'; if(m<60) return m+' min ago'; if(m<1440) return Math.round(m/60)+' h ago'; return fmtD(s); };
  const slugify=s=>String(s||'').toLowerCase().replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,60);
  const IC=k=>B.icon(k,'pe-i');
  const SVG=d=>`<svg class="pe-i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
  const I={drag:'M9 5h.01M15 5h.01M9 12h.01M15 12h.01M9 19h.01M15 19h.01',dup:'M8 8h11v11H8zM5 16V5h11',del:'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',eyeoff:'M3 3l18 18M10.6 6.1A10 10 0 0 1 12 6c6 0 10 6 10 6a17 17 0 0 1-3.2 3.7M6.3 7.4C3.7 9.2 2 12 2 12s4 7 10 7a9.6 9.6 0 0 0 4.3-1',
    plus:'M12 5v14M5 12h14',undo:'M9 14L4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3',redo:'M15 14l5-5-5-5M20 9H9a5 5 0 0 0 0 10h3',chev:'M9 6l6 6-6 6',up:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6',x:'M6 6l12 12M18 6L6 18',
    desk:'M3 5h18v11H3zM8 20h8M12 16v4',tab:'M6 3h12v18H6zM11 18h2',mob:'M8 3h8v18H8zM11 18h2',gear:'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1A1.7 1.7 0 0 0 4.6 9a1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
    hist:'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 7v5l3 2',link:'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',play:'M8 5l11 7-11 7z',more:'M5 12h.01M12 12h.01M19 12h.01',search:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4',upload:'M12 16V4M7 9l5-5 5 5M5 20h14',check:'M4 12l5 5L20 6'};

  /* ---------------- who am I, may I publish ---------------- */
  function who(){ try{ const as=MSID.signedInAs&&MSID.signedInAs(); if(as&&as.n) return as.n; return (MSID.get()||{}).who||'Your team'; }catch(e){ return 'Your team'; } }
  function canPublish(){ try{ if(MSID.current()==='admin') return true; const as=MSID.signedInAs&&MSID.signedInAs(); if(!as) return /admin/i.test((MSID.get()||{}).role||'Account Admin');
      return !!as.owner||(as.roles||[as.role]).some(r=>/admin/i.test(r||'')); }catch(e){ return true; } }

  /* ---------------- modal helper ---------------- */
  function modal(title,body,opts){ opts=opts||{}; const scrim=h('div',{class:'pe-scrim'+(opts.wide?' wide':'')});
    const box=h('div',{class:'pe-modal',role:'dialog','aria-modal':'true'},h('div',{class:'pe-mh'},h('h3',{text:title}),h('button',{class:'pe-x',type:'button','aria-label':'Close',html:SVG(I.x),onclick:()=>close()})),h('div',{class:'pe-mb'},body));
    if(opts.foot) box.append(h('div',{class:'pe-mf'},opts.foot));
    scrim.append(box); document.body.append(scrim); scrim.addEventListener('mousedown',e=>{ if(e.target===scrim) close(); });
    const key=e=>{ if(e.key==='Escape'&&document.body.lastElementChild===scrim) close(); }; document.addEventListener('keydown',key);
    function close(){ scrim.remove(); document.removeEventListener('keydown',key); if(opts.onClose) opts.onClose(); }
    return {close,box,scrim}; }

  /* ---------------- sortable (drag handle [data-drag]) ---------------- */
  function sortable(list,itemSel,onMove){ let drag=null;
    list.addEventListener('pointerdown',e=>{ const hd=e.target.closest('[data-drag]'); if(!hd) return; const it=hd.closest(itemSel); if(!it||it.parentNode!==list) return; e.stopPropagation(); it.draggable=true;
      const up=()=>{ if(!drag) it.draggable=false; document.removeEventListener('pointerup',up); }; document.addEventListener('pointerup',up); });
    list.addEventListener('dragstart',e=>{ const it=e.target.closest&&e.target.closest(itemSel); if(!it||it.parentNode!==list||!it.draggable) return; e.stopPropagation(); drag=it; it.classList.add('pe-dragging'); e.dataTransfer.effectAllowed='move'; try{ e.dataTransfer.setData('text/plain',''); }catch(_){} });
    list.addEventListener('dragover',e=>{ if(!drag) return; e.preventDefault(); e.stopPropagation(); const items=[...list.children].filter(c=>c.matches(itemSel));
      const over=items.filter(c=>c!==drag).find(c=>{ const r=c.getBoundingClientRect(); return e.clientY<r.top+r.height/2; });
      const last=items[items.length-1]; const anchor=over||(last?last.nextSibling:null); if(anchor!==drag&&drag.nextSibling!==anchor) list.insertBefore(drag,anchor); });
    list.addEventListener('drop',e=>{ if(drag){ e.preventDefault(); e.stopPropagation(); } });
    list.addEventListener('dragend',e=>{ if(!drag) return; e.stopPropagation(); drag.draggable=false; drag.classList.remove('pe-dragging'); const keys=[...list.children].filter(c=>c.matches(itemSel)).map(c=>c.dataset.key); drag=null; onMove(keys); }); }

  /* ================= media library ================= */
  function media(opts,cb){ opts=opts||{}; const kind=opts.kind||'image', multi=!!opts.multi; let sel=[];
    const grid=h('div',{class:'pe-mgrid'}), info=h('div',{class:'pe-minfo'});
    const file=h('input',{type:'file',accept:kind==='image'?'image/*':kind==='video'?'video/*':opts.accept||'*/*',multiple:multi,hidden:true});
    const up=h('button',{class:'pe-btn',type:'button',html:SVG(I.upload)+'Upload '+(kind==='image'?'images':kind==='video'?'a video':'a file'),onclick:()=>file.click()});
    const lim=h('span',{class:'pe-mute',text:kind==='image'?'JPG, PNG, WebP, SVG or GIF, up to 8 MB. Resized automatically.':kind==='video'?'MP4 or WebM, up to 50 MB.':'PDF or Office files, up to 10 MB.'});
    const use=h('button',{class:'pe-btn pri',type:'button',disabled:true,text:multi?'Add selected':'Use this '+(kind==='image'?'image':kind==='video'?'video':'file'),onclick:()=>{ m.close(); cb(multi?sel:sel[0]); }});
    const m=modal(kind==='image'?'Images':kind==='video'?'Videos':'Files',h('div',{},h('div',{class:'pe-mtop'},up,lim,file),grid,info),{wide:true,foot:[h('button',{class:'pe-btn',type:'button',text:'Cancel',onclick:()=>m.close()}),use]});
    file.onchange=()=>{ const fs=[...file.files]; if(!fs.length) return; grid.classList.add('busy');
      Promise.all(fs.map(f=>MSMEDIA.upload(f).catch(err=>{ toast(f.name+': '+err.message); return null; }))).then(r=>{ grid.classList.remove('busy'); r=r.filter(Boolean); if(r.length){ sel=multi?sel.concat(r):[r[0]]; draw(); toast(r.length+' uploaded'); } }); file.value=''; };
    function draw(){ MSMEDIA.all().then(L=>{ L=L.filter(x=>x.kind===kind); grid.innerHTML='';
      if(!L.length){ grid.append(h('p',{class:'pe-mute',text:'Nothing here yet. Upload one to get started.'})); }
      L.forEach(r=>{ const on=sel.some(s=>s.id===r.id); const t=h('button',{type:'button',class:'pe-mi'+(on?' on':''),title:r.name},
          kind==='image'?h('img',{alt:''}):h('span',{class:'pe-mico',html:kind==='video'?SVG(I.play):IC('box')}),h('span',{class:'pe-mn',text:r.name}),h('span',{class:'pe-ms',text:(r.w?r.w+' × '+r.h+' · ':'')+(r.size>1048576?(r.size/1048576).toFixed(1)+' MB':Math.max(1,Math.round(r.size/1024))+' KB')}),
          r.seed?null:h('span',{class:'pe-mdel',title:'Delete from the library',html:SVG(I.del),onclick:e=>{ e.stopPropagation(); if(!confirm('Delete '+r.name+' from the library? Pages using it will show a gap.')) return; MSMEDIA.remove(r.id).then(draw); }}));
        if(kind==='image') MSMEDIA.url(r.id).then(u=>{ const im=t.querySelector('img'); if(im) im.src=u; });
        t.onclick=()=>{ if(multi){ sel=on?sel.filter(s=>s.id!==r.id):sel.concat(r); } else sel=[r]; draw(); };
        t.ondblclick=()=>{ if(!multi){ sel=[r]; m.close(); cb(r); } };
        grid.append(t); });
      use.disabled=!sel.length; info.textContent=sel.length?(multi?sel.length+' selected':sel[0].name):''; }); }
    MSMEDIA.seed().then(draw); }

  /* ================= link chooser ================= */
  const pagesForLinks=()=>MSSITE.all().filter(p=>p.group!=='merchsmith').map(p=>[p.slug,p.title]);
  function parseLink(v){ v=String(v||''); if(/^page:/.test(v)) return ['page',v.slice(5)]; if(/^product:/.test(v)) return ['product',v.slice(8)]; if(/^dept:/.test(v)) return ['dept',v.slice(5)];
    if(/^mailto:/.test(v)) return ['email',v.slice(7)]; if(/^tel:/.test(v)) return ['phone',v.slice(4)]; if(/^#/.test(v)) return ['anchor',v.slice(1)]; return ['web',v]; }
  function linkField(val,onSet,ctx){ let [k,v]=parseLink(val); const wrap=h('div',{class:'pe-link'});
    const kinds=[['web','Web address'],['page','A page'],['product','A product'],['dept','A category'],['email','Email'],['phone','Phone'],['anchor','A block on this page']];
    const sel=h('select',{class:'pe-in sm'},kinds.map(([a,b])=>h('option',{value:a,selected:a===k},b)));
    const box=h('span',{class:'pe-linkv'}); wrap.append(sel,box);
    function out(){ const s=k==='page'?'page:'+v:k==='product'?'product:'+v:k==='dept'?'dept:'+v:k==='email'?(v?'mailto:'+v:''):k==='phone'?(v?'tel:'+v.replace(/\s/g,''):''):k==='anchor'?(v?'#'+v:''):v; onSet(v?s:''); }
    function draw(){ box.innerHTML=''; let el;
      if(k==='page'){ el=h('select',{class:'pe-in sm'},h('option',{value:'',text:'Choose a page…'}),pagesForLinks().map(([s,t])=>h('option',{value:s,selected:s===v},t))); }
      else if(k==='product'){ el=h('select',{class:'pe-in sm'},h('option',{value:'',text:'Choose a product…'}),B.prods().map(p=>h('option',{value:p.id,selected:p.id===v},p.name))); }
      else if(k==='dept'){ el=h('select',{class:'pe-in sm'},h('option',{value:'',text:'Choose a category…'}),((window.STORE&&STORE.departments)||[]).map(d=>h('option',{value:d.id,selected:d.id===v},d.name))); }
      else if(k==='anchor'){ const A=(ctx&&ctx.anchors?ctx.anchors():[]); el=h('select',{class:'pe-in sm'},h('option',{value:'',text:A.length?'Choose a block…':'Give a block a link name in its Style tab first'}),A.map(a=>h('option',{value:a,selected:a===v},a))); }
      else el=h('input',{class:'pe-in sm',value:v,placeholder:k==='web'?'https://… or Merchsmith Store.html':k==='email'?'name@company.com':'+44 …'});
      el.addEventListener(el.tagName==='SELECT'?'change':'input',()=>{ v=el.value.trim(); out(); }); box.append(el); }
    sel.onchange=()=>{ k=sel.value; v=''; draw(); out(); }; draw(); return wrap; }

  /* ================= rich text editor ================= */
  const MSRTE=(function(){
    const STY=[['p','Paragraph'],['h2','Heading 2'],['h3','Heading 3'],['h4','Heading 4'],['small','Small print']];
    function mount(host,value,opt){ opt=opt||{};
      const ed=h('div',{class:'pe-rte-ed pb-rt',contenteditable:'true',role:'textbox','aria-multiline':'true','data-ph':opt.placeholder||'Start typing…'});
      ed.innerHTML=B.toHTML(value,{media:!!opt.media})||'<p><br></p>';
      if(opt.media) hydrateMedia(ed);
      const tb=h('div',{class:'pe-rte-tb'}), wrap=h('div',{class:'pe-rte'+(opt.mini?' mini':'')},tb,ed);
      const style=h('select',{class:'pe-rte-sty',title:'Text style'},STY.map(([v,l])=>h('option',{value:v},l)));
      const b=(cmd,label,title,fn)=>h('button',{type:'button',class:'pe-tbb','data-cmd':cmd,title,html:label,onmousedown:e=>e.preventDefault(),onclick:()=>{ ed.focus(); restore(); (fn||(()=>document.execCommand(cmd,false,null)))(); after(); }});
      const sep=()=>h('span',{class:'pe-tbsep'});
      tb.append(style,sep(),b('bold','<b>B</b>','Bold (Ctrl+B)'),b('italic','<i>I</i>','Italic (Ctrl+I)'),b('underline','<u>U</u>','Underline (Ctrl+U)'));
      if(!opt.mini) tb.append(b('strikeThrough','<s>S</s>','Strikethrough'),b('superscript','x<sup>2</sup>','Superscript'));
      tb.append(sep(),b('link',SVG(I.link),'Link (Ctrl+K)',()=>linkPop()));
      if(!opt.mini) tb.append(sep(),b('insertUnorderedList','<span class="pe-li">•≡</span>','Bulleted list'),b('insertOrderedList','<span class="pe-li">1.≡</span>','Numbered list'),
        b('quote','<span style="font:700 17px Georgia">“</span>','Quote',()=>document.execCommand('formatBlock',false,isIn('BLOCKQUOTE')?'p':'blockquote')),b('insertHorizontalRule','―','Horizontal line'));
      tb.append(sep(),b('justifyLeft',SVG('M4 6h16M4 10h10M4 14h16M4 18h10'),'Align left'),b('justifyCenter',SVG('M4 6h16M7 10h10M4 14h16M7 18h10'),'Centre'),b('justifyRight',SVG('M4 6h16M10 10h10M4 14h16M10 18h10'),'Align right'));
      const colBtn=h('button',{type:'button',class:'pe-tbb pe-colb',title:'Text colour and highlight',html:'<span class="pe-cola">A</span>',onmousedown:e=>e.preventDefault(),onclick:()=>colourPop(colBtn)});
      tb.append(colBtn,b('removeFormat','<span style="font-size:12px;font-weight:800">T<sub>x</sub></span>','Clear formatting',()=>{ document.execCommand('removeFormat'); document.execCommand('formatBlock',false,'p'); unwrapClasses(); }));
      if(opt.media) tb.append(sep(),b('img',SVG('M3 5h18v14H3zM3 16l5-5 4 4 3-3 6 6'),'Insert image',()=>media({kind:'image'},r=>{ if(!r) return; ed.focus(); restore(); document.execCommand('insertHTML',false,`<img data-mid="${r.id}" alt="">`); hydrateMedia(ed); after(); })),
        b('vid',SVG(I.play),'Insert a YouTube or Vimeo video',()=>{ const u=prompt('Paste a YouTube or Vimeo link'); if(!u||!B.vidId(u)){ if(u) toast('That isn’t a YouTube or Vimeo link'); return; } ed.focus(); restore(); document.execCommand('insertHTML',false,`<p><span data-video="${esc(u)}" contenteditable="false">▶ Video: ${esc(u)}</span></p>`); after(); }));
      if(opt.tokens&&window.MSORGD){ const tk=h('select',{class:'pe-rte-sty pe-tok',title:'Insert a detail from your Organisation profile'},h('option',{value:'',text:'{ } Insert detail'}),MSORGD.TOKENS.map(t=>h('option',{value:t,text:t})));
        tk.onchange=()=>{ if(!tk.value) return; ed.focus(); restore(); document.execCommand('insertText',false,tk.value); tk.value=''; after(); }; tb.append(sep(),tk); }
      tb.append(h('span',{class:'pe-tbsp'}),b('undo',SVG(I.undo),'Undo (Ctrl+Z)'),b('redo',SVG(I.redo),'Redo'));
      style.onmousedown=()=>save(); style.onchange=()=>{ ed.focus(); restore(); const v=style.value; document.execCommand('formatBlock',false,v==='small'?'p':v); const bl=curBlock(); if(bl){ bl.classList.toggle('pb-small',v==='small'); } after(); };
      let range=null; const save=()=>{ const s=getSelection(); if(s.rangeCount&&ed.contains(s.anchorNode)) range=s.getRangeAt(0).cloneRange(); };
      const restore=()=>{ if(range){ const s=getSelection(); s.removeAllRanges(); s.addRange(range); } };
      const curBlock=()=>{ const s=getSelection(); let n=s.anchorNode; while(n&&n!==ed){ if(n.nodeType===1&&/^(P|H2|H3|H4|LI|BLOCKQUOTE)$/.test(n.tagName)) return n; n=n.parentNode; } return null; };
      const isIn=tag=>{ const s=getSelection(); let n=s.anchorNode; while(n&&n!==ed){ if(n.nodeType===1&&n.tagName===tag) return true; n=n.parentNode; } return false; };
      function state(){ if(!ed.contains(getSelection().anchorNode)) return; save();
        $$('[data-cmd]',tb).forEach(x=>{ const c=x.dataset.cmd; let on=false; try{ if(/^(bold|italic|underline|strikeThrough|superscript|insertUnorderedList|insertOrderedList|justifyCenter|justifyRight)$/.test(c)) on=document.queryCommandState(c); }catch(e){} if(c==='quote') on=isIn('BLOCKQUOTE'); if(c==='link') on=isIn('A'); x.classList.toggle('on',on); });
        const bl=curBlock(); style.value=bl?(bl.classList.contains('pb-small')?'small':/^H[234]$/.test(bl.tagName)?bl.tagName.toLowerCase():'p'):'p'; }
      function normalize(){ // execCommand colours → brand-token classes
        $$('[style],font[color]',ed).forEach(n=>{ const st=n.style; ['color','backgroundColor'].forEach(p=>{ const v=st[p]; if(!v) return; const rgb=v.replace(/\s+/g,'').replace(/,/g,', ');
            const key=Object.keys(B.SENTHEX).find(k=>{ const x=B.SENTHEX[k]; const n2=parseInt(x.slice(1),16); return rgb==='rgb('+(n2>>16)+', '+((n2>>8)&255)+', '+(n2&255)+')'; });
            if(key){ $$('[class*="pb-'+(p==='color'?'c-':'hl-')+'"]',n).forEach(c=>[...c.classList].forEach(cl=>{ if(cl.indexOf(p==='color'?'pb-c-':'pb-hl-')===0) c.classList.remove(cl); }));
              [...n.classList].forEach(cl=>{ if(cl.indexOf(p==='color'?'pb-c-':'pb-hl-')===0) n.classList.remove(cl); }); n.classList.add('pb-'+key); st[p]=''; }
            else if(/rgb\(1, (2|3), 153\)/.test(rgb)){ st[p]=''; [...n.classList].forEach(cl=>{ if(cl.indexOf(p==='color'?'pb-c-':'pb-hl-')===0) n.classList.remove(cl); }); } });
          if(n.tagName==='FONT'){ const c=n.getAttribute('color'); const sp=document.createElement('span'); const key=Object.keys(B.SENTHEX).find(k=>B.SENTHEX[k]===String(c).toLowerCase()); if(key) sp.className='pb-'+key; sp.append(...n.childNodes); n.replaceWith(sp); }
          else if(!n.getAttribute('style')) n.removeAttribute('style'); });
        $$('span',ed).forEach(s=>{ if(!s.className&&!s.getAttribute('style')&&!s.dataset.video) s.replaceWith(...s.childNodes); }); }
      function unwrapClasses(){ const s=getSelection(); if(!s.rangeCount) return; $$('span[class]',ed).forEach(sp=>{ if(s.containsNode(sp,true)) sp.replaceWith(...sp.childNodes); }); }
      const changed=deb(()=>{ if(opt.onChange) opt.onChange(get()); },250);
      function after(){ normalize(); state(); changed(); }
      function get(){ return B.serialize(ed,{media:!!opt.media}); }
      function set(v){ ed.innerHTML=B.toHTML(v,{media:!!opt.media})||'<p><br></p>'; if(opt.media) hydrateMedia(ed); }
      function colourPop(anchor){ save(); const pop=h('div',{class:'pe-pop pe-colpop'});
        const row=(lab,list,cmd,pref,none)=>h('div',{},h('div',{class:'pe-poplab',text:lab}),h('div',{class:'pe-sws'},h('button',{type:'button',class:'pe-sw none',title:'Default',onmousedown:e=>e.preventDefault(),onclick:()=>apply(cmd,none)}),list.map(([k,l,css])=>h('button',{type:'button',class:'pe-sw',title:l,style:'background:'+css,onmousedown:e=>e.preventDefault(),onclick:()=>apply(cmd,B.SENTHEX[pref+k])}))));
        pop.append(row('Text colour',B.COLOURS,'foreColor','c-','#010299'),row('Highlight',B.HIGHLIGHTS,'hiliteColor','hl-','#010399'),h('p',{class:'pe-mute',text:'Your store’s brand colours, so pages stay on brand.'}));
        function apply(cmd,val){ ed.focus(); restore(); document.execCommand('styleWithCSS',false,true); document.execCommand(cmd,false,val); document.execCommand('styleWithCSS',false,false); close(); after(); }
        const close=popAt(pop,anchor); }
      function linkPop(){ save(); const a=(function(){ const s=getSelection(); let n=s.anchorNode; while(n&&n!==ed){ if(n.nodeType===1&&n.tagName==='A') return n; n=n.parentNode; } return null; })();
        let val=a?a.getAttribute('href'):'', nt=a?a.target==='_blank':false;
        const pop=h('div',{class:'pe-pop pe-linkpop'},h('div',{class:'pe-poplab',text:'Link to'}),linkField(val,v=>{ val=v; },{anchors:opt.anchors}),
          h('label',{class:'pe-chk'},h('input',{type:'checkbox',checked:nt,onchange:e=>{ nt=e.target.checked; }}),'Open in a new tab'),
          h('div',{class:'pe-popf'},a?h('button',{type:'button',class:'pe-btn sm',text:'Remove link',onclick:()=>{ ed.focus(); restore(); if(a){ a.replaceWith(...a.childNodes); } close(); after(); }}):null,
            h('button',{type:'button',class:'pe-btn sm pri',text:a?'Update':'Add link',onclick:()=>{ if(!val){ toast('Choose where the link goes'); return; } ed.focus(); restore();
              if(a){ a.setAttribute('href',val); if(nt) a.target='_blank'; else a.removeAttribute('target'); }
              else { const s=getSelection(); if(s.isCollapsed){ document.execCommand('insertHTML',false,`<a href="${esc(val)}"${nt?' target="_blank"':''}>${esc(val.replace(/^(page|product|dept|mailto|tel):/,''))}</a>`); }
                else { document.execCommand('createLink',false,val); $$('a[href="'+CSS.escape(val)+'"]',ed).forEach(x=>{ if(nt) x.target='_blank'; }); } }
              close(); after(); }})));
        const close=popAt(pop,tb.querySelector('[data-cmd="link"]')); setTimeout(()=>{ const i=pop.querySelector('input,select'); if(i) i.focus(); },30); }
      ed.addEventListener('keyup',state); ed.addEventListener('mouseup',state); ed.addEventListener('focus',state);
      ed.addEventListener('input',()=>{ shortcuts(); changed(); });
      ed.addEventListener('blur',()=>{ save(); changed.now(); });
      ed.addEventListener('keydown',e=>{ if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){ e.preventDefault(); linkPop(); }
        if(e.key==='Tab'&&isIn('LI')){ e.preventDefault(); document.execCommand(e.shiftKey?'outdent':'indent'); after(); } });
      ed.addEventListener('paste',e=>{ const cd=e.clipboardData; if(!cd) return; e.preventDefault(); const html=cd.getData('text/html'), txt=cd.getData('text/plain');
        if(html){ const clean=B.sanitize(html.replace(/<!--[\s\S]*?-->/g,''),{media:false}); document.execCommand('insertHTML',false,clean); }
        else document.execCommand('insertText',false,txt); after(); });
      // markdown-style shortcuts at the start of a paragraph: "## " heading, "- " list, "1. " numbered, "> " quote
      function shortcuts(){ const bl=curBlock(); if(!bl||bl.tagName!=='P') return; const tn=bl.firstChild; if(!tn||tn.nodeType!==3) return;
        const t=tn.textContent.replace(/\u00a0/g,' '); const m=/^(#{2,4}|-|\*|1\.|>) /.exec(t); if(!m) return; const s=getSelection(); if(!s.rangeCount||s.anchorNode!==tn||s.anchorOffset!==m[0].length) return;
        const k=m[1]; const r=document.createRange(); r.setStart(tn,0); r.setEnd(tn,m[0].length); s.removeAllRanges(); s.addRange(r); document.execCommand('delete');
        if(/^#/.test(k)) document.execCommand('formatBlock',false,'h'+k.length); else if(k==='-'||k==='*') document.execCommand('insertUnorderedList'); else if(k==='1.') document.execCommand('insertOrderedList'); else document.execCommand('formatBlock',false,'blockquote'); }
      ed.addEventListener('focus',()=>{ try{ document.execCommand('defaultParagraphSeparator',false,'p'); }catch(e){} });
      host.innerHTML=''; host.append(wrap);
      return {get,set,el:ed,wrap,focus:()=>ed.focus()}; }
    function hydrateMedia(ed){ $$('img[data-mid]',ed).forEach(im=>MSMEDIA.url(im.dataset.mid).then(u=>{ if(u) im.src=u; })); $$('span[data-video]',ed).forEach(s=>{ s.contentEditable='false'; s.textContent='▶ Video: '+s.dataset.video; }); }
    return {mount};
  })();
  function popAt(pop,anchor){ pop.style.position='fixed'; document.body.append(pop); const r=anchor.getBoundingClientRect(); const w=pop.offsetWidth;
    pop.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left))+'px';
    const below=innerHeight-r.bottom-14, above=r.top-14; let ph=pop.offsetHeight;
    if(ph>below&&above>below){ ph=Math.min(ph,above); pop.style.maxHeight=ph+'px'; pop.style.overflow='auto'; pop.style.top=Math.max(8,r.top-6-ph)+'px'; }
    else { pop.style.maxHeight=Math.max(160,below)+'px'; pop.style.overflow='auto'; pop.style.top=(r.bottom+6)+'px'; }
    const off=e=>{ if(!pop.contains(e.target)&&!anchor.contains(e.target)) close(); }; setTimeout(()=>document.addEventListener('mousedown',off),0);
    function close(){ pop.remove(); document.removeEventListener('mousedown',off); } return close; }

  /* ================= field builders (block content) ================= */
  function thumb(mid,cls){ const im=h('img',{alt:'',class:cls||'pe-thumb'}); if(mid) MSMEDIA.url(mid).then(u=>{ if(u) im.src=u; }); return im; }
  const seg=(opts,val,on)=>h('div',{class:'pe-seg'},opts.map(([v,l])=>h('button',{type:'button',class:String(v)===String(val)?'on':'',html:l,onclick:()=>on(v)})));
  const row=(label,ctrl,hint)=>h('div',{class:'pe-f'},label?h('label',{class:'pe-lab',text:label}):null,ctrl,hint?h('div',{class:'pe-hint',text:hint}):null);
  function imageField(f,o,set,ctx){ o=B.imgObj(o); const box=h('div',{class:'pe-imgf'});
    function draw(){ box.innerHTML='';
      const top=h('div',{class:'pe-imgtop'});
      if(o.mid){ top.append(thumb(o.mid),h('span',{class:'pe-imgn',text:'…'}));
        MSMEDIA.get(o.mid).then(r=>{ const n=top.querySelector('.pe-imgn'); if(n) n.innerHTML=r?`<b>${esc(r.name)}</b><span>${r.w?r.w+' × '+r.h+' · ':''}${Math.max(1,Math.round(r.size/1024))} KB</span>`:'<b>Missing image</b>'; }); }
      else top.append(h('span',{class:'pe-thumb pe-thumb0',html:B.icon('sparkle','pe-i')}),h('span',{class:'pe-imgn',html:'<b>No image</b>'}));
      top.append(h('span',{class:'pe-sp'}),h('button',{type:'button',class:'pe-btn sm',text:o.mid?'Replace':'Choose',onclick:()=>media({kind:'image'},r=>{ if(!r) return; o.mid=r.id; set(o); draw(); })}),
        o.mid?h('button',{type:'button',class:'pe-ib',title:'Remove image',html:SVG(I.del),onclick:()=>{ o.mid=''; set(o); draw(); }}):null);
      box.append(top); if(!o.mid) return;
      box.append(row('Alt text',inp(o.alt,v=>{ o.alt=v; set(o,true); },'Describe the image for people who can’t see it'),null));
      if(f.full){ box.append(row('Size',seg([['s','Small'],['m','Medium'],['l','Large'],['full','Full width']],o.size,v=>{ o.size=v; set(o); draw(); })),
          row('Position',seg([['l','Left'],['c','Centre'],['r','Right']],o.pos,v=>{ o.pos=v; set(o); draw(); }),(o.pos!=='c'&&(o.size==='s'||o.size==='m'))?'Text beside the image wraps round it.':(o.pos!=='c'?'Text wraps round small and medium images only.':null))); }
      if(f.full||f.crop) box.append(row('Crop',seg([['orig','Original'],['16:9','16:9'],['4:3','4:3'],['1:1','1:1'],['3:4','3:4'],['21:9','21:9']],o.crop,v=>{ o.crop=v; set(o); draw(); })));
      if(f.full){ box.append(row('Corners · shadow',h('div',{class:'pe-row2'},seg([['square','Square'],['round','Rounded'],['circle','Circle']],o.corners,v=>{ o.corners=v; set(o); }),seg([[0,'No shadow'],[1,'Shadow']],o.shadow?1:0,v=>{ o.shadow=!!+v; set(o); draw(); }))),
          row('On mobile',seg([['full','Full width'],['keep','Keep size']],o.mobile,v=>{ o.mobile=v; set(o); draw(); }))); }
      if(f.full||f.crop||f.k==='image'&&ctx&&ctx.type==='hero'){ const fp=h('div',{class:'pe-focal'},thumb(o.mid,'pe-focimg'),h('span',{class:'pe-fdot',style:`left:${o.focal[0]*100}%;top:${o.focal[1]*100}%`}));
        fp.onclick=e=>{ const r=fp.getBoundingClientRect(); o.focal=[Math.max(0,Math.min(1,(e.clientX-r.left)/r.width)),Math.max(0,Math.min(1,(e.clientY-r.top)/r.height))].map(x=>Math.round(x*100)/100); fp.querySelector('.pe-fdot').style.cssText=`left:${o.focal[0]*100}%;top:${o.focal[1]*100}%`; set(o); };
        box.append(row('Focal point',fp,'Click the part of the image that must stay in view when it’s cropped.')); }
      if(f.full){ box.append(row('Caption',inp(o.caption,v=>{ o.caption=v; set(o,true); },'Optional')),row('Link',linkField(o.link,v=>{ o.link=v; set(o,true); },ctx))); } }
    draw(); return box; }
  function inp(v,on,ph,area){ const el=h(area?'textarea':'input',{class:'pe-in'+(area?' ta':''),placeholder:ph||''}); el.value=v==null?'':v; el.addEventListener('input',()=>on(el.value)); return el; }
  function sw(val,on,label){ return h('label',{class:'pe-sw2'},h('input',{type:'checkbox',checked:!!val,onchange:e=>on(e.target.checked)}),h('span',{class:'pe-swt'}),label?h('span',{text:label}):null); }

  function fields(list,obj,ctx,rebuild){ const wrap=h('div',{class:'pe-fields'});
    list.forEach(f=>{ if(f.when&&!f.when(obj)) return; const k=f.k; const ch=(v,quiet)=>{ obj[k]=v; ctx.change(quiet); };
      let el=null;
      switch(f.t){
        case 'text': el=inp(obj[k],v=>ch(v,true),f.ph); break;
        case 'area': el=inp(obj[k],v=>ch(v,true),f.ph,true); break;
        case 'rich': { el=h('div'); MSRTE.mount(el,obj[k],{media:f.media,mini:f.mini,anchors:ctx.anchors,onChange:v=>{ obj[k]=v; ctx.change(true); }}); break; }
        case 'seg': el=seg(f.opts,obj[k],v=>{ obj[k]=typeof f.opts[0][0]==='number'?+v:v; if(f.onSet) f.onSet(obj); ctx.change(); rebuild(); }); break;
        case 'toggle': el=sw(obj[k],v=>{ ch(v); rebuild(); },f.l); break;
        case 'range': { const lab=h('b',{text:(obj[k]||0)+(f.unit||'')}); const r=h('input',{type:'range',min:f.min,max:f.max,step:f.step||1,value:obj[k]||0,class:'pe-range'}); r.oninput=()=>{ lab.textContent=r.value+(f.unit||''); ch(+r.value,true); }; el=h('div',{class:'pe-row2'},r,lab); break; }
        case 'image': el=imageField(f,obj[k],(o,q)=>ch(o,q),Object.assign({},ctx,{type:ctx.type})); break;
        case 'images': el=imagesField(obj,k,ctx); break;
        case 'media': el=mediaField(f,obj[k],v=>{ ch(v); rebuild(); }); break;
        case 'link': el=linkField(obj[k],v=>ch(v,true),ctx); break;
        case 'button': { const b0=Object.assign({text:'',link:'',style:'primary',newTab:false},obj[k]||{}); obj[k]=b0;
          el=h('div',{class:'pe-btnf'},h('div',{class:'pe-row2'},inp(b0.text,v=>{ b0.text=v; ctx.change(true); },'Button text'),seg([['primary','Solid'],['secondary','Outline']],b0.style,v=>{ b0.style=v; ctx.change(); rebuild(); })),
            linkField(b0.link,v=>{ b0.link=v; ctx.change(true); },ctx),sw(b0.newTab,v=>{ b0.newTab=v; ctx.change(true); },'Open in a new tab')); break; }
        case 'list': el=listField(f,obj,ctx,rebuild); break;
        case 'icon': el=h('div',{class:'pe-icons'},Object.keys(B.ICONS).map(n=>h('button',{type:'button',class:obj[k]===n?'on':'',title:n,html:B.icon(n,'pe-i'),onclick:()=>{ ch(n); rebuild(); }})),h('button',{type:'button',class:!obj[k]?'on':'',title:'No icon',text:'None',onclick:()=>{ ch(''); rebuild(); }})); break;
        case 'products': el=productsField(obj,k,ctx); break;
        case 'dept': el=h('select',{class:'pe-in',onchange:e=>ch(e.target.value)},h('option',{value:'',text:'Choose…'}),((window.STORE&&STORE.departments)||[]).map(d=>h('option',{value:d.id,selected:d.id===obj[k]},d.name))); break;
        case 'depts': { const cur=obj[k]=obj[k]||[]; el=h('div',{class:'pe-chks'},((window.STORE&&STORE.departments)||[]).map(d=>h('label',{class:'pe-chk'},h('input',{type:'checkbox',checked:cur.indexOf(d.id)>=0,onchange:e=>{ const i=cur.indexOf(d.id); if(e.target.checked&&i<0) cur.push(d.id); if(!e.target.checked&&i>=0) cur.splice(i,1); ctx.change(); }}),d.name))); break; }
        case 'table': el=tableField(obj,k,ctx,rebuild); break;
        case 'rating': el=h('div',{class:'pe-stars'},[1,2,3,4,5].map(n=>h('button',{type:'button',class:n<=(+obj[k]||5)?'on':'',text:'★',title:n+' out of 5',onclick:()=>{ ch(n); rebuild(); }}))); break;
        case 'place': el=h('div',{class:'pe-place'},['tl','tc','tr','ml','mc','mr','bl','bc','br'].map(p=>h('button',{type:'button',class:obj[k]===p?'on':'',title:p,onclick:()=>{ ch(p); rebuild(); }}))); break;
      }
      if(el) wrap.append(f.t==='toggle'?h('div',{class:'pe-f'},el,f.hint?h('div',{class:'pe-hint',text:f.hint}):null):row(f.l,el,f.hint)); });
    return wrap; }
  function mediaField(f,val,on){ const box=h('div',{class:'pe-imgtop'}); const kind=/video/.test(f.accept)?'video':'file';
    function draw(){ box.innerHTML=''; if(val){ box.append(h('span',{class:'pe-thumb pe-thumb0',html:kind==='video'?SVG(I.play):B.icon('box','pe-i')}),h('span',{class:'pe-imgn',html:'<b>…</b>'}));
        MSMEDIA.get(val).then(r=>{ const n=box.querySelector('.pe-imgn'); if(n) n.innerHTML=r?`<b>${esc(r.name)}</b><span>${(r.size/1048576).toFixed(1)} MB</span>`:'<b>Missing file</b>'; }); }
      else box.append(h('span',{class:'pe-imgn',html:'<b>No file chosen</b>'}));
      box.append(h('span',{class:'pe-sp'}),h('button',{type:'button',class:'pe-btn sm',text:val?'Replace':'Choose',onclick:()=>media({kind,accept:f.accept},r=>{ if(r){ val=r.id; on(val); draw(); } })}),val?h('button',{type:'button',class:'pe-ib',html:SVG(I.del),title:'Remove',onclick:()=>{ val=''; on(''); draw(); }}):null); }
    draw(); return box; }
  function imagesField(obj,k,ctx){ const L=obj[k]=obj[k]||[]; const box=h('div',{class:'pe-imgs'}); const grid=h('div',{class:'pe-imgsg'}); let open=-1;
    function draw(){ grid.innerHTML=''; L.forEach((im,i)=>{ const t=h('div',{class:'pe-imgsi'+(open===i?' on':''),'data-key':String(i)},h('span',{class:'pe-dh','data-drag':'',html:SVG(I.drag)}),thumb(im.mid),
        h('button',{type:'button',class:'pe-ib pe-imgsx',title:'Remove',html:SVG(I.x),onclick:e=>{ e.stopPropagation(); L.splice(i,1); open=-1; ctx.change(); draw(); }}));
      t.onclick=e=>{ if(e.target.closest('[data-drag]')) return; open=open===i?-1:i; draw(); }; if(!im.alt) t.append(h('span',{class:'pe-noalt',title:'No alt text',text:'alt'})); grid.append(t); });
      grid.append(h('button',{type:'button',class:'pe-imgsadd',html:SVG(I.plus)+'<span>Add images</span>',onclick:()=>media({kind:'image',multi:true},rs=>{ (rs||[]).forEach(r=>L.push(B.imgObj({mid:r.id}))); ctx.change(); draw(); })}));
      det.innerHTML=''; if(open>=0&&L[open]){ const im=L[open]; det.append(row('Alt text',inp(im.alt,v=>{ im.alt=v; ctx.change(true); grid.children[open]&&grid.children[open].querySelector('.pe-noalt')&&v&&grid.children[open].querySelector('.pe-noalt').remove(); },'Describe this image')),row('Caption',inp(im.caption,v=>{ im.caption=v; ctx.change(true); },'Optional'))); } }
    const det=h('div',{class:'pe-imgsd'}); sortable(grid,'.pe-imgsi',keys=>{ const nl=keys.map(x=>L[+x]); L.splice(0,L.length,...nl); open=-1; ctx.change(); draw(); });
    box.append(grid,det); draw(); return box; }
  function listField(f,obj,ctx,rebuild){ const L=obj[f.k]=obj[f.k]||[]; const box=h('div',{class:'pe-list'}); const ul=h('div',{class:'pe-lis'}); let open=ctx.openItem&&ctx.openItem[f.k]!=null?ctx.openItem[f.k]:(L.length<=1?0:-1);
    function draw(){ ul.innerHTML=''; L.forEach((it,i)=>{ const t=f.title?f.title(it,i):'Item '+(i+1);
        const hd=h('div',{class:'pe-lih'},h('span',{class:'pe-dh','data-drag':'',title:'Drag to reorder',html:SVG(I.drag)}),h('span',{class:'pe-lit',text:t||('Item '+(i+1))}),h('span',{class:'pe-sp'}),
          f.fixed?null:h('button',{type:'button',class:'pe-ib',title:'Duplicate',html:SVG(I.dup),onclick:e=>{ e.stopPropagation(); L.splice(i+1,0,clone(it)); open=i+1; ctx.change(); draw(); }}),
          f.fixed?null:h('button',{type:'button',class:'pe-ib',title:'Remove',html:SVG(I.del),onclick:e=>{ e.stopPropagation(); L.splice(i,1); open=-1; ctx.change(); draw(); }}),
          h('span',{class:'pe-chev'+(open===i?' on':''),html:SVG(I.chev)}));
        hd.onclick=e=>{ if(e.target.closest('[data-drag],button')) return; open=open===i?-1:i; if(ctx.openItem) ctx.openItem[f.k]=open; draw(); };
        const li=h('div',{class:'pe-li'+(open===i?' on':''),'data-key':String(i)},hd);
        if(open===i) li.append(h('div',{class:'pe-lib'},fields(f.item,it,Object.assign({},ctx,{change:q=>{ ctx.change(q); const tt=li.querySelector('.pe-lit'); if(tt&&f.title) tt.textContent=f.title(it,i)||('Item '+(i+1)); }}),()=>draw())));
        ul.append(li); });
      if(!f.fixed) ul.append(h('button',{type:'button',class:'pe-addli',html:SVG(I.plus)+(f.add||'Add'),onclick:()=>{ const n={}; f.item.forEach(x=>{ n[x.k]=x.t==='image'?B.imgObj():x.t==='button'?{text:'',link:''}:x.t==='rating'?5:x.t==='icon'?'star':''; }); L.push(n); open=L.length-1; ctx.change(); draw(); }})); }
    sortable(ul,'.pe-li',keys=>{ const nl=keys.map(x=>L[+x]); L.splice(0,L.length,...nl); open=-1; ctx.change(); draw(); });
    box.append(ul); draw(); return box; }
  function productsField(obj,k,ctx){ const cur=obj[k]=obj[k]||[]; const q=h('input',{class:'pe-in sm',placeholder:'Search products'}); const box=h('div',{class:'pe-prods'});
    function draw(){ box.innerHTML=''; const s=q.value.trim().toLowerCase(); B.prods().filter(p=>!s||p.name.toLowerCase().indexOf(s)>=0).forEach(p=>{ const on=cur.indexOf(p.id)>=0; const im=B.prodImg(p);
      box.append(h('label',{class:'pe-prod'+(on?' on':'')},h('input',{type:'checkbox',checked:on,onchange:e=>{ const i=cur.indexOf(p.id); if(e.target.checked&&i<0) cur.push(p.id); if(!e.target.checked&&i>=0) cur.splice(i,1); ctx.change(); draw(); }}),im?h('img',{src:im,alt:''}):h('span',{class:'pe-thumb pe-thumb0'}),h('span',{},h('b',{text:p.name}),h('em',{text:B.prodPrice(p)})),on?h('span',{class:'pe-ord',text:String(cur.indexOf(p.id)+1)}):null)); }); }
    q.oninput=draw; draw(); return h('div',{},q,box,h('div',{class:'pe-hint',text:'Ticked products show in the order you tick them.'})); }
  function tableField(obj,k,ctx,rebuild){ const R=obj[k]=obj[k]||[['','']]; const t=h('table',{class:'pe-tbl'});
    R.forEach((r,ri)=>{ const tr=h('tr'); r.forEach((c,ci)=>tr.append(h('td',{},inp(c,v=>{ R[ri][ci]=v; ctx.change(true); })))); tr.append(h('td',{class:'pe-tblx'},h('button',{type:'button',class:'pe-ib',title:'Remove row',html:SVG(I.x),onclick:()=>{ if(R.length>1){ R.splice(ri,1); ctx.change(); rebuild(); } }}))); t.append(tr); });
    const cols=(R[0]||[]).length; const fr=h('tr'); for(let ci=0;ci<cols;ci++) fr.append(h('td',{class:'pe-tblx'},h('button',{type:'button',class:'pe-ib',title:'Remove column',html:SVG(I.x),onclick:()=>{ if(cols>1){ R.forEach(r=>r.splice(ci,1)); ctx.change(); rebuild(); } }}))); t.append(fr);
    return h('div',{class:'pe-tblw'},t,h('div',{class:'pe-row2'},h('button',{type:'button',class:'pe-btn sm',text:'+ Row',onclick:()=>{ R.push(new Array(cols).fill('')); ctx.change(); rebuild(); }}),h('button',{type:'button',class:'pe-btn sm',text:'+ Column',onclick:()=>{ R.forEach(r=>r.push('')); ctx.change(); rebuild(); }}))); }

  /* style + animation tabs */
  function styleTab(b,ctx,rebuild){ const s=b.s=Object.assign({},B.S0,b.s||{}); const c=(k,v,q)=>{ s[k]=v; ctx.change(q); if(!q) rebuild(); };
    return h('div',{class:'pe-fields'},
      row('Background',h('div',{class:'pe-sws'},B.BGS.map(([k,l,css])=>h('button',{type:'button',class:'pe-sw'+(k==='none'?' none':'')+(s.bg===k?' on':''),title:l,style:k==='none'?'':'background:'+css,onclick:()=>c('bg',k)})))),
      row('Text colour',seg([['auto','Auto'],['dark','Dark'],['light','Light']],s.tx,v=>c('tx',v)),'Auto picks dark or light text for the background.'),
      row('Width',seg([['narrow','Narrow'],['content','Content'],['wide','Wide'],['full','Full']],s.width,v=>c('width',v))),
      row('Space above',seg([['none','None'],['s','S'],['m','M'],['l','L'],['xl','XL']],s.sa,v=>c('sa',v))),
      row('Space below',seg([['none','None'],['s','S'],['m','M'],['l','L'],['xl','XL']],s.sb,v=>c('sb',v))),
      row('Alignment',seg([['l','Left'],['c','Centre'],['r','Right']],s.align,v=>c('align',v))),
      row('Show on',seg([['all','All devices'],['desktop','Desktop only'],['mobile','Mobile only']],s.show,v=>c('show',v))),
      row('Link name (anchor)',inp(s.anchor,v=>c('anchor',slugify(v),true),'e.g. our-process'),'Buttons and links can jump to this block with “A block on this page”.'),
      h('div',{class:'pe-f'},sw(s.hidden,v=>c('hidden',v),'Hide this block for now'))); }
  function animTab(b,ctx,rebuild){ const a=b.a=Object.assign({},B.A0,b.a||{}); const c=(k,v)=>{ a[k]=v; ctx.change(); rebuild(); };
    const tiles=h('div',{class:'pe-anims'},[['none','None'],['fade','Fade in'],['up','Slide up'],['zoom','Zoom in']].map(([k,l])=>h('button',{type:'button',class:'pe-anim'+(a.type===k?' on':''),onclick:()=>{ c('type',k); if(k!=='none') ctx.replay(b.id); }},h('i',{class:'pe-ai pe-ai-'+k}),h('span',{text:l}))));
    const hasStag=/^(gallery|cards|stats|iconlist|columns|team|logos|timeline|products|category|reviews)$/.test(b.type);
    return h('div',{class:'pe-fields'},row('Entrance',tiles),a.type==='none'?h('p',{class:'pe-hint',text:'Plays once, as the block scrolls into view. Off for visitors who’ve asked their device to reduce motion.'}):h('div',{},
      row('Speed',seg([['fast','Fast'],['normal','Normal'],['slow','Slow']],a.speed,v=>c('speed',v))),
      row('Delay',(function(){ const lab=h('b',{text:(+a.delay||0).toFixed(1)+' s'}); const r=h('input',{type:'range',min:0,max:1,step:.1,value:a.delay||0,class:'pe-range'}); r.oninput=()=>{ lab.textContent=(+r.value).toFixed(1)+' s'; a.delay=+r.value; ctx.change(true); }; return h('div',{class:'pe-row2'},r,lab); })()),
      hasStag?h('div',{class:'pe-f'},sw(a.stagger,v=>c('stagger',v),'Stagger: items arrive one after another')):null,
      b.type==='stats'?h('p',{class:'pe-hint',text:'Figures can also count up: switch it on in the Content tab.'}):null,
      h('button',{type:'button',class:'pe-btn sm',html:SVG(I.play)+'Play it in the preview',onclick:()=>ctx.replay(b.id)}))); }

  /* ================= the block editor ================= */
  let ED=null;   // the open editor
  function open(slug){ const base=MSSITE.page(slug); if(!base) return; const meta=MSSITE.meta(slug), d=MSSITE.draft(slug);
    let P=clone(base); if(d) Object.assign(P,clone(d.content));
    if(!Array.isArray(P.blocks)){ P.blocks=B.convert(P); }
    if(!P.headerMode) P.headerMode=P.type==='custom'?'standard':'standard';
    const admin=canPublish(), me=who();
    let sel=null, device='desktop', openItems={}, tab='content';
    const hist=[JSON.stringify(P)]; let hi=0;
    const root=h('div',{class:'pe-ed'});
    const status=h('span',{class:'pe-pill'}), saved=h('span',{class:'pe-saved'});
    const bUndo=h('button',{type:'button',class:'pe-ib lg',title:'Undo',html:SVG(I.undo),onclick:()=>undo()}), bRedo=h('button',{type:'button',class:'pe-ib lg',title:'Redo',html:SVG(I.redo),onclick:()=>redo()});
    const devSeg=h('div',{class:'pe-seg dev'},[['desktop',I.desk,'Desktop'],['tablet',I.tab,'Tablet'],['mobile',I.mob,'Mobile']].map(([k,ic,l])=>h('button',{type:'button',class:k===device?'on':'',title:l,html:SVG(ic)+'<span>'+l+'</span>',onclick:()=>{ device=k; $$('button',devSeg).forEach(x=>x.classList.toggle('on',x.title===l)); preview.now(); }})));
    const titleEl=h('span',{class:'pe-ttl',text:P.title});
    const pubBtn=h('button',{type:'button',class:'pe-btn pri',text:admin?'Publish':'Submit for approval',onclick:()=>publishFlow()});
    const top=h('div',{class:'pe-top'},h('button',{type:'button',class:'pe-btn',html:'← Pages',onclick:()=>close()}),titleEl,status,saved,h('span',{class:'pe-sp'}),bUndo,bRedo,devSeg,
      h('button',{type:'button',class:'pe-btn',html:SVG(I.gear)+'Page settings',onclick:()=>settings(slug,P,()=>{ titleEl.textContent=P.title; change(); refreshStatus(); })}),
      h('button',{type:'button',class:'pe-btn',html:SVG(I.hist)+'History',onclick:()=>history(slug,c=>{ P=Object.assign(clone(base),clone(c)); if(!Array.isArray(P.blocks)) P.blocks=B.convert(P); sel=null; change(); buildList(); toast('Restored as a draft. Publish to make it live.'); })}),
      h('button',{type:'button',class:'pe-btn',html:SVG(I.link)+'Preview link',onclick:()=>{ dirty=true; save.now(); previewLink(slug); }}),
      h('button',{type:'button',class:'pe-btn',text:'Save draft',onclick:()=>{ dirty=true; save.now(); toast('Draft saved'); }}),pubBtn);
    const approvalBar=h('div',{class:'pe-appr',hidden:true});
    const list=h('div',{class:'pe-blist'}), left=h('div',{class:'pe-left'},list);
    const frame=h('div',{class:'pe-frame'}), sizer=h('div',{class:'pe-sizer'}), frameIn=h('div',{class:'pe-framein'}), pvBar=h('div',{class:'pe-pvbar'},h('span',{class:'pe-dots',html:'<i></i><i></i><i></i>'}),h('span',{class:'pe-url',text:'Merchsmith Page.html?p='+slug}),h('span',{class:'pe-sp'}),
      h('button',{type:'button',class:'pe-btn sm',html:SVG(I.play)+'Play animations',onclick:()=>{ const r=$('.pb-root',frameIn); if(r) B.replay(r); }}));
    const right=h('div',{class:'pe-right'},pvBar,frame); sizer.append(frameIn); frame.append(sizer);
    root.append(top,approvalBar,h('div',{class:'pe-body'},left,right));
    // inside the platform: the editor takes the place of the Pages panel, so the header, left menu, settings tabs and footer stay
    const host=document.getElementById('panel-pages'), hidden=[];
    if(host){ [...host.children].forEach(c=>{ hidden.push([c,c.style.display]); c.style.display='none'; }); root.classList.add('inline'); host.append(root);
}
    else { document.body.append(root); document.documentElement.classList.add('pe-lock'); }
    const content=()=>{ const {slug:_s,title,type,nav,group,platform,created,by,seo,...c}=P; return c; };
    let dirty=false;
    const save=deb(()=>{ if(!dirty) return; dirty=false; MSSITE.saveDraft(slug,content(),me); saved.textContent='Draft saved '+new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}); refreshStatus(); },900);
    const pushHist=deb(()=>{ const s=JSON.stringify(P); if(s===hist[hi]) return; hist.splice(hi+1); hist.push(s); if(hist.length>60) hist.shift(); hi=hist.length-1; btns(); },400);
    function btns(){ bUndo.disabled=hi<=0; bRedo.disabled=hi>=hist.length-1; }
    function undo(){ pushHist.now(); if(hi<=0) return; hi--; P=JSON.parse(hist[hi]); afterHist(); }
    function redo(){ if(hi>=hist.length-1) return; hi++; P=JSON.parse(hist[hi]); afterHist(); }
    function afterHist(){ if(sel&&!P.blocks.some(b=>b.id===sel)) sel=null; dirty=true; buildList(); preview.now(); saved.textContent='Unsaved changes'; save(); btns(); }
    function change(quiet){ dirty=true; saved.textContent='Saving…'; pushHist(); preview(); save(); if(!quiet) updateHeads(); }
    const anchors=()=>P.blocks.map(b=>b.s&&b.s.anchor).filter(Boolean);
    const preview=deb(()=>{ const W={desktop:1240,tablet:820,mobile:390}[device];
      frameIn.style.width=W+'px';
      frameIn.innerHTML=B.render(P,{editing:true,sel,static:true});
      const r=$('.pb-root',frameIn); B.hydrate(r,{editing:true});
      $$('.pb-show-'+(device==='mobile'?'desktop':'mobile'),r).forEach(x=>x.classList.add('pb-dev-hide'));
      fit(); },120);
    function fit(){ const avail=frame.clientWidth-24, W=frameIn.offsetWidth, k=Math.min(1,avail/W); frameIn.style.transform=`scale(${k})`; sizer.style.width=Math.floor(W*k)+'px'; sizer.style.height=Math.ceil(frameIn.offsetHeight*k)+'px'; }
    const ro=new ResizeObserver(()=>fit()); ro.observe(frame); ro.observe(frameIn);
    frameIn.addEventListener('click',e=>{ const s=e.target.closest('[data-bid]'); if(!s) return; e.preventDefault(); select(s.dataset.bid,true); });
    function select(id,fromPreview){ sel=sel===id&&!fromPreview?null:id; tab='content'; buildList(); preview.now();
      if(sel){ const card=list.querySelector('[data-key="'+sel+'"]'); if(card) card.scrollIntoView({block:'nearest',behavior:'smooth'});
        if(!fromPreview){ const s=$('[data-bid="'+sel+'"]',frameIn); if(s) setTimeout(()=>{ const fr=frame.getBoundingClientRect(), sr=s.getBoundingClientRect(); frame.scrollTop+=sr.top-fr.top-40; },140); } } }
    function summary(b){ const c=b.c||{}; const t=c.heading||c.text||c.h||(c.html?B.plain(c.html):'')||(c.items&&c.items[0]&&(c.items[0].heading||c.items[0].title||c.items[0].name||c.items[0].h||c.items[0].v))||(c.images?c.images.length+' images':'')||(c.slides?c.slides.length+' slides':'')||c.label||c.url||'';
      return String(t).slice(0,70); }
    function updateHeads(){ $$('.pe-blk',list).forEach(el=>{ const b=P.blocks.find(x=>x.id===el.dataset.key); if(b){ const s=el.querySelector('.pe-bsum'); if(s) s.textContent=summary(b); } }); }
    function addBtn(at){ return h('button',{type:'button',class:'pe-addb'+(at==null?' end':''),title:'Add a block here',html:SVG(I.plus)+(at==null?'Add block':''),onclick:e=>blockMenu(e.currentTarget,at==null?P.blocks.length:at)}); }
    function buildList(){ list.innerHTML='';
      // page header card
      list.append(h('div',{class:'pe-headcard'},h('span',{class:'pe-bk',text:'Page header'}),h('span',{class:'pe-bsum',text:P.headerMode==='none'?'None: your first block is the header':P.headerMode==='title'?'Title only':'Title and standfirst'}),h('span',{class:'pe-sp'}),h('button',{type:'button',class:'pe-btn sm',text:'Change',onclick:()=>settings(slug,P,()=>{ titleEl.textContent=P.title; change(); buildList(); refreshStatus(); },'header')})));
      P.blocks.forEach((b,i)=>{ const d=T[b.type]||{label:b.type}; const on=sel===b.id;
        const hd=h('div',{class:'pe-bh'},h('span',{class:'pe-dh','data-drag':'',title:'Drag to reorder',html:SVG(I.drag)}),h('span',{class:'pe-bico',html:SVG(d.icon||I.plus)}),h('span',{class:'pe-bk',text:d.label}),h('span',{class:'pe-bsum',text:summary(b)}),h('span',{class:'pe-sp'}),
          b.s&&b.s.hidden?h('span',{class:'pe-flag',text:'Hidden'}):b.s&&b.s.show&&b.s.show!=='all'?h('span',{class:'pe-flag',text:b.s.show==='desktop'?'Desktop':'Mobile'}):null,
          b.a&&b.a.type&&b.a.type!=='none'?h('span',{class:'pe-flag an',title:'Animated',html:SVG(I.play)}):null,
          h('button',{type:'button',class:'pe-ib',title:b.s&&b.s.hidden?'Show':'Hide',html:SVG(b.s&&b.s.hidden?I.eyeoff:I.eye),onclick:e=>{ e.stopPropagation(); b.s=Object.assign({},B.S0,b.s); b.s.hidden=!b.s.hidden; change(); buildList(); }}),
          h('button',{type:'button',class:'pe-ib',title:'Duplicate',html:SVG(I.dup),onclick:e=>{ e.stopPropagation(); const n=clone(b); n.id=B.uid('b'); P.blocks.splice(i+1,0,n); sel=n.id; change(); buildList(); }}),
          h('button',{type:'button',class:'pe-ib',title:'Delete',html:SVG(I.del),onclick:e=>{ e.stopPropagation(); P.blocks.splice(i,1); if(sel===b.id) sel=null; change(); buildList(); toast((d.label||'Block')+' deleted. Undo with Ctrl+Z.'); }}));
        hd.onclick=e=>{ if(e.target.closest('[data-drag],button')) return; select(b.id); };
        const card=h('div',{class:'pe-blk'+(on?' on':''),'data-key':b.id},hd);
        if(on){ const tabs=h('div',{class:'pe-tabs'},[['content','Content'],['style','Style'],['anim','Animation']].map(([k,l])=>h('button',{type:'button',class:tab===k?'on':'',text:l,onclick:()=>{ tab=k; buildList(); }})));
          const body=h('div',{class:'pe-bb'}); const ctx={change,anchors,openItem:openItems[b.id]=openItems[b.id]||{},replay:id=>{ preview.now(); setTimeout(()=>{ const s=$('[data-bid="'+id+'"]',frameIn); if(s){ s.classList.remove('pb-inview'); const r=$('.pb-root',frameIn); r.classList.remove('pb-static'); void s.offsetWidth; requestAnimationFrame(()=>s.classList.add('pb-inview')); } },200); },type:b.type};
          const rebuild=()=>{ const sc=left.scrollTop; buildList(); left.scrollTop=sc; };
          if(tab==='content'){ if(d.hint) body.append(h('p',{class:'pe-hint blk',text:d.hint})); body.append(fields(d.fields||[],b.c,ctx,rebuild)); }
          else if(tab==='style') body.append(styleTab(b,ctx,rebuild)); else body.append(animTab(b,ctx,rebuild));
          card.append(tabs,body); }
        list.append(addBtn(i),card); });
      list.append(addBtn(null));
      if(!P.blocks.length) list.append(h('p',{class:'pe-hint',text:'This page has no blocks yet. Add one to start.'})); }
    sortable(list,'.pe-blk',keys=>{ P.blocks=keys.map(k=>P.blocks.find(b=>b.id===k)).filter(Boolean); change(); buildList(); });
    function blockMenu(anchor,at){ const pop=h('div',{class:'pe-pop pe-bmenu'}); const q=h('input',{class:'pe-in',placeholder:'Search blocks…'}); const g=h('div',{class:'pe-bmg'});
      function draw(){ const s=q.value.trim().toLowerCase(); g.innerHTML=''; B.GROUPS.forEach(([gk,gl])=>{ const items=Object.keys(T).filter(k=>T[k].group===gk&&(!s||T[k].label.toLowerCase().indexOf(s)>=0)); if(!items.length) return;
        g.append(h('div',{class:'pe-bmc'},h('h6',{text:gl}),items.map(k=>h('button',{type:'button',html:SVG(T[k].icon)+'<span>'+esc(T[k].label)+'</span>'+(T[k].store?'<em>Store</em>':''),onclick:()=>{ const nb=B.newBlock(k); P.blocks.splice(at,0,nb); sel=nb.id; tab='content'; close(); change(); buildList(); setTimeout(()=>select(nb.id,true),50); }})))); }); }
      q.oninput=draw; pop.append(q,g); draw(); const close=popAt(pop,anchor); setTimeout(()=>q.focus(),30); }
    function refreshStatus(){ const m=MSSITE.meta(slug), dd=MSSITE.draft(slug); let t='Published',c='pub';
      if(m.status==='draft'){ t=MSSITE.versions(slug).length?'Unpublished':'Draft'; c='dr'; } else if(dd){ t='Unpublished changes'; c='dr'; }
      if(m.publishAt){ t='Goes live '+fmtDT(m.publishAt); c='sch'; }
      if(m.approval){ t='Awaiting approval'; c='appr'; }
      status.textContent=t; status.className='pe-pill '+c;
      approvalBar.hidden=!m.approval; if(m.approval) approvalBar.innerHTML=`<b>${esc(m.approval.by)}</b> submitted these changes for approval ${esc(ago(m.approval.at))}.${admin?' Check them, then publish.':' An admin will publish them.'}`; }
    function publishFlow(){ save.now(); const C=B.checks(P); const errs=C.filter(x=>x.lvl==='x'); let ok=!errs.length;
      const list2=h('div',{class:'pe-checks'},C.map(x=>h('div',{class:'pe-chk2'},h('span',{class:'pe-dot '+x.lvl,html:x.lvl==='ok'?SVG(I.check):x.lvl==='w'?'!':SVG(I.x)}),h('div',{},h('b',{text:x.t}),x.d?h('p',{text:x.d}):null),x.bid?h('button',{type:'button',class:'pe-btn sm',text:'Show me',onclick:()=>{ m.close(); select(x.bid,true); }}):null)));
      const conf=errs.length?h('label',{class:'pe-chk'},h('input',{type:'checkbox',onchange:e=>{ ok=e.target.checked; go.disabled=!ok; }}),'I’ve checked the broken link and want to publish anyway'):null;
      const when=h('input',{type:'datetime-local',class:'pe-in sm'}); const schedBox=h('div',{class:'pe-sched',hidden:true},h('span',{text:'Go live on'}),when,h('button',{type:'button',class:'pe-btn sm pri',text:'Schedule',onclick:()=>{ const t=Date.parse(when.value); if(!t||t<Date.now()+60000){ toast('Pick a time in the future'); return; } MSSITE.saveDraft(slug,content(),me); MSSITE.setMeta(slug,{publishAt:new Date(t).toISOString(),scheduledBy:me}); m.close(); refreshStatus(); toast('Scheduled to go live '+fmtDT(new Date(t).toISOString())); }}));
      const go=h('button',{type:'button',class:'pe-btn pri',disabled:!ok,text:admin?(errs.length?'Publish anyway':'Publish now'):'Submit for approval',onclick:()=>{ m.close(); if(admin) doPublish(); else submit(); }});
      const foot=[h('span',{class:'pe-sp'}),admin?h('button',{type:'button',class:'pe-btn',text:'Schedule…',onclick:()=>{ schedBox.hidden=!schedBox.hidden; }}):null,MSSITE.meta(slug).publishAt&&admin?h('button',{type:'button',class:'pe-btn',text:'Cancel schedule',onclick:()=>{ MSSITE.setMeta(slug,{publishAt:null}); m.close(); refreshStatus(); toast('Schedule cancelled'); }}):null,go];
      const m=modal(admin?'Before you publish':'Submit for approval',h('div',{},admin?null:h('p',{class:'pe-hint blk',text:'Only admins can publish pages. Your changes are saved as a draft; an admin will check and publish them.'}),list2,conf,schedBox,h('p',{class:'pe-mute',text:'Warnings don’t stop you publishing. Broken links need checking first.'})),{foot}); }
    function doPublish(){ save.cancel(); dirty=false; const v=MSSITE.publish(slug,content(),me); if(P.type==='custom'||MSSITE.meta(slug).header) MSSITE.setMeta(slug,{title:P.title}); refreshStatus(); saved.textContent='Published'; toast('Published as version '+v+'. Visitors now see these changes.'); }
    function submit(){ MSSITE.saveDraft(slug,content(),me); MSSITE.setMeta(slug,{approval:{by:me,at:new Date().toISOString()}}); refreshStatus(); toast('Submitted for approval. An admin will publish it.'); }
    function onKey(e){ if(!document.body.contains(root)) return; const tag=(e.target.tagName||''); const inField=/INPUT|TEXTAREA|SELECT/.test(tag)||e.target.isContentEditable;
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!inField){ e.preventDefault(); e.shiftKey?redo():undo(); }
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='y'&&!inField){ e.preventDefault(); redo(); }
      if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){ e.preventDefault(); dirty=true; save.now(); toast('Draft saved'); } }
    document.addEventListener('keydown',onKey);
    function close(){ save.now(); ro.disconnect(); document.removeEventListener('keydown',onKey); root.remove(); hidden.forEach(([c,d])=>c.style.display=d); document.documentElement.classList.remove('pe-lock'); ED=null;
      try{ history_replace(); }catch(e){} if(ED_onClose) ED_onClose(); }
    function history_replace(){ if(/[#&]p=/.test(location.hash)) window.history.replaceState(null,'',location.href.replace(/&p=[^&]*/,'')); }
    ED={slug,close}; buildList(); preview.now(); refreshStatus(); btns(); saved.textContent=d?'Draft from '+ago(d.at)+(d.by?' by '+d.by:''):'';
    MSMEDIA.seed().then(()=>preview.now()); }
  let ED_onClose=null;

  /* ================= page settings ================= */
  function footerCols(){ try{ const c=window.MSChrome&&MSChrome.footerCfg?MSChrome.footerCfg():null; return ((c&&c.cols)||[{h:'Company'},{h:'Let us help'}]).map(x=>x.h).filter(Boolean); }catch(e){ return ['Company','Let us help']; } }
  function builtinFooter(slug,col){ // built-in pages: show/hide (and move) their link in the Footer tab's configuration
    if(!window.MSChrome||!MSChrome.footerCfg) return; const c=MSChrome.footerCfg(); const re=new RegExp('[?#&]p='+slug.replace(/[-]/g,'\\-')+'(&|$)'); let link=null, from=null;
    (c.cols||[]).forEach(cl=>(cl.links||[]).forEach(l=>{ if(re.test(l.h||'')){ link=l; from=cl; } }));
    if(!col){ if(link) link.on=false; }
    else { if(!link){ link={t:(MSSITE.page(slug)||{}).title||slug,h:'Merchsmith Page.html?p='+slug,on:true}; } link.on=true; let to=(c.cols||[]).find(cl=>cl.h===col); if(!to){ to={h:col,links:[]}; c.cols.push(to); }
      if(from!==to){ if(from) from.links=from.links.filter(l=>l!==link); to.links.push(link); } }
    try{ localStorage.setItem(MSChrome.FOOTER_KEY,JSON.stringify(c)); }catch(e){} try{ MSChrome.buildFooter(); }catch(e){} }
  function builtinFooterCol(slug){ try{ const c=MSChrome.footerCfg(); const re=new RegExp('[?#&]p='+slug.replace(/[-]/g,'\\-')+'(&|$)'); let col=''; (c.cols||[]).forEach(cl=>(cl.links||[]).forEach(l=>{ if(re.test(l.h||'')&&l.on!==false) col=cl.h; })); return col; }catch(e){ return ''; } }
  function settings(slug,P,done,focus){ const m0=MSSITE.meta(slug), custom=MSSITE.isCustom(slug); const seo=Object.assign({title:'',desc:'',image:'',noindex:false},m0.seo||{});
    let title=P.title, addr=slug, header=!!m0.header, footer=custom?(m0.footer||''):builtinFooterCol(slug), hm=P.headerMode||'standard', stand=P.standfirst||'';
    const cols=footerCols(); if(footer&&cols.indexOf(footer)<0) cols.push(footer);
    const addrIn=inp(addr,v=>{ addr=slugify(v); addrHint.textContent=addr!==slug?'Changing it adds a redirect from /'+slug+'.':''; },'page-address'); const addrHint=h('div',{class:'pe-hint'});
    if(!custom){ addrIn.disabled=true; addrHint.textContent='Template pages keep their address.'; }
    const standRow=row('Standfirst',inp(stand,v=>{ stand=v; },'One short paragraph under the title',true));
    const hmSeg=seg([['standard','Title and standfirst'],['title','Title only'],['none','None']],hm,v=>{ hm=v; $$('button',hmSeg).forEach(b=>b.classList.toggle('on',b.textContent===({standard:'Title and standfirst',title:'Title only',none:'None'})[v])); standRow.hidden=v!=='standard'; });
    standRow.hidden=hm!=='standard';
    const colSel=h('select',{class:'pe-in sm',disabled:!footer},cols.map(c=>h('option',{value:c,selected:c===footer},c)),h('option',{value:'__new',text:'New column…'}));
    colSel.onchange=()=>{ if(colSel.value==='__new'){ const n=prompt('Name the new footer column'); if(n&&n.trim()){ colSel.insertBefore(h('option',{value:n.trim(),text:n.trim()}),colSel.lastChild); colSel.value=n.trim(); } else colSel.value=footer||cols[0]; } footer=colSel.value; };
    const fchk=h('input',{type:'checkbox',checked:!!footer,onchange:e=>{ colSel.disabled=!e.target.checked; footer=e.target.checked?colSel.value:''; }});
    const imgBox=h('div',{class:'pe-imgtop'}); function drawImg(){ imgBox.innerHTML=''; if(seo.image) imgBox.append(thumb(seo.image)); imgBox.append(h('span',{class:'pe-imgn',html:seo.image?'<b>Share image</b><span>Shown when the page is shared</span>':'<b>No share image</b><span>The hero image is used if there is one</span>'}),h('span',{class:'pe-sp'}),h('button',{type:'button',class:'pe-btn sm',text:seo.image?'Replace':'Choose',onclick:()=>media({kind:'image'},r=>{ if(r){ seo.image=r.id; drawImg(); } })}),seo.image?h('button',{type:'button',class:'pe-ib',html:SVG(I.del),onclick:()=>{ seo.image=''; drawImg(); }}):null); } drawImg();
    const dl=h('span',{class:'pe-mute'}); const desc=inp(seo.desc,v=>{ seo.desc=v; dl.textContent=v.length+' / 155 characters'; },'A sentence or two for search results',true); dl.textContent=(seo.desc||'').length+' / 155 characters';
    const body=h('div',{class:'pe-set'},
      h('section',{},h('h4',{text:'Page'}),row('Page name',inp(title,v=>{ title=v; if(custom&&addrIn.dataset.touched!=='1'&&!MSSITE.versions(slug).length){ addr=slugify(v)||slug; addrIn.value=addr; } },'Page name')),
        row('Web address',h('div',{class:'pe-addr'},h('span',{class:'pe-mute',text:'…/Page.html?p='}),addrIn),null),addrHint,
        h('div',{'data-focus':'header'},row('Page header',hmSeg,'“None” lets a Hero banner block be the top of the page.'),standRow)),
      h('section',{},h('h4',{text:'Where it’s linked'}),h('div',{class:'pe-f'},h('label',{class:'pe-chk'},h('input',{type:'checkbox',checked:header,onchange:e=>{ header=e.target.checked; }}),'Store header menu')),
        h('div',{class:'pe-f pe-row2'},h('label',{class:'pe-chk'},fchk,'Footer, under'),colSel),h('p',{class:'pe-hint',text:'Drag pages in the Pages list to change their order in the header and footer.'})),
      h('section',{},h('h4',{text:'Search and sharing'}),row('Search title',inp(seo.title,v=>{ seo.title=v; },(title||'')+' · Mojo Promotions')),row('Search description',desc),dl,row('Share image',imgBox),
        h('div',{class:'pe-f'},sw(seo.noindex,v=>{ seo.noindex=v; },'Hide this page from search engines'))));
    addrIn.addEventListener('input',()=>{ addrIn.dataset.touched='1'; });
    const m=modal('Page settings',body,{foot:[h('span',{class:'pe-sp'}),h('button',{type:'button',class:'pe-btn',text:'Cancel',onclick:()=>m.close()}),h('button',{type:'button',class:'pe-btn pri',text:'Done',onclick:()=>{
      if(!title.trim()){ toast('Give the page a name'); return; }
      let s2=slug; if(custom&&addr&&addr!==slug){ if(MSSITE.all().some(p=>p.slug===addr)){ toast('Another page already uses /'+addr); return; } MSSITE.updateCustom(slug,{slug:addr,title:title.trim()}); s2=addr; if(ED) ED.slug=addr; toast('Address changed. The old one redirects here.'); setTimeout(()=>{ if(ED){ ED.close(); open(addr); } },50); }
      else if(custom) MSSITE.updateCustom(slug,{title:title.trim()});
      P.title=title.trim(); P.headerMode=hm; P.standfirst=stand;
      MSSITE.setMeta(s2,{header,footer:custom?footer:(footer||''),seo,title:P.title});
      if(!custom) builtinFooter(s2,footer);
      m.close(); if(done) done(); }})]});
    if(focus==='header') setTimeout(()=>{ const f=m.box.querySelector('[data-focus="header"]'); if(f){ f.scrollIntoView({block:'center'}); f.classList.add('pe-flash'); } },60); }

  /* ================= history, preview link ================= */
  function history(slug,onRestore){ const V=MSSITE.versions(slug), d=MSSITE.draft(slug), m0=MSSITE.meta(slug);
    const rows=[]; if(d) rows.push(h('div',{class:'pe-hrow'},h('span',{class:'pe-pill dr',text:'Draft'}),h('span',{text:'Edited'+(d.by?' by '+d.by:'')}),h('span',{class:'pe-sp'}),h('span',{class:'pe-mute',text:fmtDT(d.at)}),h('a',{class:'pe-btn sm',href:'Merchsmith Page.html?p='+encodeURIComponent(slug)+'&draft=1',target:'_blank',text:'Preview'})));
    V.forEach((v,i)=>rows.push(h('div',{class:'pe-hrow'},h('span',{class:'pe-pill '+(i===0&&m0.status!=='draft'?'pub':'v'),text:i===0&&m0.status!=='draft'?'Live · v'+v.v:'v'+v.v}),h('span',{text:'Published'+(v.by?' by '+v.by:'')}),h('span',{class:'pe-sp'}),h('span',{class:'pe-mute',text:fmtDT(v.at)}),
      h('a',{class:'pe-btn sm',href:'Merchsmith Page.html?p='+encodeURIComponent(slug)+'&v='+v.v,target:'_blank',text:'View'}),h('button',{type:'button',class:'pe-btn sm',text:'Restore',onclick:()=>{ MSSITE.saveDraft(slug,clone(v.content),who()); m.close(); if(onRestore) onRestore(clone(v.content)); else toast('Version '+v.v+' restored as a draft'); }}))));
    if(!rows.length) rows.push(h('p',{class:'pe-mute',text:MSSITE.isEdited(slug)?'This page was saved before version history started. The next publish starts its history.':'No versions yet: this page shows its default content.'}));
    const m=modal('Version history',h('div',{},h('div',{class:'pe-hist'},rows),h('p',{class:'pe-hint',text:'Restoring makes a new draft from that version. Nothing goes live until you publish.'}))); }
  function previewLink(slug){ const tok=Math.random().toString(36).slice(2,10)+Math.random().toString(36).slice(2,6), until=new Date(Date.now()+7*864e5).toISOString();
    MSSITE.setMeta(slug,{preview:{token:tok,until,by:who()}}); const url=new URL('Merchsmith Page.html?p='+encodeURIComponent(slug)+'&preview='+tok,location.href).href;
    const box=h('input',{class:'pe-in',value:url,readonly:true,onfocus:e=>e.target.select()});
    const m=modal('Preview link',h('div',{},h('p',{text:'Anyone signed in to your platform with this link can see the latest draft of this page until '+fmtD(until)+'. Making a new link stops the old one working.'}),box),{foot:[h('span',{class:'pe-sp'}),h('a',{class:'pe-btn',href:url,target:'_blank',text:'Open'}),h('button',{type:'button',class:'pe-btn pri',text:'Copy link',onclick:()=>{ box.select(); (navigator.clipboard?navigator.clipboard.writeText(url):Promise.reject()).then(()=>toast('Link copied'),()=>{ try{ document.execCommand('copy'); toast('Link copied'); }catch(e){} }); }})]}); }

  /* ================= new page ================= */
  function newPage(cb){ let name='', addr='', touched=false, tpl='case', copyFrom='';
    const nameIn=inp('',v=>{ name=v; if(!touched){ addr=slugify(v); addrIn.value=addr; } check(); },'e.g. Case study: Leeds Rhinos kit');
    const addrIn=inp('',v=>{ touched=true; addr=slugify(v); check(); },'case-study-leeds'); const err=h('div',{class:'pe-err'});
    const mine=MSSITE.storePages().filter(p=>!p.platform&&(p.type==='editorial'||p.type==='custom'));
    const copySel=h('select',{class:'pe-in sm',hidden:true,onchange:e=>{ copyFrom=e.target.value; }},mine.map(p=>h('option',{value:p.slug},p.title))); copyFrom=mine[0]?mine[0].slug:'';
    const grid=h('div',{class:'pe-tpls'},B.TEMPLATES.map(t=>h('button',{type:'button',class:'pe-tpl'+(t.k===tpl?' on':''),'data-k':t.k,onclick:()=>{ tpl=t.k; $$('.pe-tpl',grid).forEach(x=>x.classList.toggle('on',x.dataset.k===tpl)); copySel.hidden=tpl!=='copy'; }},h('i',{class:'pe-tplart pe-ta-'+t.k}),h('b',{text:t.l}),h('span',{text:t.d}))));
    function check(){ err.textContent=addr&&MSSITE.all().some(p=>p.slug===addr)?'Another page already uses this address.':''; }
    const m=modal('New page',h('div',{},h('div',{class:'pe-row2 top'},row('Page name',nameIn),row('Web address',h('div',{class:'pe-addr'},h('span',{class:'pe-mute',text:'…/Page.html?p='}),addrIn))),err,h('div',{class:'pe-lab',text:'Start from'}),grid,copySel),{wide:true,foot:[h('span',{class:'pe-sp'}),h('button',{type:'button',class:'pe-btn',text:'Cancel',onclick:()=>m.close()}),h('button',{type:'button',class:'pe-btn pri',text:'Create draft',onclick:()=>{
      if(!name.trim()){ toast('Give the page a name'); nameIn.focus(); return; } if(!addr){ addr=slugify(name); } check(); if(err.textContent) return;
      const t=B.TEMPLATES.find(x=>x.k===tpl); let content;
      if(t.copy){ const src=MSSITE.page(copyFrom); const dd=MSSITE.draft(copyFrom); const c=Object.assign({},src,dd?dd.content:{}); content={standfirst:c.standfirst||'',headerMode:c.headerMode||'standard',blocks:Array.isArray(c.blocks)?clone(c.blocks):B.convert(c)}; content.blocks.forEach(b=>b.id=B.uid('b')); }
      else content={standfirst:t.header==='standard'?'One short paragraph that sums up the page.':'',headerMode:t.header,blocks:t.make()};
      MSSITE.createPage({slug:addr,title:name.trim(),by:who()}); MSSITE.saveDraft(addr,content,who()); m.close(); if(cb) cb(addr); open(addr); }})]});
    setTimeout(()=>nameIn.focus(),40); }

  /* ================= pages list ================= */
  const TYPEL={editorial:'Editorial',custom:'Your page',legal:'Legal',faq:'FAQ',contact:'Contact',scoring:'Evermerch'};
  let LST=null;
  function list(host,opts){ LST={host,opts:opts||{}}; ED_onClose=()=>drawList(); drawList();
    // deep link: #tab=pages&p=<slug>
    const dp=(location.hash.match(/[#&]p=([^&]+)/)||[])[1]; if(dp){ const s=MSSITE.redirect(decodeURIComponent(dp)); setTimeout(()=>edit(s),300); } }
  let filter='all';
  function stat(p){ const m=MSSITE.meta(p.slug), d=MSSITE.draft(p.slug);
    if(p.platform) return ['ms','Managed by Merchsmith'];
    if(m.approval) return ['appr','Awaiting approval'];
    if(m.publishAt) return ['sch','Goes live '+fmtDT(m.publishAt)];
    if(m.status==='draft') return ['dr',MSSITE.versions(p.slug).length?'Unpublished':'Draft'];
    if(d) return ['dr','Unpublished changes'];
    const v=m.version||MSSITE.versions(p.slug).length; return ['pub','Published'+(v?' · v'+v:'')]; }
  function shownIn(p){ if(p.platform) return 'Footer'; const m=MSSITE.meta(p.slug); const f=MSSITE.isCustom(p.slug)?m.footer:builtinFooterCol(p.slug); const a=[]; if(m.header) a.push('Header'); if(f) a.push('Footer · '+f); return a.join(' · ')||'Not linked'; }
  function drawList(){ if(!LST) return; const host=LST.host; const P=MSSITE.storePages(); host.innerHTML='';
    const S=P.map(p=>({p,s:stat(p)}));
    const counts={all:S.length,draft:S.filter(x=>x.s[0]==='dr'||x.s[0]==='sch').length,pub:S.filter(x=>x.s[0]==='pub').length,appr:S.filter(x=>x.s[0]==='appr').length};
    const tabs=h('div',{class:'pe-seg'},[['all','All'],['draft','Drafts'],['pub','Published']].concat(counts.appr?[['appr','Awaiting approval']]:[]).map(([k,l])=>h('button',{type:'button',class:filter===k?'on':'',text:l+' '+counts[k],onclick:()=>{ filter=k; drawList(); }})));
    host.append(h('div',{class:'pe-lhd'},tabs,h('span',{class:'pe-sp'}),h('button',{type:'button',class:'pe-btn pri',html:SVG(I.plus)+'New page',onclick:()=>newPage(()=>drawList())})));
    if(!canPublish()) host.append(h('p',{class:'pe-hint blk',text:'You can edit pages and save drafts. Only admins can publish them: use “Submit for approval” when a page is ready.'}));
    const tbl=h('div',{class:'pe-ltbl'}); tbl.append(h('div',{class:'pe-lrow hd'},h('span',{text:'Page'}),h('span',{text:'Type'}),h('span',{text:'Status'}),h('span',{text:'Shown in'}),h('span')));
    S.filter(x=>filter==='all'||(filter==='draft'?(x.s[0]==='dr'||x.s[0]==='sch'):filter==='pub'?x.s[0]==='pub':x.s[0]==='appr')).forEach(({p,s})=>{
      const custom=MSSITE.isCustom(p.slug), blocksy=p.type==='editorial'||p.type==='custom';
      const more=h('button',{type:'button',class:'pe-ib',title:'More',html:SVG(I.more),onclick:e=>menu(e.currentTarget,p)});
      tbl.append(h('div',{class:'pe-lrow','data-key':p.slug},
        h('span',{class:'pe-lpg'},p.platform?h('span',{class:'pe-dh off'}):h('span',{class:'pe-dh','data-drag':'',title:'Drag to change the order in the header and footer',html:SVG(I.drag)}),h('b',{text:p.title}),h('em',{text:'?p='+p.slug})),
        h('span',{text:TYPEL[p.type]||p.type}),h('span',{},h('span',{class:'pe-pill '+s[0],text:s[1]})),h('span',{class:'pe-mute',text:shownIn(p)}),
        h('span',{class:'pe-lact'},p.platform?h('a',{class:'pe-btn sm',href:MSSITE.url(p.slug),text:'View'}):h('button',{type:'button',class:'pe-btn sm',text:'Edit',onclick:()=>edit(p.slug)}),p.platform?null:more))); });
    host.append(tbl);
    sortable(tbl,'.pe-lrow:not(.hd)',keys=>{ const all=MSSITE.storePages().map(p=>p.slug); const vis=keys; const rest=all.filter(s=>vis.indexOf(s)<0); vis.concat(rest).forEach((s,i)=>MSSITE.setMeta(s,{order:i})); try{ MSChrome.buildFooter(); }catch(e){} drawList(); toast('Order saved'); }); }
  function menu(anchor,p){ const custom=MSSITE.isCustom(p.slug), blocksy=p.type==='editorial'||p.type==='custom', m=MSSITE.meta(p.slug), admin=canPublish();
    const it=(l,fn,cls)=>h('button',{type:'button',class:cls||'',text:l,onclick:()=>{ close(); fn(); }});
    const pop=h('div',{class:'pe-pop pe-menu'},
      it('View live page',()=>window.open(MSSITE.url(p.slug),'_blank')),
      MSSITE.draft(p.slug)?it('Preview the draft',()=>window.open(MSSITE.url(p.slug)+'&draft=1','_blank')):null,
      blocksy?it('Duplicate',()=>{ const src=MSSITE.page(p.slug), dd=MSSITE.draft(p.slug); const c=Object.assign({},src,dd?dd.content:{}); let s=slugify(p.title+' copy'), n=2; while(MSSITE.all().some(x=>x.slug===s)){ s=slugify(p.title+' copy '+n); n++; }
        const content={standfirst:c.standfirst||'',headerMode:c.headerMode||'standard',blocks:(Array.isArray(c.blocks)?clone(c.blocks):B.convert(c)).map(b=>Object.assign(b,{id:B.uid('b')}))}; MSSITE.createPage({slug:s,title:p.title+' (copy)',by:who()}); MSSITE.saveDraft(s,content,who()); drawList(); toast('Duplicated as a draft'); }):null,
      it('Copy preview link',()=>previewLink(p.slug)),
      it('Version history',()=>history(p.slug,()=>drawList())),
      admin&&m.status!=='draft'?it('Unpublish',()=>{ if(!confirm('Unpublish “'+p.title+'”? Customers won’t be able to open it, and its header and footer links are hidden.')) return; MSSITE.unpublish(p.slug); try{ MSChrome.buildFooter(); }catch(e){} drawList(); toast('Unpublished'); }):null,
      admin&&m.status==='draft'&&MSSITE.versions(p.slug).length?it('Publish the last version again',()=>{ MSSITE.setMeta(p.slug,{status:'published'}); try{ MSChrome.buildFooter(); }catch(e){} drawList(); toast('Published'); }):null,
      custom?it('Delete page',()=>{ if(!confirm('Delete “'+p.title+'” and all its versions? This can’t be undone.')) return; MSSITE.removePage(p.slug); try{ MSChrome.buildFooter(); }catch(e){} drawList(); toast('Page deleted'); },'danger')
        :it('Revert to default',()=>{ if(!confirm('Revert “'+p.title+'” to its default content? Your published wording and drafts are removed; earlier versions stay in history.')) return; MSSITE.resetPage(p.slug); MSSITE.clearDraft(p.slug); MSSITE.setMeta(p.slug,{approval:null,publishAt:null}); drawList(); toast('Reverted to default'); },'danger'));
    popAt(pop,anchor); }
  function edit(slug){ const p=MSSITE.page(slug); if(!p||p.platform) return; if(p.type==='editorial'||p.type==='custom') open(slug); else if(LST&&LST.opts.openStructured) LST.opts.openStructured(slug); }

  /* ================= blocks below a structured page (legal, FAQ, contact) ================= */
  function miniBlocks(host,arr,opt){ opt=opt||{}; const types=opt.types||['text','image','map','team','cards','downloads','video','form','cta']; let sel=null, tab='content';
    function draw(){ host.innerHTML=''; const ul=h('div',{class:'pe-blist mini'});
      arr.forEach((b,i)=>{ const d=T[b.type]; const on=sel===b.id;
        const card=h('div',{class:'pe-blk'+(on?' on':''),'data-key':b.id},h('div',{class:'pe-bh',onclick:e=>{ if(e.target.closest('[data-drag],button')) return; sel=on?null:b.id; draw(); }},h('span',{class:'pe-dh','data-drag':'',html:SVG(I.drag)}),h('span',{class:'pe-bico',html:SVG(d.icon)}),h('span',{class:'pe-bk',text:d.label}),h('span',{class:'pe-sp'}),
          h('button',{type:'button',class:'pe-ib',title:'Delete',html:SVG(I.del),onclick:e=>{ e.stopPropagation(); arr.splice(i,1); opt.onChange&&opt.onChange(); draw(); }})));
        if(on){ const ctx={change:()=>opt.onChange&&opt.onChange(),anchors:()=>[],openItem:{},replay:()=>{},type:b.type}; const tabs=h('div',{class:'pe-tabs'},[['content','Content'],['style','Style']].map(([k,l])=>h('button',{type:'button',class:tab===k?'on':'',text:l,onclick:()=>{ tab=k; draw(); }})));
          card.append(tabs,h('div',{class:'pe-bb'},tab==='content'?fields(d.fields||[],b.c,ctx,draw):styleTab(b,ctx,draw))); }
        ul.append(card); });
      const add=h('div',{class:'pe-minis'},h('span',{class:'pe-mute',text:'Add below this page:'}),types.map(k=>h('button',{type:'button',class:'pe-btn sm',html:SVG(T[k].icon)+esc(T[k].label),onclick:()=>{ const nb=B.newBlock(k); arr.push(nb); sel=nb.id; opt.onChange&&opt.onChange(); draw(); }})));
      sortable(ul,'.pe-blk',keys=>{ const nl=keys.map(k=>arr.find(b=>b.id===k)); arr.splice(0,arr.length,...nl); opt.onChange&&opt.onChange(); draw(); });
      host.append(ul,add); }
    draw(); return {redraw:draw}; }

  window.MSRTE=MSRTE;
  window.MSPGED={list,open,edit,newPage,media,sortable,canPublish,who,miniBlocks,history,previewLink,settings,redraw:()=>drawList(),fmtDT,ago};
})();
