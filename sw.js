const CACHE_NAME='quet-van-ban-pro-v8.3.0:'+self.registration.scope;
const CORE=['./','./index.html','./manifest.webmanifest','./icon.svg','./vendor/vision-worker.js','./vendor/vision-core.js','./vendor/paper-model.js',"./assets/index-CLtH_F97.css","./assets/index-CMKHL_xs.js"];
const OPTIONAL=['./vendor/ai/worker.mjs','./vendor/ai/ort.wasm.bundle.min.mjs','./vendor/ai/ort-wasm-simd-threaded.mjs','./vendor/ai/ort-wasm-simd-threaded.wasm','./vendor/ai/doc.onnx','./vendor/ai/uv0.bin','./vendor/ai/uv1.bin','./vendor/pdf.min.mjs','./vendor/pdf.worker.min.mjs','./vendor/opencv.js','./vendor/ocr/tesseract-5.1.1.min.js','./vendor/ocr/worker-5.1.1.min.js','./vendor/ocr/tesseract-core-lstm-5.1.1.wasm.js','./vendor/ocr/eng.traineddata.gz','./vendor/ocr/vie.traineddata.gz','./vendor/heic/heic2any-0.0.4.min.js',"./assets/Nanum-xHXjSUfO.ttf","./assets/DejaVuSans-CmhfEOKb.ttf","./assets/qvb-dist-B2gcSkbW.js","./assets/qvb-pptxgen.es-Dc9gg_8s.js","./assets/qvb-fontkit.es-CboIZaow.js","./assets/qvb-_commonjs-dynamic-modules-TDtrdbi3.js","./assets/qvb-__vite-browser-external-D7Ct-6yo.js","./assets/qvb-office-CSdzs5Uj.js","./assets/qvb-UTIF-jDxCf4r2.js","./assets/qvb-papaparse.min-DGveak-R.js","./assets/qvb-exceljs.min-D1bkj_C9.js","./assets/qvb-jszip.min-BlN_6Zyt.js","./assets/qvb-cfb-XOL0ZXlc.js","./assets/qvb-Studio-DdTxAXKg.js","./assets/qvb-index-DdMtfJIY.js","./assets/qvb-index-DMQTJy3b.js","./assets/qvb-bundler-Bhqd34T5.js","./assets/qvb-index-B78fZrYM.js"];
const optional=new Set(OPTIONAL.map(p=>new URL(p,self.registration.scope).href));
const allow=new Set(CORE.map(p=>new URL(p,self.registration.scope).href));
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE_NAME).then(c=>c.addAll(CORE)));self.skipWaiting();});
self.addEventListener('activate',e=>e.waitUntil((async()=>{const scope=self.registration.scope;for(const k of await caches.keys())if(k!==CACHE_NAME&&/^quet-van-ban-pro-v[0-9.]+:/.test(k)&&k.endsWith(':'+scope))await caches.delete(k);await self.clients.claim();})()));
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
 if(r.mode==='navigate'){
  e.respondWith(fetch(r).catch(async()=>{const c=await caches.open(CACHE_NAME);return (await c.match(new URL('./index.html',self.registration.scope).href))||Response.error();}));return;
 }
 if(optional.has(r.url)){e.respondWith((async()=>{const c=await caches.open(CACHE_NAME);const cached=await c.match(r);if(cached)return cached;const response=await fetch(r);if(response.ok)await c.put(r,response.clone()).catch(()=>{});return response;})());return;}
 if(!allow.has(r.url))return;
 e.respondWith((async()=>{const c=await caches.open(CACHE_NAME);return (await c.match(r))||fetch(r);})());
});

// Only application assets from this build can be requested.
let preparing=false;
self.addEventListener('message',e=>{
 const port=e.ports[0];
 if(e.data!=='QVB_PREPARE_80'||!port)return;
 if(preparing){port.postMessage({error:'Đang tải ở cửa sổ khác.'});return;}
 preparing=true;
 e.waitUntil((async()=>{
  try{
   const cache=await caches.open(CACHE_NAME);
   let done=0;
   for(const url of optional){
    port.postMessage({done,total:optional.size});
    if(!await cache.match(url)){
     const res=await fetch(url);
     if(!res.ok||res.redirected||/text\/html/i.test(res.headers.get('content-type')||''))throw Error();
     await cache.put(url,res);
    }
    done++;
   }
   port.postMessage({done,total:optional.size,complete:true});
  }catch{port.postMessage({error:'Tải chưa đủ. Kiểm tra mạng, dung lượng trống và thư mục vendor rồi thử lại.'});}
  finally{preparing=false;port.close();}
 })());
});
