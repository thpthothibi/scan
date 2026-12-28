const CACHE_NAME='quet-van-ban-pro-v7.0:'+self.registration.scope;
const CORE=['./','./index.html','./manifest.webmanifest','./icon.svg','./vendor/vision-worker.js','./vendor/vision-core.js','./vendor/paper-model.js',"./assets/index-4f6NJCyv.css","./assets/index-CY8knvk7.js"];
const OPTIONAL=['./vendor/ai/worker.mjs','./vendor/ai/ort.wasm.bundle.min.mjs','./vendor/ai/ort-wasm-simd-threaded.mjs','./vendor/ai/ort-wasm-simd-threaded.wasm','./vendor/ai/doc.onnx','./vendor/ai/uv0.bin','./vendor/ai/uv1.bin','./vendor/pdf.min.mjs','./vendor/pdf.worker.min.mjs','./vendor/opencv.js','./vendor/ocr/tesseract-5.1.1.min.js','./vendor/ocr/worker-5.1.1.min.js','./vendor/ocr/tesseract-core-lstm-5.1.1.wasm.js','./vendor/ocr/eng.traineddata.gz','./vendor/ocr/vie.traineddata.gz','./vendor/heic/heic2any-0.0.4.min.js',"./assets/qvb-UTIF-Dsn51-ko.js","./assets/qvb-dist-CSkNp9-8.js","./assets/qvb-es-4bcom1bs.js","./assets/qvb-index-DMQTJy3b.js","./assets/qvb-bundler-BgtYH2uL.js","./assets/qvb-papaparse.min-CWtxH_jA.js","./assets/qvb-exceljs.min-Dw7hF0fN.js","./assets/qvb-pptxgen.es-B9mAJg4J.js","./assets/qvb-jszip.min-Dbyd-oV1.js","./assets/qvb-_commonjs-dynamic-modules-TDtrdbi3.js","./assets/qvb-__vite-browser-external-BIHI7g3E.js"];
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
