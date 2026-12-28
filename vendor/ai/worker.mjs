import * as ort from './ort.wasm.bundle.min.mjs';
ort.env.wasm.numThreads=1;
ort.env.wasm.proxy=false;
ort.env.wasm.wasmPaths=new URL('./',self.location.href).href;
let session,active;
async function getModel(kind){
 if(session&&kind===active)return session;
 if(session)await session.release();
 session=null;
 const pieces=kind==='doc'?['doc.onnx']:['uv0.bin','uv1.bin'];
 const bytes=[];
 for(const part of pieces){
  const r=await fetch(new URL(part,self.location.href));
  if(!r.ok)throw Error('Model '+r.status);
  bytes.push(await r.arrayBuffer());
 }
 const model=bytes.length===1?bytes[0]:await new Blob(bytes).arrayBuffer();
 session=await ort.InferenceSession.create(model,{executionProviders:['wasm']});
 active=kind;
 return session;
}
function decode(t){
 const points=[];
 for(let k=0;k<4;k++){
  const plane=t.subarray(k*16384,(k+1)*16384);
  let p=0;
  for(let i=1;i<plane.length;i++)if(plane[i]>plane[p])p=i;
  const score=plane[p];
  if(!(score>.13))return null;
  let sum=0,x=0,y=0;
  for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){
   const u=p%128+i,v=(p>>7)+j;
   if(u<0||v<0||u>=128||v>=128)continue;
   const s=plane[v*128+u];if(s<score*.3)continue;
   sum+=s;x+=s*(u+.5);y+=s*(v+.5);
  }
  points.push({x:x/sum/128,y:y/sum/128,score});
 }
 const cx=points.reduce((s,p)=>s+p.x/4,0),cy=points.reduce((s,p)=>s+p.y/4,0);
 points.sort((a,b)=>Math.atan2(a.y-cy,a.x-cx)-Math.atan2(b.y-cy,b.x-cx));
 const first=points.reduce((a,b)=>a.x+a.y<b.x+b.y?a:b);
 return points.slice(points.indexOf(first)).concat(points.slice(0,points.indexOf(first)));
}
let tail=Promise.resolve();
self.onmessage=({data:{id,kind,buffer,w,h}})=>{
 tail=tail.then(async()=>{
  const s=await getModel(kind),n=w*h,src=new Uint8Array(buffer),rgb=new Float32Array(n*3);
  for(let i=0;i<n;i++)for(let k=0;k<3;k++)rgb[i+k*n]=src[i*4+k]/255;
  const result=await s.run({[s.inputNames[0]]:new ort.Tensor('float32',rgb,[1,3,h,w])});
  const t=result[s.outputNames[0]];
  if(kind==='doc')self.postMessage({id,result:decode(t.data)});
  else self.postMessage({id,result:{w:t.dims[3],h:t.dims[2],xy:Array.from(t.data)}});
 }).catch(e=>self.postMessage({id,error:String(e.message||e)}));
};
