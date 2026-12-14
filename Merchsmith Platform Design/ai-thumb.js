/* ============================================================
   ai-thumb.js — thumbnails for Illustrator (.ai) and PDF uploads (Dec 2026).
   Browsers can't show .ai files, so a preview is made in this order:
     1. the PDF copy Illustrator saves inside the file ("Create PDF Compatible File", on by default):
        page 1 is drawn with PDF.js (vendor/pdfjs, Apache-2.0) into a transparent PNG
     2. the small JPEG preview Illustrator stores in the file's metadata (xmpGImg)
     3. nothing: the caller shows an "AI" file tile
   window.MSAITHUMB.fromFile(file, {max:480}) → Promise<{src, w, h, mm:{w,h}, how:'pdf'|'xmp'} | null>
   ============================================================ */
window.MSAITHUMB=window.MSAITHUMB||(function(){
  const BASE=(document.currentScript&&document.currentScript.src||'').replace(/[^/]*$/,'')||'';
  let lib=null;
  function loadPdfJs(){
    if(window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if(lib) return lib;
    lib=new Promise((res,rej)=>{ const s=document.createElement('script'); s.src=BASE+'vendor/pdfjs/pdf.min.js';
      s.onload=()=>{ try{ window.pdfjsLib.GlobalWorkerOptions.workerSrc=BASE+'vendor/pdfjs/pdf.worker.min.js'; }catch(e){} res(window.pdfjsLib); };
      s.onerror=()=>{ lib=null; rej(new Error('PDF.js did not load')); }; document.head.appendChild(s); });
    return lib;
  }
  const bytesOf=f=>f.arrayBuffer?f.arrayBuffer():new Response(f).arrayBuffer();
  const isPdf=u8=>{ const n=Math.min(u8.length,1024); for(let i=0;i<n-4;i++){ if(u8[i]===0x25&&u8[i+1]===0x50&&u8[i+2]===0x44&&u8[i+3]===0x46) return true; } return false; };   // "%PDF" near the start
  async function viaPdf(u8,max){
    const pdfjs=await loadPdfJs();
    const doc=await pdfjs.getDocument({data:u8,isEvalSupported:false,disableFontFace:false}).promise;
    const page=await doc.getPage(1); const v1=page.getViewport({scale:1});
    const scale=Math.min(4,max/Math.max(v1.width,v1.height)); const vp=page.getViewport({scale});
    const c=document.createElement('canvas'); c.width=Math.ceil(vp.width); c.height=Math.ceil(vp.height);
    await page.render({canvasContext:c.getContext('2d'),viewport:vp,background:'rgba(0,0,0,0)'}).promise;
    const out={src:c.toDataURL('image/png'),w:c.width,h:c.height,mm:{w:Math.round(v1.width*25.4/72),h:Math.round(v1.height*25.4/72)},how:'pdf'};
    try{ doc.destroy(); }catch(e){}
    return out;
  }
  function viaXmp(u8){
    // the XMP packet is plain text; look for <xmpGImg:image>…base64…</xmpGImg:image>
    let txt=''; const step=1<<20; for(let i=0;i<u8.length;i+=step){ txt+=new TextDecoder('latin1').decode(u8.subarray(i,i+step)); const k=txt.indexOf('xmpGImg:image'); if(k>=0&&txt.indexOf('</xmpGImg:image>',k)>0) break; if(i>8*step) break; }
    const m=txt.match(/<xmpGImg:image>([\s\S]*?)<\/xmpGImg:image>/); if(!m) return null;
    const b64=m[1].replace(/&#xA;|&#10;|\s/g,''); if(b64.length<100) return null;
    return {src:'data:image/jpeg;base64,'+b64,w:0,h:0,mm:null,how:'xmp'};
  }
  async function fromFile(file,opt){ opt=opt||{}; const max=opt.max||480;
    try{ const u8=new Uint8Array(await bytesOf(file));
      if(isPdf(u8)){ try{ return await viaPdf(u8,max); }catch(e){ /* fall through to the embedded preview */ } }
      return viaXmp(u8);
    }catch(e){ return null; } }
  return {fromFile};
})();
