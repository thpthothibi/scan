/* Local OpenCV multi-orientation document finder; all inference runs on device. */
(function(root){
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const full=()=>[{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}];
const polygonArea=q=>Math.abs(q.reduce((s,p,i)=>{const r=q[(i+1)%4];return s+p.x*r.y-r.x*p.y;},0))/2;
function order(q){const cx=q.reduce((s,p)=>s+p.x,0)/4,cy=q.reduce((s,p)=>s+p.y,0)/4;
 const a=q.slice().sort((p,r)=>Math.atan2(p.y-cy,p.x-cx)-Math.atan2(r.y-cy,r.x-cx));let k=0;
 for(let i=1;i<4;i++)if(a[i].x+a[i].y<a[k].x+a[k].y)k=i;
 return a.slice(k).concat(a.slice(0,k));
}
function aiMask(cv,rgba,gray,w,h){
 const weights=root.QVBPaperModel?.weights;if(!weights)return null;
 const out=new cv.Mat(h,w,cv.CV_8UC1);
 const l=gray.data,rgb=rgba.data;const hist=new Uint32Array(256);
 for(let y=Math.floor(h*.32);y<Math.ceil(h*.68);y++)for(let x=Math.floor(w*.32);x<Math.ceil(w*.68);x++)hist[l[y*w+x]]++;
 let n=hist.reduce((a,b)=>a+b,0),sum=0,center=220;for(let i=0;i<256;i++){sum+=hist[i];if(sum>=n*.8){center=i;break;}}
 center/=255;
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x,j=4*i;const lum=l[i]/255,sat=(Math.max(rgb[j],rgb[j+1],rgb[j+2])-Math.min(rgb[j],rgb[j+1],rgb[j+2]))/255;
 const t=clamp((Math.abs(l[i+1]-l[i-1])+Math.abs(l[i+w]-l[i-w]))/120,0,1);
 const border=Math.min(x/w,1-x/w,y/h,1-y/h);
 const f=[1,lum,sat,t,border,Math.abs(lum-center),clamp(lum/(center+.01),0,1),sat*t];
 const z=f.reduce((a,b,j)=>a+b*weights[j],0);out.data[i]=(z>0.20)?255:0;}
 return out;
}
function detect(cv,buffer,w,h){
 const no={corners:full(),detected:false,confidence:0,engine:'OpenCV + local ML'};
 if(w<40||h<40)return no;
 const owned=[],own=x=>(owned.push(x),x);
 try{
  const rgba=own(new cv.Mat(h,w,cv.CV_8UC4));rgba.data.set(new Uint8Array(buffer));
  const gray=own(new cv.Mat()),blur=own(new cv.Mat()),gx=own(new cv.Mat()),gy=own(new cv.Mat());
  cv.cvtColor(rgba,gray,cv.COLOR_RGBA2GRAY);cv.GaussianBlur(gray,blur,new cv.Size(3,3),0,0,cv.BORDER_REPLICATE);
  cv.Sobel(blur,gx,cv.CV_32F,1,0,3);cv.Sobel(blur,gy,cv.CV_32F,0,1,3);
  const lx=gray.data,dx=gx.data32F,dy=gy.data32F;
  const pool=[];const seen=new Set();
  const add=(q,source)=>{q=order(q);const k=q.map(p=>Math.round(p.x/3)+','+Math.round(p.y/3)).join(';');if(!seen.has(k)){seen.add(k);pool.push({q,source});}};
  const kernel=own(cv.getStructuringElement(cv.MORPH_RECT,new cv.Size(3,3)));
  function candidates(mask,source,close=true){
   let contours=new cv.MatVector(),hier=new cv.Mat(),work=new cv.Mat();
   try{
    if(close)cv.morphologyEx(mask,work,cv.MORPH_CLOSE,kernel,new cv.Point(-1,-1),2);else mask.copyTo(work);
    cv.findContours(work,contours,hier,cv.RETR_LIST,cv.CHAIN_APPROX_SIMPLE);
    const ranked=[];for(let i=0;i<contours.size();i++){const c=contours.get(i);const a=Math.abs(cv.contourArea(c));c.delete();if(a>w*h*.09)ranked.push([a,i]);}
    ranked.sort((a,b)=>b[0]-a[0]);
    for(const [,i] of ranked.slice(0,18)){const c=contours.get(i),hull=new cv.Mat(),approx=new cv.Mat();
     try{cv.convexHull(c,hull,false,true);const arc=cv.arcLength(hull,true);
      for(const eps of [.012,.02,.035,.05]){cv.approxPolyDP(hull,approx,eps*arc,true);if(approx.rows===4&&cv.isContourConvex(approx)){let q=[];for(let j=0;j<4;j++)q.push({x:approx.data32S[j*2],y:approx.data32S[j*2+1]});add(q,source);break;}}
     }finally{c.delete();hull.delete();approx.delete();}
    }
   }finally{contours.delete();hier.delete();work.delete();}
  }
  for(const [low,high] of [[5,15],[14,42],[35,105]]){const m=new cv.Mat();try{cv.Canny(blur,m,low,high,3,true);candidates(m,'OpenCV Canny');}finally{m.delete();}}
  for(const flag of [cv.THRESH_BINARY,cv.THRESH_BINARY_INV]){const m=new cv.Mat();try{cv.threshold(blur,m,0,255,flag|cv.THRESH_OTSU);candidates(m,'OpenCV Otsu');}finally{m.delete();}}
  try{const m=new cv.Mat();try{const block=Math.max(15,Math.min(51,Math.floor(Math.min(w,h)/8)|1));cv.adaptiveThreshold(blur,m,255,cv.ADAPTIVE_THRESH_GAUSSIAN_C,cv.THRESH_BINARY,block,3);candidates(m,'OpenCV adaptive');}finally{m.delete();}}catch{}
  const ml=aiMask(cv,rgba,gray,w,h);if(ml){try{candidates(ml,'ML segmentation');}finally{ml.delete();}}
  function score(q){
   if(q.some(p=>p.x<2||p.y<2||p.x>w-3||p.y>h-3))return null;
   const area=polygonArea(q)/(w*h);if(area<.16||area>.96)return null;
   let total=0,min=1,contrast=0,minLength=Infinity,maxLength=0;
   for(let i=0;i<4;i++){let a=q[i],b=q[(i+1)%4],ex=b.x-a.x,ey=b.y-a.y,len=Math.hypot(ex,ey),nx=-ey/len,ny=ex/len;
    minLength=Math.min(minLength,len);maxLength=Math.max(maxLength,len);if(len<Math.min(w,h)*.20)return null;
    let n=0,support=0,consistent=0,signA=0,signB=0,deltaSum=0;
    const sample=(x,y)=>lx[clamp(Math.round(y),0,h-1)*w+clamp(Math.round(x),0,w-1)];
    for(let j=3;j<47;j++){const t=j/50,x=a.x+ex*t,y=a.y+ey*t;let g=0;
      for(let k=-3;k<=3;k++){let ix=clamp(Math.round(x+nx*k),1,w-2),iy=clamp(Math.round(y+ny*k),1,h-2),idx=iy*w+ix;g=Math.max(g,Math.abs(dx[idx]*nx+dy[idx]*ny)/4);}
      const delta=sample(x+nx*6,y+ny*6)-sample(x-nx*6,y-ny*6);
      if(g>=4.5)support++;if(delta>3)signA++;if(delta<-3)signB++;deltaSum+=Math.min(1,Math.abs(delta)/11);n++;
    }
    consistent=Math.max(signA,signB)/n;const side=.63*support/n+.20*consistent+.17*deltaSum/n;
    total+=side;min=Math.min(min,side);contrast+=deltaSum/n;
   }
   if(min<.40||minLength/maxLength<.24)return null;
   // Prefer complete physical edges over high-contrast inner shadow boundaries.
   const value=.46*total/4+.23*min+.31*Math.sqrt(area);
   return {value,min,area,contrast:contrast/4};
  }
  const scored=pool.map(candidate=>({...candidate,...(score(candidate.q)||{value:-1})})).filter(p=>p.value>=.61).sort((a,b)=>b.value-a.value);
  let best=scored[0];
  if(!best||best.value<.61||best.min<.43)return no;
  // Refuse ambiguous plausible crops, particularly an interior shadow rectangle.
  const alt=scored.filter(p=>p.value>best.value-.035&&p.area>best.area*1.22).sort((a,b)=>b.area-a.area)[0];
  if(alt&&alt.min>=.46)best=alt;
  // If there are two distinct similarly plausible documents, preserve the whole frame.
  const bounds=q=>({l:Math.min(...q.map(p=>p.x)),r:Math.max(...q.map(p=>p.x)),t:Math.min(...q.map(p=>p.y)),b:Math.max(...q.map(p=>p.y))});
  const box=bounds(best.q);
  const ambiguous=scored.some(p=>{if(p===best||p.value<best.value-.045||p.min<.45)return false;const q=bounds(p.q);const overlap=Math.max(0,Math.min(box.r,q.r)-Math.max(box.l,q.l))*Math.max(0,Math.min(box.b,q.b)-Math.max(box.t,q.t));return overlap/Math.max(1,Math.min(best.area,p.area)*w*h)<.22;});
  if(ambiguous)return {...no,ambiguous:true,engine:'OpenCV · nhiều vùng giấy'};
  const confidence=clamp(best.value,0,1);
  return {corners:best.q.map(p=>({x:p.x/(w-1),y:p.y/(h-1)})),detected:true,confidence,engine:best.source,edgeSupport:best.min,candidateCount:pool.length};
 }catch(e){return {...no,error:String(e?.message||e)}}
 finally{for(const x of owned.reverse())try{x.delete()}catch{}}
}
root.QVBVision={detect};
})(globalThis);
