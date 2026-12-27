let cvReady;
function getCv(){if(!cvReady)cvReady=(async()=>{importScripts('./paper-model.js','./vision-core.js','./opencv.js');return await self.cv;})();return cvReady;}
self.onmessage=async({data})=>{
 const {id,buffer,w,h}=data;
 try{const cv=await getCv();const result=QVBVision.detect(cv,buffer,w,h);self.postMessage({id,result});}
 catch(e){self.postMessage({id,error:String(e?.message||e)});}
};
