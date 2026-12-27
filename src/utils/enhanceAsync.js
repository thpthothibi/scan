import ScanWorker from './scanWorker.js?worker&inline';
import { enhanceDocumentRGBA } from './scanQuality.js';
export async function enhanceDocumentAsync(data,w,h,strength=1){
  if(typeof Worker==='undefined'||w*h<600000)return enhanceDocumentRGBA(data,w,h,strength);
  let worker;
  try{
    worker=new ScanWorker();
    const result=await new Promise((resolve,reject)=>{
      const timeout=setTimeout(()=>reject(new Error('Worker timeout')),30000);
      worker.onmessage=e=>{clearTimeout(timeout);resolve(e.data);};
      worker.onerror=e=>{clearTimeout(timeout);reject(e);};
      const copy=data.slice();worker.postMessage({buffer:copy.buffer,w,h,strength},[copy.buffer]);
    });
    data.set(new Uint8ClampedArray(result));return data;
  }catch{return enhanceDocumentRGBA(data,w,h,strength);}
  finally{worker?.terminate();}
}
