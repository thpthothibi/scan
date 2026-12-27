import assert from 'node:assert/strict';
import { detectPaperEdges, enhanceDocumentRGBA, analyzeFrame } from '../src/utils/scanQuality.js';
function fakeCanvas(w,h,data){return {width:w,height:h,getContext:()=>({getImageData:()=>({data})})};}
const w=220,h=180,quad=[{x:45,y:20},{x:178,y:34},{x:165,y:160},{x:32,y:145}];
function inside(x,y){return quad.every((a,i)=>{const b=quad[(i+1)%4];return (b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x)>=0;});}
for(const [name,bg,paper,shadow] of [['dark desk',65,238,false],['light desk',232,242,false],['shadow',65,238,true]]){
  const data=new Uint8ClampedArray(w*h*4);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let v=inside(x,y)?paper:bg;if(shadow&&inside(x,y)&&x<110)v=125;if(inside(x,y)&&y>48&&y<135&&y%12<2&&x>55&&x<155)v=40;data.set([v,v,v,255],(y*w+x)*4);}
  const r=detectPaperEdges(fakeCanvas(w,h,data));
  assert.ok(r.detected,name);
  const error=r.corners.reduce((sum,p,i)=>sum+Math.hypot(p.x*(w-1)-quad[i].x,p.y*(h-1)-quad[i].y),0)/4;
  assert.ok(error<3,name+': '+error);
  console.log(name,'mean corner error',error.toFixed(2),'px', 'confidence',r.confidence.toFixed(3));
}
const blank=new Uint8ClampedArray(w*h*4).fill(245);
assert.equal(detectPaperEdges(fakeCanvas(w,h,blank)).detected,false);
assert.equal(analyzeFrame(fakeCanvas(w,h,blank)).ready,false);
const ew=240,eh=240,im=new Uint8ClampedArray(ew*eh*4);
for(let y=0;y<eh;y++)for(let x=0;x<ew;x++){const bg=x<120?145:220;let rgb=[bg,bg,bg];if(y>=80&&y<88&&x>20&&x<220)rgb=[30,30,30];if(y>=150&&y<160&&x>170&&x<210)rgb=[165,30,35];if(y>=175&&y<185&&x>170&&x<210)rgb=[30,65,165];im.set([...rgb,255],(y*ew+x)*4);}
enhanceDocumentRGBA(im,ew,eh,1);
function p(x,y){return Array.from(im.slice((y*ew+x)*4,(y*ew+x)*4+3))}
assert.ok(p(40,40)[0]>240 && p(200,40)[0]>240);
assert.ok(p(40,84)[0]<90);
assert.ok(p(190,155)[0]-p(190,155)[1]>60);
assert.ok(p(190,180)[2]-p(190,180)[0]>60);
console.log('enhancement paper/ink/red/blue',p(40,40),p(200,40),p(40,84),p(190,155),p(190,180));
console.log('PASS');
