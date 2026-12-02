/* ============================================================
   sus-score.js — Evermerch sustainability scoring + panel (prototype, Nov 2026)
   Implements the "Evermerch Sustainability Scoring — Developer handover" v1.0:
     five pillars scored 0–5 against fixed anchors · weighted points = score/5 × weight ·
     overall 0–100 (unrounded internally, shown rounded) · a missing pillar = "Data NA", 0, weight kept ·
     evidence tier C can't lift a pillar above 2 · certifications/initiatives listed but never scored ·
     completeness (Complete / Partial / Insufficient) kept separate from the score.
   Rules  (Platform Admin › Sustainability › Scoring rules)  localStorage 'ms-sus-rules'
   Design (Platform Admin default)                           localStorage 'ms-sus-design'
   Distributor (show scores + colourway)                     localStorage 'ms-sus-dist'
   window.MSSUS: score(p) · ten(p) · panelHTML(p,opts{open,compact,forWho,theme}) · tagHTML(p) · rules()/setRules()/resetRules()
                 design()/setDesign() · dist()/setDist() · theme(forWho) · THEMES · PILLARS · labelFor(n) · data(p)
                 certLib()/setCertLib() · certLogo(id)/setCertLogo(id,v) · matchCert(text) · LOGO · SYMBOL
   The panel opens minimised (title, score and Evermerch logo); the chevron or title expands it.
   Certifications: product ones come from the product data, manufacturer ones from the supplier
   (MSSUSDATA.supplierCerts). Text is matched to the logo library ('ms-sus-certlib' / 'ms-sus-certlogos').
   Also replaces every product's old 0–10 "sustainability" number with this score ÷ 10,
   so the Store's Eco filter, Eco picks sort and leaf badges agree with the panel.
   ============================================================ */
window.MSSUS=window.MSSUS||(function(){
  const esc=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const J=(k,d)=>{ try{ const v=JSON.parse(localStorage.getItem(k)||'null'); return v==null?d:v; }catch(e){ return d; } };
  const put=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} try{ window.dispatchEvent(new CustomEvent('ms-sus-change')); }catch(e){} };

  const PILLARS=[
    {k:'origin',   t:'Origin (EPI)'},
    {k:'materials',t:'Raw Materials'},
    {k:'longevity',t:'Longevity'},
    {k:'packaging',t:'Packaging'},
    {k:'endOfLife',t:'End of Life'}];

  // Prototype EPI values — load the official EPI edition before go-live (handover §11).
  const EPI_PROTO={'Denmark':77.9,'Estonia':75.3,'Luxembourg':75.1,'Germany':74.5,'Finland':73.4,'United Kingdom':72.7,'Sweden':70.4,'Norway':69.9,'Austria':68.9,'Switzerland':67.8,
    'France':67.1,'Netherlands':66.5,'Belgium':65.2,'Spain':64.4,'Portugal':59.7,'Italy':57.7,'Poland':55.4,'United States':57.2,'Japan':56.1,'Taiwan':49.7,
    'Turkey':41.2,'Mexico':45.5,'China':35.4,'Indonesia':33.8,'Cambodia':32.1,'Vietnam':24.5,'India':27.6,'Pakistan':25.5,'Bangladesh':23.1};

  const DEFAULT_RULES={ version:'1.0', epiEdition:'EPI 2024 (prototype values)', updated:'2026-11-17',
    weights:{origin:15,materials:25,longevity:20,packaging:15,endOfLife:25},
    labels:[[80,'Excellent'],[60,'Good'],[40,'Fair'],[20,'Limited'],[0,'Poor']],
    epiBands:{high:60,mid:45,low:30},            // EPI ≥ high → high · ≥ mid → mid · ≥ low → low · else very low
    materials:{t5:75,t4:50,t3:25},               // % recycled + renewable content
    longevity:{life5:5,warranty5:2,life4:3,life3:1},
    packaging:{recycled5:50},
    tierCCap:2,                                  // tier C evidence alone can't score above this
    completeness:{complete:5,partial:3},         // pillars with data
    epi:EPI_PROTO };
  const clone=o=>JSON.parse(JSON.stringify(o));
  function rules(){ const r=J('ms-sus-rules',null); if(!r) return clone(DEFAULT_RULES);
    const d=clone(DEFAULT_RULES); return Object.assign(d,r,{weights:Object.assign(d.weights,r.weights||{}),epiBands:Object.assign(d.epiBands,r.epiBands||{}),materials:Object.assign(d.materials,r.materials||{}),
      longevity:Object.assign(d.longevity,r.longevity||{}),packaging:Object.assign(d.packaging,r.packaging||{}),completeness:Object.assign(d.completeness,r.completeness||{}),epi:Object.assign({},r.epi||d.epi)}); }
  const setRules=r=>{ put('ms-sus-rules',r); recalc(); };
  const resetRules=()=>{ try{ localStorage.removeItem('ms-sus-rules'); }catch(e){} recalc(); try{ window.dispatchEvent(new CustomEvent('ms-sus-change')); }catch(e){} };

  const data=p=>window.MSSUSDATA?MSSUSDATA.get(p.id,p):{};
  let CAPPED=false;
  const cap=(s,ev,R)=>{ if(ev==='C'&&s>R.tierCCap){ CAPPED=true; return R.tierCCap; } return s; };
  const pct=n=>Math.round(n)+'%';
  const yrs=n=>n<1?Math.round(n*12)+' months':(n===1?'1 year':(+n.toFixed(1))+' years');

  // ---- the five pillar rules → {score 0–5|0 with na, reason, fact} ----
  const RULES={
    origin(d,R){ if(!d||!d.country) return {na:true,reason:'Manufacturing country not supplied.'};
      const v=R.epi[d.country]; if(v==null) return {score:0,reason:d.country+' is not in the '+R.epiEdition+' table, so origin can’t be banded.',fact:'Manufactured in '+d.country+'.'};
      const B=R.epiBands, band=v>=B.high?'high':v>=B.mid?'mid':v>=B.low?'low':'very low';
      let s=band==='high'?(d.factory&&d.evidence==='A'?5:4):band==='mid'?(d.factory?4:3):band==='low'?(d.factory?3:2):(d.factory?2:1);
      s=cap(s,d.evidence,R);
      return {score:s,fact:'This item is manufactured in '+d.country+'.',reason:d.country+' has '+(band==='very low'?'a very low':'a '+band)+' EPI standing ('+v+')'+(d.factory?', with the factory named':', factory not named')+'.'}; },
    materials(d,R){ if(!d||!d.composition) return {na:true,reason:'Material composition not supplied.'};
      const pref=Math.min(100,(d.recycledPct||0)+(d.renewablePct||0)), T=R.materials; let s;
      if(d.chemistryConcern) s=1;
      else if(pref>=T.t5&&d.evidence==='A'&&d.traceable) s=5;
      else if(pref>=T.t4&&d.evidence!=='C') s=4;
      else if(pref>=T.t3) s=3; else s=2;
      s=cap(s,d.evidence,R);
      const bits=[]; if(d.recycledPct) bits.push(pct(d.recycledPct)+' recycled'); if(d.renewablePct) bits.push(pct(d.renewablePct)+' renewable');
      return {score:s,fact:'Made from '+d.composition+'.',reason:(bits.length?bits.join(' + '):'No recycled or renewable content')+(d.traceable?', traceable':'')+(d.chemistryConcern?'; chemistry concern recorded':'')+'.'}; },
    longevity(d,R){ if(!d||d.lifeYears==null) return {na:true,reason:'Expected life not supplied.'};
      const L=R.longevity; let s;
      if(d.disposable) s=1;
      else if(d.lifeYears>=L.life5&&(d.warrantyYears||0)>=L.warranty5&&d.repairable) s=5;
      else if(d.lifeYears>=L.life4) s=4;
      else if(d.lifeYears>=L.life3) s=3; else s=2;
      s=cap(s,d.evidence,R);
      return {score:s,fact:'Expected life about '+yrs(d.lifeYears)+(d.warrantyYears?', '+d.warrantyYears+'-year warranty':', no warranty')+(d.repairable?', repairable':'')+'.',reason:d.disposable?'Disposable by design.':''}; },
    packaging(d,R){ if(!d||!d.materials) return {na:true,reason:'Packaging not supplied.'};
      let s; if(d.hardToRecycle) s=1;
      else if(d.plasticFree&&d.recyclable&&d.minimal&&(d.recycledPct||0)>=R.packaging.recycled5) s=5;
      else if(d.recyclable&&(d.plasticFree||(d.recycledPct||0)>=R.packaging.recycled5)) s=4;
      else if(d.recyclable) s=3; else s=2;
      s=cap(s,d.evidence,R);
      return {score:s,fact:d.materials+(d.recycledPct?' ('+pct(d.recycledPct)+' recycled)':'')+'.',reason:[d.plasticFree?'plastic-free':'contains plastic',d.recyclable?'recyclable':'not widely recyclable',d.minimal?'minimal':''].filter(Boolean).join(', ')+'.'}; },
    endOfLife(d,R){ if(!d||!d.route) return {na:true,reason:'End-of-life route not supplied.'};
      let s; const r=d.route;
      if(r==='takeback') s=d.separable?5:4;
      else if(r==='kerbside') s=d.separable&&d.guidance?4:3;
      else if(r==='specialist') s=d.guidance?3:2;
      else s=1;
      s=cap(s,d.evidence,R);
      const lbl={takeback:'Take-back or reuse route',kerbside:'Recyclable through common collection',specialist:'Needs a specialist recycling route',general:'Likely ends in general waste'}[r]||r;
      return {score:s,fact:d.text||lbl+'.',reason:lbl+(d.separable?', parts separate easily':'')+'.'}; }
  };

  function labelFor(n,R){ R=R||rules(); const L=R.labels.slice().sort((a,b)=>b[0]-a[0]); return (L.find(x=>n>=x[0])||L[L.length-1])[1]; }
  const memo=new Map(); let memoKey='';
  function score(p){ const R=rules(), k=JSON.stringify(R); if(k!==memoKey){ memo.clear(); memoKey=k; } if(memo.has(p.id)) return memo.get(p.id);
    const D=data(p); let total=0, known=0;
    const pillars=PILLARS.map(P=>{ const w=+R.weights[P.k]||0; CAPPED=false; const res=RULES[P.k](D[P.k],R), sc=res.na?0:res.score, pts=sc/5*w;
      if(CAPPED) res.reason=((res.reason||'')+' Capped at '+R.tierCCap+'/5: based on an unsupported claim (evidence tier C).').trim(); total+=pts; if(!res.na) known++;
      return {k:P.k,t:P.t,weight:w,score:sc,na:!!res.na,points:pts,fact:res.fact||'',reason:res.reason||'',evidence:(D[P.k]&&D[P.k].evidence)||''}; });
    const C=R.completeness, completeness=known>=C.complete?'Complete':known>=C.partial?'Partial':'Insufficient';
    const out={id:p.id,total,shown:Math.round(total),label:labelFor(Math.round(total),R),pillars,completeness,known,
      certs:D.certifications||[],initiatives:D.initiatives||[],extra:D.extra||'',generated:!!D._generated,rubric:R.version,epiEdition:R.epiEdition};
    out.summary=summary(out); memo.set(p.id,out); return out; }
  const ten=p=>Math.round(score(p).total/10);
  function summary(s){ const k=s.pillars.filter(x=>!x.na).sort((a,b)=>b.score-a.score), na=s.pillars.filter(x=>x.na), weak=k.filter(x=>x.score<=2);
    const t=[`Rated ${s.label} (${s.shown}/100) on the information supplied.`];
    if(k.length&&k[0].score>=4) t.push('Its relative strengths are '+k.filter(x=>x.score>=4).slice(0,2).map(x=>x.t.replace(' (EPI)','').toLowerCase()).join(' and ')+'.');
    if(weak.length||na.length) t.push('The main '+(weak.length?'limitation'+(weak.length>1?'s are ':' is ')+weak.slice(0,2).map(x=>x.t.replace(' (EPI)','').toLowerCase()).join(' and '):'gap is')+(na.length?(weak.length?', and ':' ')+'missing data for '+na.map(x=>x.t.replace(' (EPI)','').toLowerCase()).join(', '):'')+'.');
    if(na.length) t.push('Supplying that data would most improve the assessment.');
    return t.slice(0,4).join(' '); }

  // ---- design: colourways ----
  const THEMES={
    slate:  {name:'Evermerch slate',bg:'#527489',text:'#ffffff',muted:'rgba(255,255,255,.82)',rule:'rgba(255,255,255,.75)',bars:['#93c47d','#ea9aa6','#4fb3a1','#e6c27a','#f4a596']},
    forest: {name:'Forest',bg:'#2f4b3d',text:'#ffffff',muted:'rgba(255,255,255,.8)',rule:'rgba(255,255,255,.7)',bars:['#a7d08c','#f2b8a0','#7cc6b8','#f1d58a','#e6a3b4']},
    linen:  {name:'Linen (light)',bg:'#f4efe6',text:'#2a2f36',muted:'#4f5560',rule:'#b9b1a3',bars:['#6f9e5c','#d07c8a','#3f8f84','#c49a3c','#d9826f']},
    midnight:{name:'Midnight',bg:'#1f2340',text:'#ffffff',muted:'rgba(255,255,255,.78)',rule:'rgba(255,255,255,.55)',bars:['#8fd19e','#f49cb0','#6cc4d6','#f3cf7a','#c6a8f0']},
    white:  {name:'White',bg:'#ffffff',text:'#1f2a37',muted:'#4b5563',rule:'#cfd5dd',bars:['#5aa36a','#e07a8c','#2f9c8d','#d9a441','#e3846f']}};
  const DEFAULT_DESIGN={theme:'slate',custom:null,showLogo:true};
  const design=()=>Object.assign({},DEFAULT_DESIGN,J('ms-sus-design',{}));
  const setDesign=d=>put('ms-sus-design',d);
  const DEFAULT_DIST={show:true,theme:'default',custom:null,showBadges:true};
  const dist=()=>Object.assign({},DEFAULT_DIST,J('ms-sus-dist',{}));
  const setDist=d=>put('ms-sus-dist',d);
  function resolve(key,custom){ if(key==='custom'&&custom) return Object.assign({},THEMES.slate,custom,{name:'Custom'}); return THEMES[key]||THEMES.slate; }
  // the colourway in force: admin default, unless the distributor has chosen their own
  function theme(forWho){ const D=design(), base=resolve(D.theme,D.custom); if(forWho==='admin') return base;
    const d=dist(); return d.theme==='default'?base:resolve(d.theme,d.custom); }

  // ---- certification logo library (Platform Admin › Sustainability › Certifications) ----
  const CERT_LIB_DEFAULT=[
    {id:'fsc-recycled',name:'FSC Recycled',match:['fsc recycled'],kind:'product'},
    {id:'fsc',name:'FSC',match:['fsc','forest stewardship council'],kind:'product'},
    {id:'grs',name:'Global Recycled Standard (GRS)',match:['grs','global recycled standard'],kind:'product'},
    {id:'rcs',name:'Recycled Claim Standard (RCS)',match:['rcs','recycled claim standard'],kind:'product'},
    {id:'gots',name:'GOTS',match:['gots','global organic textile standard'],kind:'product'},
    {id:'oekotex',name:'OEKO-TEX Standard 100',match:['oeko-tex','oekotex','standard 100'],kind:'product'},
    {id:'fairtrade',name:'Fairtrade',match:['fairtrade','fair trade'],kind:'product'},
    {id:'c2c',name:'Cradle to Cradle',match:['cradle to cradle','c2c'],kind:'product'},
    {id:'fairwear',name:'Fair Wear',match:['fair wear','fairwear'],kind:'manufacturer'},
    {id:'bcorp',name:'B Corp',match:['b corp','bcorp','b corporation','certified b corporation'],kind:'manufacturer'},
    {id:'iso14001',name:'ISO 14001',match:['iso 14001','iso14001'],kind:'manufacturer'},
    {id:'sedex',name:'Sedex SMETA',match:['sedex','smeta'],kind:'manufacturer'}];
  const certLib=()=>J('ms-sus-certlib',null)||clone(CERT_LIB_DEFAULT);
  const setCertLib=l=>put('ms-sus-certlib',l);
  const LOGOS=()=>J('ms-sus-certlogos',{});
  const certLogo=id=>LOGOS()[id]||null;                       // {img, tone:'original'|'white'|'black'}
  function setCertLogo(id,v){ const o=LOGOS(); if(v) o[id]=v; else delete o[id]; put('ms-sus-certlogos',o); }
  const norm=s=>' '+String(s||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()+' ';
  // text → library entry: the longest alias found wins (so "FSC Recycled" beats "FSC")
  function matchCert(text){ const t=norm(text); let best=null, len=0;
    certLib().forEach(c=>[c.name].concat(c.match||[]).forEach(a=>{ const n=norm(a); if(n.trim()&&t.includes(n)&&n.length>len){ best=c; len=n.length; } })); return best; }
  const isLight=hex=>{ const m=String(hex||'').match(/^#?([0-9a-f]{6})$/i); if(!m) return false; const v=parseInt(m[1],16); return ((v>>16)*.299+((v>>8)&255)*.587+(v&255)*.114)/255>.6; };
  const toneCss=(tone,light)=>{ if(tone==='white'&&light) tone='black'; return tone==='black'?'filter:brightness(0)':tone==='white'?'filter:brightness(0) invert(1)':''; };

  // ---- the panel ----
  // Evermerch artwork, traced from the supplied PNGs (assets/evermerch-logo.svg, assets/evermerch-symbol.svg) so it takes any colour
  const WM_D='M119.3 303.6C123.4 301.9 126.5 298.5 128.5 293.6C130.0 290.1 130.0 288.6 128.6 276.1C127.7 268.6 126.8 261.3 126.5 259.8L126.0 257.0L153.3 257.0C182.6 257.0 187.2 256.4 194.9 251.6C206.8 244.1 213.6 228.9 211.2 215.2C210.1 209.0 146.8 50.0 142.4 42.3C136.5 32.1 125.3 26.0 112.5 26.0C99.7 26.0 88.5 32.1 82.6 42.3C81.3 44.6 65.2 83.6 46.9 129.0L13.6 211.5L13.6 220.5C13.5 228.3 13.9 230.3 16.3 235.5C20.9 245.5 28.8 252.4 39.0 255.4C43.3 256.7 49.7 257.0 71.7 257.0L98.9 257.0L98.5 259.8C98.2 261.3 97.3 268.7 96.5 276.2C95.0 288.6 95.0 290.2 96.5 293.7C100.5 303.3 110.2 307.5 119.3 303.6ZM418.2 232.7C424.1 220.1 429.0 209.6 429.0 209.4C429.0 208.5 419.5 203.0 417.9 203.0C417.0 203.0 414.7 205.6 412.6 209.0C407.7 216.9 399.2 226.0 393.0 230.0C384.6 235.4 377.3 237.1 360.5 237.7C346.7 238.2 345.0 238.1 340.7 236.2C336.9 234.5 335.5 233.2 334.0 229.8C332.2 225.9 332.0 223.1 332.0 200.1L332.0 174.7L344.8 175.3C363.1 176.1 368.4 178.9 369.8 188.6L370.5 193.5L376.5 193.5L382.5 193.5L382.8 166.7L383.0 139.9L376.8 140.2L370.5 140.5L369.8 145.4C369.4 148.3 368.2 151.2 366.8 152.7C362.7 157.2 359.2 158.0 344.0 158.0L330.0 158.0L330.0 133.4L330.0 108.9L354.2 109.2C377.2 109.5 378.7 109.6 383.2 111.8C388.8 114.6 395.2 120.7 398.7 126.7C400.1 129.1 401.9 131.0 402.8 131.0C405.2 131.0 414.9 125.7 415.5 124.1C415.8 123.4 411.9 115.6 406.8 106.9C399.3 94.0 397.1 91.0 395.3 91.0C394.1 91.0 392.8 91.5 392.5 92.0C392.1 92.6 372.5 93.0 337.0 93.0C306.9 93.0 281.5 93.3 280.6 93.6C279.4 94.1 279.0 95.7 279.0 100.0L279.0 105.9L283.4 106.5C289.4 107.4 293.3 110.0 295.6 114.6C297.4 118.3 297.5 121.3 297.5 173.0C297.5 225.5 297.4 227.6 295.5 231.4C292.9 236.5 289.2 239.2 283.8 239.9L279.5 240.5L279.5 246.5L279.5 252.5L340.6 252.8C394.2 253.0 401.9 253.2 403.0 254.6C403.7 255.4 405.0 256.0 405.8 255.8C406.7 255.6 411.8 246.1 418.2 232.7ZM625.6 253.6C633.5 251.5 640.6 247.2 646.1 241.2C651.6 235.1 655.4 228.5 654.6 226.4C654.0 224.9 648.2 221.0 646.5 221.0C645.9 221.0 642.5 223.9 638.8 227.4C633.1 233.0 631.2 234.2 625.1 236.1C614.7 239.2 605.6 237.4 596.3 230.3C592.7 227.5 584.7 216.3 585.4 215.1C585.7 214.8 599.9 208.4 617.0 201.0L648.2 187.5L647.7 181.4C646.8 169.1 636.3 154.7 623.7 148.6C605.7 139.8 580.1 144.9 566.9 159.9C559.1 168.7 555.2 179.2 554.4 194.0C552.6 223.0 569.3 247.3 595.3 253.6C602.3 255.3 619.3 255.3 625.6 253.6ZM1071.1 253.0C1082.0 249.7 1090.3 242.8 1096.9 231.7C1098.2 229.6 1098.9 227.3 1098.6 226.5C1098.3 225.7 1096.0 224.0 1093.5 222.8L1089.0 220.6L1084.6 225.6C1069.1 243.3 1044.9 241.0 1031.8 220.7C1030.0 217.9 1029.1 215.5 1029.6 215.0C1030.1 214.5 1044.2 208.1 1061.0 200.7L1091.5 187.4L1091.4 181.7C1091.1 170.1 1080.7 155.4 1068.4 149.2C1058.0 144.0 1048.8 142.9 1036.7 145.5C1026.9 147.5 1019.8 151.1 1013.5 157.1C1003.0 167.0 998.0 180.2 998.0 197.9C998.0 215.2 1003.0 228.1 1013.9 239.1C1025.1 250.3 1036.6 254.8 1054.1 254.9C1062.1 255.0 1066.4 254.5 1071.1 253.0ZM1285.0 254.0C1293.5 252.6 1304.4 247.3 1310.1 241.5C1315.3 236.4 1320.3 227.9 1319.5 225.9C1318.8 224.1 1312.5 220.0 1310.6 220.0C1309.8 220.0 1306.8 222.5 1303.9 225.5C1296.7 233.1 1289.9 236.3 1280.7 236.4C1267.1 236.4 1258.4 229.2 1253.9 214.1C1251.0 204.4 1250.7 187.5 1253.3 178.9C1256.9 166.8 1265.2 160.2 1275.3 161.3C1285.4 162.5 1290.0 167.9 1290.0 178.4L1290.0 184.2L1293.2 183.6C1295.0 183.2 1301.8 181.6 1308.2 179.8L1320.0 176.7L1320.0 173.5C1320.0 168.8 1314.5 158.6 1309.8 154.6C1295.1 141.9 1268.0 140.7 1249.1 151.7C1242.1 155.8 1233.9 164.7 1230.2 172.4C1216.3 201.0 1226.9 236.5 1253.2 249.4C1264.0 254.8 1272.3 256.0 1285.0 254.0ZM492.7 251.9C493.3 251.3 502.5 231.9 513.1 208.8C524.3 184.6 533.7 165.4 535.5 163.3C537.9 160.5 539.4 159.7 543.3 159.3L548.0 158.7L548.0 152.9L548.0 147.0L525.8 147.2L503.5 147.5L503.5 153.0L503.5 158.5L508.4 159.2C517.9 160.5 517.7 161.5 501.7 198.4L492.2 220.3L490.2 216.4C483.9 204.1 469.9 173.4 469.0 169.9C467.2 163.4 468.2 161.3 473.8 159.7L478.5 158.3L478.5 152.9L478.5 147.5L451.6 147.2C422.1 146.9 423.0 146.8 423.0 153.0C423.0 157.6 423.8 158.6 428.1 159.4C430.1 159.7 432.5 160.9 433.4 161.9C434.4 163.0 443.9 182.8 454.6 206.1C465.3 229.3 474.7 249.4 475.5 250.7C476.9 252.8 477.8 253.0 484.3 253.0C488.3 253.0 492.1 252.5 492.7 251.9ZM730.8 251.8C732.1 250.5 732.4 243.2 731.2 241.4C730.8 240.8 728.5 240.0 726.1 239.7C720.8 239.0 715.8 234.6 714.1 229.1C713.4 226.7 713.0 216.6 713.0 202.3L713.0 179.4L715.9 174.9C728.2 155.4 748.8 160.2 742.6 181.2C741.7 184.5 741.4 186.8 742.0 187.4C743.6 189.0 766.8 179.3 768.7 176.3C770.9 173.0 771.5 164.6 770.0 159.0C768.4 153.1 762.0 146.8 755.7 145.0C748.1 142.9 737.3 144.1 729.8 147.8C723.2 151.0 714.9 158.4 712.3 163.3C711.5 164.9 710.7 166.0 710.5 165.8C710.2 165.6 711.0 159.9 712.2 153.2C713.4 146.5 714.1 140.8 713.8 140.4C713.5 140.1 711.3 141.0 709.0 142.5C702.8 146.4 690.8 151.0 679.0 154.0L668.5 156.7L668.2 162.4C667.9 167.1 668.2 168.1 669.7 168.6C676.1 170.6 678.2 172.2 680.3 176.8C682.3 181.2 682.5 183.0 682.5 204.0C682.5 225.5 682.4 226.7 680.2 231.2C677.6 236.5 674.5 238.9 669.2 239.7C667.2 240.0 664.9 240.7 664.2 241.3C662.7 242.5 662.6 250.2 664.2 251.8C665.9 253.5 729.1 253.5 730.8 251.8ZM844.8 251.8C846.1 250.5 846.4 244.3 845.4 241.6C845.1 240.7 843.7 240.0 842.3 240.0C838.5 240.0 834.4 237.4 831.8 233.3C829.6 229.6 829.5 228.7 829.2 204.7C828.9 180.9 829.0 179.8 831.0 176.5C837.7 165.6 854.8 159.5 863.6 164.9C869.0 168.2 869.5 171.3 869.5 201.5C869.5 235.4 868.8 238.1 858.9 239.8L854.5 240.6L854.5 246.5L854.5 252.5L886.0 252.5L917.5 252.5L917.5 246.5L917.5 240.5L912.2 239.8C906.0 239.1 902.5 236.4 900.9 231.1C900.3 229.1 899.6 217.8 899.3 205.9C898.7 181.4 898.6 181.9 906.9 172.8C913.6 165.5 920.0 162.6 928.6 163.2C935.6 163.6 938.4 165.4 940.6 170.7C942.6 175.3 942.6 228.6 940.7 233.3C938.8 237.6 936.6 239.3 931.7 239.9L927.5 240.5L927.5 246.5L927.5 252.5L960.0 252.5L992.5 252.5L992.5 246.5L992.5 240.5L987.4 239.9C980.8 239.1 977.6 236.9 974.8 231.2C972.6 226.7 972.5 225.2 972.0 197.5L971.5 168.5L968.7 162.4C965.3 155.1 960.3 149.9 953.5 146.8C949.2 144.8 946.9 144.5 936.4 144.5C924.5 144.5 924.3 144.5 916.6 148.4C911.5 150.9 906.8 154.2 903.0 158.0L897.2 163.8L895.5 160.0C893.2 154.8 887.5 149.6 881.5 146.9C874.1 143.6 859.5 143.1 851.7 145.8C844.0 148.6 837.1 153.8 831.4 161.3L826.7 167.5L827.3 163.5C829.3 150.7 830.3 140.9 829.7 140.4C829.4 140.1 827.7 140.8 826.0 142.0C820.9 145.7 807.3 151.0 795.5 153.9L784.5 156.7L784.2 162.4C783.9 167.1 784.2 168.1 785.7 168.6C792.1 170.6 794.2 172.2 796.3 176.8C798.4 181.2 798.5 183.0 798.5 204.5C798.5 226.5 798.4 227.7 796.2 231.7C793.5 236.8 790.7 238.8 784.9 239.8L780.5 240.5L780.2 245.4C780.0 248.1 780.1 250.9 780.4 251.6C781.1 253.5 842.9 253.7 844.8 251.8ZM1174.5 246.5L1174.5 240.6L1170.2 239.8C1164.5 238.8 1160.6 235.9 1158.4 230.8C1156.8 227.1 1156.5 223.2 1156.2 204.2C1155.9 183.2 1156.0 181.7 1158.0 177.6C1160.8 171.7 1168.8 164.4 1173.8 163.0C1178.6 161.8 1184.1 163.5 1185.9 166.8C1187.3 169.5 1187.3 178.8 1185.9 182.9C1183.8 188.8 1185.7 188.9 1198.7 183.6C1205.2 181.0 1211.3 178.0 1212.2 176.8C1214.8 173.8 1214.7 160.3 1212.0 155.1C1208.0 147.1 1200.1 143.5 1188.2 144.2C1175.5 144.9 1163.8 151.5 1157.1 161.6C1153.4 167.2 1153.4 167.2 1156.1 152.4C1157.2 146.0 1157.9 140.6 1157.7 140.4C1157.4 140.1 1154.4 141.5 1150.9 143.4C1142.0 148.3 1135.2 150.8 1122.5 154.0L1111.5 156.8L1111.5 162.6C1111.5 168.4 1111.5 168.4 1114.8 169.1C1119.4 170.0 1123.6 174.4 1124.9 179.5C1125.5 182.0 1126.0 193.1 1126.0 205.2C1126.0 225.4 1125.9 226.8 1123.8 231.0C1120.9 236.5 1117.3 239.2 1111.8 239.9L1107.5 240.5L1107.2 245.4C1107.0 248.1 1107.1 250.9 1107.4 251.6C1107.9 252.8 1113.6 253.0 1141.2 252.8L1174.5 252.5L1174.5 246.5ZM1396.5 246.5L1396.5 240.6L1392.0 239.8C1386.7 238.9 1383.2 236.5 1380.5 231.9C1378.7 228.8 1378.5 226.4 1378.2 203.0L1377.9 177.4L1381.9 172.9C1387.8 166.2 1396.1 162.7 1405.1 163.2C1417.9 163.9 1419.0 166.8 1419.0 201.3C1419.0 233.3 1417.6 238.4 1408.2 239.9L1404.5 240.5L1404.5 246.5L1404.5 252.5L1436.0 252.5L1467.5 252.5L1467.5 246.5L1467.5 240.6L1463.0 239.8C1457.3 238.8 1454.0 236.4 1451.5 231.4C1449.7 227.9 1449.4 224.8 1448.9 198.5C1448.5 180.1 1447.8 168.0 1447.1 165.5C1443.9 155.1 1437.4 148.7 1427.0 145.6C1420.2 143.6 1407.9 143.5 1401.3 145.5C1394.6 147.5 1385.7 153.5 1381.4 159.0L1378.0 163.3L1378.0 123.1C1378.0 100.0 1377.6 83.0 1377.1 83.0C1376.6 83.0 1373.8 84.6 1370.9 86.6C1363.4 91.6 1355.2 95.6 1343.5 100.1L1333.5 103.9L1333.5 109.6C1333.5 115.4 1333.5 115.4 1337.0 116.3C1342.0 117.5 1344.8 120.6 1346.6 126.6C1347.8 130.9 1348.0 139.4 1347.8 180.1C1347.5 226.4 1347.4 228.6 1345.5 231.9C1342.8 236.5 1339.3 238.9 1334.0 239.8L1329.5 240.5L1329.2 245.4C1328.7 253.6 1326.0 253.1 1363.2 252.8L1396.5 252.5L1396.5 246.5ZM43.9 229.5C40.8 227.8 38.6 223.1 39.2 219.3C40.2 213.5 104.2 56.5 106.6 54.0C109.8 50.7 115.2 50.7 118.4 54.0C120.0 55.6 132.6 85.7 153.5 137.9C189.2 227.0 188.1 223.2 181.9 228.4L178.8 231.0L150.9 231.0C129.1 231.0 123.0 230.7 123.0 229.7C123.0 229.0 120.8 209.1 118.0 185.5C115.3 161.8 113.0 141.8 112.9 141.0C112.9 140.2 112.7 139.9 112.4 140.5C112.0 141.5 102.0 227.3 102.0 229.7C102.0 231.7 47.5 231.5 43.9 229.5ZM581.5 198.1C580.3 192.7 580.6 180.6 582.0 175.6C584.7 165.8 594.5 159.3 602.9 161.8C609.7 163.9 614.5 170.3 615.9 179.2L616.7 184.1L599.9 192.6C590.6 197.2 582.8 201.0 582.6 201.0C582.4 201.0 581.9 199.7 581.5 198.1ZM1025.3 198.2C1024.9 196.7 1024.5 191.7 1024.5 187.0C1024.5 176.5 1026.6 170.5 1032.0 165.6C1042.9 155.7 1057.8 163.4 1059.7 179.8L1060.2 184.5L1043.6 192.8C1034.5 197.3 1026.8 201.0 1026.5 201.0C1026.3 201.0 1025.7 199.8 1025.3 198.2ZM1506.2 108.0C1515.0 105.5 1520.0 94.6 1516.5 85.5C1511.2 71.6 1491.4 70.2 1485.1 83.4C1480.8 92.2 1483.8 102.5 1491.9 106.7C1496.7 109.2 1500.5 109.5 1506.2 108.0ZM1495.8 105.8C1488.3 103.8 1483.8 95.2 1486.0 87.1C1489.2 75.3 1506.7 72.8 1513.0 83.3C1515.6 87.6 1515.6 95.4 1513.0 99.7C1509.8 105.1 1502.6 107.6 1495.8 105.8ZM1497.0 97.5C1497.0 94.7 1497.4 94.0 1498.9 94.0C1500.0 94.0 1501.7 95.5 1503.0 97.5C1504.2 99.4 1505.8 101.0 1506.7 101.0C1507.9 101.0 1507.7 100.3 1506.0 97.5C1503.9 94.2 1503.9 93.8 1505.4 92.1C1507.7 89.6 1507.5 84.3 1505.1 83.0C1504.0 82.5 1501.1 82.0 1498.6 82.0L1494.0 82.0L1494.0 91.5C1494.0 99.3 1494.3 101.0 1495.5 101.0C1496.5 101.0 1497.0 99.9 1497.0 97.5ZM1497.0 88.0C1497.0 84.7 1497.4 84.0 1498.9 84.0C1501.7 84.0 1505.2 87.2 1504.5 89.2C1503.9 90.7 1501.1 92.0 1498.2 92.0C1497.5 92.0 1497.0 90.5 1497.0 88.0Z';
  const SYM_D='M170.8 253.0C175.6 250.0 176.3 247.2 175.3 234.8L174.5 224.0L192.0 224.0C204.0 223.9 210.7 223.5 213.3 222.6C222.9 219.1 228.6 210.9 228.4 200.5C228.4 195.1 226.2 189.1 207.1 141.5C195.4 112.3 184.8 86.8 183.5 84.8C182.1 82.8 178.9 79.8 176.3 78.3C172.3 76.0 170.4 75.5 165.0 75.5C160.8 75.6 157.4 76.2 155.3 77.3C147.3 81.6 146.6 82.9 123.5 140.2C103.7 189.3 101.6 195.1 101.6 200.5C101.5 210.9 107.1 219.1 116.7 222.6C119.3 223.5 126.1 223.9 138.3 224.0C154.8 224.0 156.1 224.1 155.6 225.8C155.4 226.7 154.8 231.6 154.5 236.6C153.9 244.0 154.1 246.3 155.4 248.8C158.5 254.7 165.0 256.5 170.8 253.0ZM119.6 204.8C118.7 203.6 118.0 201.7 118.0 200.7C118.0 197.6 159.9 94.6 161.7 93.2C164.4 91.3 167.8 91.8 169.5 94.4C171.8 97.8 212.0 198.6 212.0 200.8C212.0 201.8 211.3 203.6 210.4 204.8C208.9 206.9 208.4 207.0 191.0 207.0L173.1 207.0L172.6 203.8C172.3 202.0 171.3 193.3 170.5 184.5C168.7 167.2 166.2 148.9 165.5 148.1C165.2 147.9 164.8 147.9 164.6 148.1C163.9 148.8 161.2 168.5 159.5 186.0C158.6 195.1 157.6 203.5 157.4 204.8C157.0 207.0 156.8 207.0 139.0 207.0C121.6 207.0 121.1 206.9 119.6 204.8Z';
  const LOGO='<svg class="sp-wm" viewBox="13 26 1505 279" role="img" aria-label="Evermerch"><path fill="currentColor" fill-rule="evenodd" d="'+WM_D+'"/></svg>';
  const SYMBOL='<svg viewBox="75 75 180 180" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="'+SYM_D+'"/></svg>';
  const TREE=SYMBOL;
  const fmtPts=n=>(Math.round(n*10)/10).toString();
  const SCOPE={product:'Product',material:'Material',site:'Production site',company:'Company'};
  // pillar icons (line style) — tinted with the pillar's chart colour so rows and bars match
  const ICON={origin:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
    materials:'<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.9-5.4 5.1-6 2.4-.5 4.9-2 5.9-3"/>',
    longevity:'<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/>',
    packaging:'<path d="M21 8 12 3 3 8v8l9 5 9-5V8z"/><path d="m3 8 9 5 9-5M12 13v8"/>',
    endOfLife:'<path d="M7 19H4.8a1.8 1.8 0 0 1-1.6-2.7L7.2 9.5"/><path d="M11 19h8.2a1.8 1.8 0 0 0 1.6-2.7l-1.2-2"/><path d="m14 16-3 3 3 3"/><path d="M8.3 13.6 7.2 9.5l-4.1 1.1"/><path d="m9.3 5.2 1.1-1.9a1.8 1.8 0 0 1 3.1 0l4 6.9"/><path d="m13.4 10.3 4.1-1.1 1.1 4.1"/>'};
  const EV={A:['Certified','Evidence tier A: an independent certificate, audit or test'],B:['Declared','Evidence tier B: a detailed, attributable manufacturer declaration'],C:['Claim only','Evidence tier C: an unsupported claim (capped at 2/5)']};
  function panelHTML(p,opts){ opts=opts||{}; const s=score(p), T=opts.theme||theme(opts.forWho), D=design();
    const v=`--sp-bg:${T.bg};--sp-tx:${T.text};--sp-mu:${T.muted};--sp-rule:${T.rule};`+T.bars.map((c,i)=>`--sp-b${i}:${c}`).join(';');
    const nrm=t=>String(t||'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
    const why=x=>{ const r=nrm(x.reason), f=nrm(x.fact); return r&&r!==f&&!f.includes(r)?x.reason:''; };   // never repeat the fact
    const lvl=n=>n>=4?'g':n>=3?'a':'r';
    const evTag=x=>x.na||!EV[x.evidence]?'':`<span class="sp-ev" title="${esc(EV[x.evidence][1])}">${esc(EV[x.evidence][0])}</span>`;
    const chip=x=>x.na?'<span class="sp-sc na">Data NA</span>':`<span class="sp-sc ${lvl(x.score)}" title="${x.score} out of 5 · ${fmtPts(x.points)} of ${x.weight} points">${x.score}/5<small> · ${fmtPts(x.points)} of ${x.weight} pts</small></span>`;
    const ic=(k,i)=>`<span class="sp-ic" style="--c:var(--sp-b${i})" aria-hidden="true"><svg viewBox="0 0 24 24">${ICON[k]||''}</svg></span>`;
    const rows=s.pillars.map((x,i)=>{ const w=why(x); return `<div class="sp-a${x.na?' na':''}">${ic(x.k,i)}<div class="sp-ab"><div class="sp-at"><b>${esc(x.t)}</b>${evTag(x)}${chip(x)}</div><p>${esc(x.na?x.reason+' Scored 0.':x.fact)}${!x.na&&w?` <span class="sp-why">${esc(w)}</span>`:''}</p></div></div>`; }).join('');
    const bars=s.pillars.map((x,i)=>`<div class="sp-bl${i===0?' on':''}" data-sp-p="${i}" tabindex="0">${esc(x.t.replace(' (EPI)',' EPI'))}${ic(x.k,i)}</div><div class="sp-bt${i===0?' on':''}" data-sp-p="${i}">${x.na?'<span class="sp-bna">Data NA</span>':`<i style="width:${x.score/5*100}%;background:var(--sp-b${i})"></i>`}</div>`).join('');
    // roll over a pillar in the chart: its detail (fact, evidence, score) shows under the chart
    const dets=s.pillars.map((x,i)=>{ const w=why(x); return `<div class="sp-det sp-a${x.na?' na':''}" data-sp-d="${i}"${i===0?'':' hidden'}>${ic(x.k,i)}<div class="sp-ab"><div class="sp-at"><b>${esc(x.t)}</b></div><p>${esc(x.na?x.reason+' Scored 0.':x.fact)}${!x.na&&w?` <span class="sp-why">${esc(w)}</span>`:''}</p><div class="sp-dchips">${evTag(x)}${chip(x)}</div></div></div>`; }).join('');
    const light=isLight(T.bg);
    const certChip=c=>{ const m=matchCert(c.name), lg=m&&certLogo(m.id);
      return lg&&lg.img?`<span class="sp-clogo" title="${esc(c.name)} · ${esc(SCOPE[c.scope]||'')}"><img src="${lg.img}" alt="${esc(c.name)}" style="${toneCss(lg.tone||'white',light)}"></span>`
        :`<span class="sp-cert"><b>${esc(c.name)}</b><small>${esc(SCOPE[c.scope]||c.scope||'')}</small></span>`; };
    // customers never see which supplier makes a product
    const hideSup=(window.MSID&&MSID.current&&MSID.current())==='customer'||!!(window.MSTRADE&&MSTRADE.customerView());
    const sup=p.supplier||'', mc=window.MSSUSDATA&&MSSUSDATA.supplierCerts?MSSUSDATA.supplierCerts(sup):[];
    const certs=!s.certs.length&&!mc.length?'<p class="sp-none">No certifications recorded for this product or its manufacturer.</p>'
      :`<div class="sp-cgrp"><span class="sp-cg">Product</span>${s.certs.length?`<div class="sp-certs">${s.certs.map(certChip).join('')}</div>`:'<p class="sp-cnone">None supplied</p>'}</div>
      <div class="sp-cgrp"><span class="sp-cg">Manufacturer</span>${mc.length?`<div class="sp-certs">${mc.map(certChip).join('')}</div>`:'<p class="sp-cnone">None recorded</p>'}</div>`;
    const open=!!opts.open;
    return `<section class="sus-panel${opts.compact?' compact':''}${open?' open':''}" style="${v}" aria-label="Sustainability score">
      <div class="sp-top" data-sp-toggle><h2>Sustainability Score: ${esc(s.label)} (${s.shown}<small>/100</small>)</h2>${D.showLogo!==false?`<span class="sp-logo">${LOGO}</span>`:''}<button type="button" class="sp-exp" aria-expanded="${open}" aria-label="${open?'Hide':'Show'} the assessment"><svg viewBox="0 0 24 24"><path d="m6 9 6 6 6-6"/></svg></button></div>
      <div class="sp-body"><div class="sp-cols"><div class="sp-left">
        <div class="sp-h"><span>Assessment</span><span class="sp-hr"><button type="button" class="sp-i" aria-label="How this score works" data-sp-info>i</button></span></div>
        <div class="sp-info" hidden><p>Five pillars, each scored 0–5 against <a class="sp-rl" href="Merchsmith Page.html?p=evermerch-scoring">Evermerch’s published rules</a> and weighted to a score out of 100: Origin ${s.pillars[0].weight}, Raw Materials ${s.pillars[1].weight}, Longevity ${s.pillars[2].weight}, Packaging ${s.pillars[3].weight}, End of Life ${s.pillars[4].weight}. Missing data shows as “Data NA” and scores 0 — it is never assumed to be good. Certifications are listed but don’t add points. <a class="sp-rl" href="Merchsmith Page.html?p=evermerch-scoring">Read how products are scored →</a></p></div>
        <div class="sp-chart" data-sp-chart><div class="sp-axis"><span></span><span class="sp-ax">${[0,1,2,3,4,5].map(n=>`<b style="left:${n*20}%">${n}</b>`).join('')}</span></div>${bars}</div>
        <div class="sp-dets">${dets}</div>
      </div><div class="sp-right">
        <div class="sp-h sp-sh0"><span>Summary</span></div>
        <p class="sp-sum">${esc(s.summary)}</p>
        ${s.extra?`<div class="sp-a" style="margin-top:12px"><b>Extra information</b><p>${esc(s.extra)}</p></div>`:''}
        ${s.initiatives.length?`<div class="sp-a" style="margin-top:12px"><b>Manufacturer initiatives (not scored)</b><p>${s.initiatives.map(i=>esc(i.t)+(i.verified?' (verified)':' (self-reported)')).join('; ')}</p></div>`:''}
        <div class="sp-h sp-ch"><span>Certifications</span></div>${certs}
      </div></div></div></section>`; }
  // chart roll-over / focus / tap → that pillar's detail under the chart
  const spShow=el=>{ const P=el.closest('.sus-panel'); if(!P) return; const k=el.dataset.spP; P.querySelectorAll('[data-sp-p]').forEach(x=>x.classList.toggle('on',x.dataset.spP===k)); P.querySelectorAll('[data-sp-d]').forEach(d=>d.hidden=d.dataset.spD!==k); };
  ['mouseover','focusin','click'].forEach(ev=>document.addEventListener(ev,e=>{ const el=e.target.closest&&e.target.closest('.sus-panel [data-sp-p]'); if(el) spShow(el); }));
  document.addEventListener('click',e=>{ const b=e.target.closest('[data-sp-info]'); if(b){ const i=b.closest('.sus-panel').querySelector('.sp-info'); if(i) i.hidden=!i.hidden; return; }
    const t=e.target.closest('[data-sp-toggle]'); if(t){ const P=t.closest('.sus-panel'), on=P.classList.toggle('open'), x=P.querySelector('.sp-exp'); if(x){ x.setAttribute('aria-expanded',on); x.setAttribute('aria-label',(on?'Hide':'Show')+' the assessment'); } } });
  // the store's thumbnail label (same style as "Featured" / "New")
  const tagHTML=(p,style)=>{ const s=score(p); return `<span class="ptag sus" title="Sustainability: ${esc(s.label)} (${s.shown}/100)"${style?` style="${style}"`:''}>${esc(s.label)}</span>`; };

  const css=`.sus-panel{color:var(--sp-tx);border-radius:18px;overflow:hidden;padding:0;margin:28px 0;font-family:var(--sans);}
  .sus-panel .sp-top{display:flex;justify-content:space-between;align-items:center;gap:20px;cursor:pointer;background:var(--sp-bg);padding:28px 40px;}
  /* expanded area: the top bar's colour at 50% opacity, no dividing line */
  .sus-panel .sp-body{background:color-mix(in srgb,var(--sp-bg) 50%,transparent);padding:2px 40px 30px;}
  .sus-panel:not(.open) .sp-top{padding-top:22px;padding-bottom:22px;} .sus-panel:not(.open) .sp-body{display:none;}
  .sp-exp{flex:none;width:34px;height:34px;border-radius:50%;border:1.5px solid var(--sp-rule);background:none;color:var(--sp-tx);display:grid;place-items:center;cursor:pointer;padding:0;}
  .sp-exp svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:2;stroke-linecap:round;stroke-linejoin:round;transition:transform .2s;} .sus-panel.open .sp-exp svg{transform:rotate(180deg);}
  .sp-wm{height:26px;width:auto;display:block;}
  .sus-panel h2{font-family:var(--serif);font-weight:500;font-size:32px;line-height:1.15;margin:0;color:var(--sp-tx);} .sus-panel h2 small{font-size:.6em;opacity:.8;}
  .sp-logo{display:flex;align-items:center;color:var(--sp-mu);flex:none;margin-left:auto;}
  .sp-cols{display:grid;grid-template-columns:1.15fr 1fr;gap:44px;margin-top:26px;}
  .sp-h{display:flex;justify-content:space-between;align-items:center;font-family:var(--serif);font-size:18px;font-weight:500;padding-bottom:10px;border-bottom:1px solid var(--sp-rule);margin-bottom:18px;}
  .sp-i{width:20px;height:20px;border-radius:50%;border:1.5px solid var(--sp-tx);background:none;color:var(--sp-tx);font:italic 700 12px/1 var(--serif);cursor:pointer;padding:0;}
  .sp-info{font-size:13px;line-height:1.5;color:var(--sp-mu);margin:-6px 0 16px;} .sp-info p{margin:0;} .sp-rl{color:var(--sp-tx);font-weight:700;text-decoration:underline;}
  .sp-a{margin-bottom:16px;} .sp-a b{display:block;font-size:14px;font-weight:700;} .sp-a p{margin:3px 0 0;font-size:14px;line-height:1.5;color:var(--sp-mu);} .sp-why{opacity:.85;font-style:italic;}
  .sp-cols .sp-a:has(.sp-ab){display:flex;gap:12px;align-items:flex-start;} .sp-ab{flex:1;min-width:0;}
  .sp-at{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-height:30px;} .sp-at b{display:inline;margin-right:auto;}
  .sp-ic{flex:none;width:30px;height:30px;border-radius:50%;display:grid;place-items:center;background:color-mix(in srgb,var(--c) 30%,transparent);border:1.5px solid var(--c);color:var(--sp-tx);}
  .sp-ic svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;}
  .sp-sc{flex:none;font-size:12px;font-weight:800;border-radius:999px;padding:3px 10px;color:#1f2a37;white-space:nowrap;font-variant-numeric:tabular-nums;}
  .sp-sc small{font-size:11px;font-weight:600;opacity:.75;} .sp-sc.g{background:#b9e3a8;} .sp-sc.a{background:#f5d98b;} .sp-sc.r{background:#f4b3a6;}
  .sp-sc.na{background:transparent;color:var(--sp-mu);border:1px dashed var(--sp-rule);font-weight:700;}
  .sp-ev{font-size:10.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--sp-mu);border:1px solid var(--sp-rule);border-radius:5px;padding:1px 6px;cursor:help;}
  .sp-a.na .sp-ic,.sp-a.na b,.sp-a.na p{opacity:.6;} .sp-a.na .sp-ic{background:none;border-style:dashed;}
  .sp-na{display:inline-block;font-size:11px;font-weight:800;letter-spacing:.03em;border:1px solid var(--sp-tx);border-radius:999px;padding:1px 8px;margin-left:4px;vertical-align:1px;}
  .sp-chart{display:grid;grid-template-columns:auto 1fr;gap:0 16px;align-items:center;margin:8px 0 18px;position:relative;}
  .sp-bl,.sp-bt{cursor:pointer;transition:opacity .15s} .sp-chart:hover .sp-bl:not(.on),.sp-chart:hover .sp-bt:not(.on){opacity:.55} .sp-bl.on{font-weight:700} .sp-bl:focus-visible{outline:2px solid currentColor;outline-offset:2px;border-radius:4px}
  .sp-dets{min-height:96px;padding-top:14px;border-top:1px solid var(--sp-rule)} .sp-dets .sp-det{display:flex;gap:12px;align-items:flex-start;margin:0} .sp-dets .sp-det[hidden]{display:none} .sp-right .sp-ch{margin-top:24px} .sp-hr{display:inline-flex;align-items:center;gap:10px}
  .sus-panel .sp-h small{opacity:.75;font-weight:400}
  .sus-panel .sp-sum,.sus-panel .sp-det p,.sus-panel .sp-right .sp-a p{font-size:13.5px;line-height:1.6;font-weight:400;color:var(--sp-tx)}
  .sp-dchips{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:10px}
  .sus-panel .sp-cgrp{display:grid;grid-template-columns:110px 1fr;gap:6px 16px;align-items:start;margin:0;padding:14px 0;border-top:1px solid var(--sp-rule)} .sus-panel .sp-ch+.sp-cgrp{border-top:0;padding-top:4px}
  .sus-panel .sp-cg{font-size:13px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--sp-tx);margin:0;padding-top:2px}
  .sus-panel .sp-cnone{margin:0;font-size:13.5px;color:var(--sp-mu);padding-top:2px} .sus-panel .sp-certs{gap:10px} .sp-sh0{margin-top:0}
  .sp-axis{display:contents;} .sp-ax{grid-column:2;position:relative;height:26px;} .sp-ax b{position:absolute;top:0;transform:translateX(-50%);font-size:13px;font-weight:700;} .sp-ax b:first-child{transform:none;} .sp-ax b:last-child{transform:translateX(-100%);}
  
  .sp-bl{font-family:var(--serif);font-size:16px;white-space:nowrap;line-height:34px;display:flex;align-items:center;justify-content:flex-end;gap:10px;} .sp-bl .sp-ic{width:24px;height:24px;} .sp-bl .sp-ic svg{width:13px;height:13px;}
  .sp-bt{height:34px;position:relative;background:linear-gradient(90deg,var(--sp-rule) 1px,transparent 1px) 0 0/20% 100%;border-right:1px solid var(--sp-rule);display:flex;align-items:center;}
  .sp-bt i{display:block;height:12px;border-radius:0 2px 2px 0;}
  .sp-bna{font-size:11px;font-weight:700;color:var(--sp-mu);margin-left:8px;border:1px dashed var(--sp-rule);border-radius:999px;padding:1px 8px;}
  .sp-certs{display:flex;flex-wrap:wrap;gap:12px;align-items:center;} .sp-cert{display:flex;flex-direction:column;border:1.5px solid var(--sp-rule);border-radius:10px;padding:8px 12px;} .sp-cert b{font-size:13.5px;} .sp-cert small{font-size:11px;color:var(--sp-mu);}
  .sp-clogo img{height:52px;width:auto;max-width:130px;object-fit:contain;display:block;}
  .sp-cgrp{margin-bottom:16px;} .sp-cg em{font-style:normal;font-weight:600;text-transform:none;letter-spacing:0;opacity:.85;} .sp-cg{display:block;font-size:12px;font-weight:800;letter-spacing:.04em;text-transform:uppercase;color:var(--sp-mu);margin-bottom:8px;}
  .sp-h small{font-family:var(--sans);font-size:11.5px;color:var(--sp-mu);}
  .pcard .ptag.sus{left:auto;right:9px;color:var(--green-deep,#1d7c4d);} .pp-tags{display:flex;gap:6px;margin:0 0 10px;} .pp-tags .ptag{position:static;display:inline-block;font-size:10px;font-weight:600;letter-spacing:.06em;text-transform:uppercase;background:transparent;color:var(--periwinkle-deep);border:1px solid currentColor;border-radius:5px;padding:3px 8px;} .pp-tags .ptag.promo{color:#b08424;} .pp-tags .ptag.sus{color:var(--green-deep,#1d7c4d);} .prow-side .ptag.sus{color:var(--green-deep,#1d7c4d);}
  .sp-none{font-size:13.5px;color:var(--sp-mu);margin:0;}
  .sp-sum{font-size:14px;line-height:1.55;color:var(--sp-mu);margin:0;} .sp-sh{margin-top:26px;}
  .sp-meta{font-size:11.5px;color:var(--sp-mu);opacity:.85;margin:10px 0 0;}
  .sus-panel.compact .sp-top{padding:22px 24px;} .sus-panel.compact .sp-body{padding:0 24px 22px;} .sus-panel.compact h2{font-size:24px;} .sus-panel.compact .sp-cols{gap:26px;}
  @media(max-width:860px){.sp-cols{grid-template-columns:1fr;}.sus-panel .sp-top{padding:20px;}.sus-panel .sp-body{padding:0 20px 24px;}.sus-panel h2{font-size:24px;}}`;
  const st=document.createElement('style'); st.textContent=css; (document.head||document.documentElement).appendChild(st);

  // ---- replace the old 0–10 sustainability number everywhere this file is loaded ----
  function recalc(){ memo.clear(); memoKey='';
    try{ if(window.STORE&&Array.isArray(STORE.products)) STORE.products.forEach(p=>{ p.sustainability=ten(p); }); }catch(e){}
    try{ if(window.MSCAT&&MSCAT.all) MSCAT.all().forEach(p=>{ p.sustainability=ten(p); }); }catch(e){} }
  recalc();
  window.addEventListener('ms-sus-change',recalc);

  return {score,ten,panelHTML,tagHTML,certLib,setCertLib,certLogo,setCertLogo,matchCert,CERT_LIB_DEFAULT,LOGO,SYMBOL,isLight,toneCss,rules,setRules,resetRules,DEFAULT_RULES,design,setDesign,dist,setDist,theme,THEMES,PILLARS,labelFor,data,recalc,TREE};
})();
