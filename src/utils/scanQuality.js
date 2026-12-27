// Local document detection and enhancement; no cloud service.
const full = () => [{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}];
const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
export function analyzeFrame(canvas) {
  const w=canvas.width,h=canvas.height;
  const d=canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;
  const l=new Float32Array(w*h);
  let dark=0,bright=0,sum=0,ls=0,ls2=0,n=0;
  for(let i=0;i<l.length;i++){const k=i*4,v=l[i]=.299*d[k]+.587*d[k+1]+.114*d[k+2];sum+=v;dark+=v<38;bright+=v>248;}
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){let i=y*w+x,v=4*l[i]-l[i-1]-l[i+1]-l[i-w]-l[i+w];ls+=v;ls2+=v*v;n++;}
  const mean=sum/l.length, sharpness=Math.max(0,ls2/Math.max(1,n)-(ls/Math.max(1,n))**2);
  return {mean,sharpness,darkFraction:dark/l.length,brightFraction:bright/l.length, ready:mean>65&&mean<248&&sharpness>38&&dark/l.length<.65,
    message:mean<=65?'Thiếu sáng':mean>=248?'Quá sáng':sharpness<=38?'Chờ lấy nét / đưa gần tài liệu':'Ánh sáng và độ nét phù hợp'};
}
export function detectPaperEdges(canvas, fallbackCandidate=null) {
  const w=canvas.width,h=canvas.height, no={corners:full(),detected:false,confidence:0};
  if(w<32||h<32)return no;
  const d=canvas.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h).data;
  const l=new Float32Array(w*h), gx=new Float32Array(w*h),gy=new Float32Array(w*h);
  for(let i=0;i<l.length;i++){const k=i*4;l[i]=.299*d[k]+.587*d[k+1]+.114*d[k+2];}
  // Oriented gradient voting; long document edges accumulate votes, short text strokes do not.
  const diag=Math.ceil(Math.hypot(w,h)), bins=2*diag+1, step=3, angles=[];
  for(let a=-39;a<=39;a+=step)angles.push(a);
  for(let a=51;a<=129;a+=step)angles.push(a);
  const trig=angles.map(a=>[Math.cos(a*Math.PI/180),Math.sin(a*Math.PI/180)]);
  const acc=trig.map(()=>new Float32Array(bins));
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
    const i=y*w+x;
    const dx=(l[i-w+1]+2*l[i+1]+l[i+w+1]-l[i-w-1]-2*l[i-1]-l[i+w-1])/4;
    const dy=(l[i+w-1]+2*l[i+w]+l[i+w+1]-l[i-w-1]-2*l[i-w]-l[i-w+1])/4;
    gx[i]=dx;gy[i]=dy;const mag=Math.hypot(dx,dy);if(mag<7)continue;
    for(let a=0;a<trig.length;a++){const [c,s]=trig[a];if(Math.abs(dx*c+dy*s)<mag*.96)continue;
      acc[a][Math.round(x*c+y*s)+diag]+=Math.min(32,mag)*.8+8;}
  }
  const groups=[[],[],[],[]];
  for(let a=0;a<trig.length;a++){const [c,s]=trig[a], vertical=a<angles.length/2;
    const row=acc[a];for(let r=1;r<bins-1;r++){const v=row[r];if(v<Math.min(w,h)*2||v<row[r-1]||v<row[r+1])continue;
      const rho=r-diag,position=vertical?(rho-s*h/2)/c:(rho-c*w/2)/s,extent=vertical?w:h;
      if(position<extent*.015||position>extent*.985)continue;
      const group=(vertical?0:2)+(position>extent/2?1:0);
      groups[group].push({c,s,rho,v,position,angle:angles[a]});
    }
  }
  for(let i=0;i<4;i++){const best=[];for(const p of groups[i].sort((a,b)=>b.v-a.v)){
    if(!best.some(q=>Math.abs(p.position-q.position)<Math.max(3,(i<2?w:h)*.025)&&Math.abs(p.angle-q.angle)<10))best.push(p);
    if(best.length>=5)break;
  }groups[i]=best;}
  const cross=(a,b)=>{const det=a.c*b.s-b.c*a.s;if(Math.abs(det)<.35)return null;return {x:(a.rho*b.s-b.rho*a.s)/det,y:(a.c*b.rho-b.c*a.rho)/det};};
  const score=q=>{
    if(q.some(p=>!p||p.x<2||p.x>w-3||p.y<2||p.y>h-3))return -1;
    let area=0;for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];area+=a.x*b.y-b.x*a.y;}
    area/=2*w*h;if(area<.18||area>.94)return -1;
    let total=0,min=1;
    for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
      if(len<Math.min(w,h)*.23)return -1;
      const nx=-dy/len,ny=dx/len;let support=0,positive=0,negative=0,n=0;
      for(let j=2;j<38;j++){const t=j/40,x=a.x+dx*t,y=a.y+dy*t;let m=0;
        for(let k=-2;k<=2;k++){const ix=clamp(Math.round(x+nx*k),1,w-2),iy=clamp(Math.round(y+ny*k),1,h-2),p=iy*w+ix;m=Math.max(m,Math.abs(gx[p]*nx+gy[p]*ny));}
        const sample=k=>l[clamp(Math.round(y+ny*k),0,h-1)*w+clamp(Math.round(x+nx*k),0,w-1)];
        const delta=sample(5)-sample(-5);if(delta>4)positive++;if(delta<-4)negative++;
        if(m>=6)support++;n++;
      }
      const s=support/n*(.55+.45*Math.max(positive,negative)/n);total+=s;min=Math.min(min,s);
    }
    if(min<.24)return -1;
    return total/4*.66+min*.14+area*.20;
  };
  let bestQ=null,bestS=.43;
  const add=q=>{const s=score(q);if(s>bestS){bestS=s;bestQ=q;}};
  if(fallbackCandidate?.detected)add(fallbackCandidate.corners.map(p=>({x:p.x*(w-1),y:p.y*(h-1)})));
  for(const le of groups[0])for(const ri of groups[1])for(const to of groups[2])for(const bo of groups[3]){
    add([cross(le,to),cross(ri,to),cross(ri,bo),cross(le,bo)]);
  }
  if(!bestQ)return no;
  return {corners:bestQ.map(p=>({x:p.x/(w-1),y:p.y/(h-1)})),detected:true,confidence:bestS};
}

// Percentile illumination map + ink-aware soft normalization. Works on original color;
// avoids turning faint blue signatures/red stamps into white or black.
export function enhanceDocumentRGBA(data,w,h,strength=1){
  const gw=Math.min(64,Math.max(8,Math.round(w/48))),gh=Math.min(80,Math.max(8,Math.round(h/48)));
  const grid=new Float32Array(gw*gh*3);
  for(let gy=0;gy<gh;gy++)for(let gx=0;gx<gw;gx++){
    const x0=Math.floor(gx*w/gw),x1=Math.floor((gx+1)*w/gw),y0=Math.floor(gy*h/gh),y1=Math.floor((gy+1)*h/gh);
    const candidates=[];const stride=Math.max(1,Math.floor(Math.min(x1-x0,y1-y0)/9));
    for(let y=y0;y<y1;y+=stride)for(let x=x0;x<x1;x+=stride){const i=(y*w+x)*4,r=data[i],g=data[i+1],b=data[i+2];candidates.push([.299*r+.587*g+.114*b,r,g,b]);}
    candidates.sort((a,b)=>b[0]-a[0]);const n=Math.max(1,Math.floor(candidates.length*.25));let r=0,g=0,b=0;
    for(let i=0;i<n;i++){r+=candidates[i][1];g+=candidates[i][2];b+=candidates[i][3];}
    const k=(gy*gw+gx)*3;grid[k]=Math.max(55,r/n);grid[k+1]=Math.max(55,g/n);grid[k+2]=Math.max(55,b/n);
  }
  for(let y=0;y<h;y++){const yy=clamp((y+.5)*gh/h-.5,0,gh-1),y0=Math.floor(yy),y1=Math.min(gh-1,y0+1),fy=yy-y0;
    for(let x=0;x<w;x++){const xx=clamp((x+.5)*gw/w-.5,0,gw-1),x0=Math.floor(xx),x1=Math.min(gw-1,x0+1),fx=xx-x0,i=(y*w+x)*4;
      const r=data[i],g=data[i+1],b=data[i+2],sat=Math.max(r,g,b)-Math.min(r,g,b);
      const a=(y0*gw+x0)*3,bb=(y0*gw+x1)*3,cc=(y1*gw+x0)*3,dd=(y1*gw+x1)*3;
      const wa=(1-fx)*(1-fy),wb=fx*(1-fy),wc=(1-fx)*fy,wd=fx*fy;
      let lr=grid[a]*wa+grid[bb]*wb+grid[cc]*wc+grid[dd]*wd;
      let lg=grid[a+1]*wa+grid[bb+1]*wb+grid[cc+1]*wc+grid[dd+1]*wd;
      let lb=grid[a+2]*wa+grid[bb+2]*wb+grid[cc+2]*wc+grid[dd+2]*wd;
      // Edge-aware interpolation: do not mix bright and shaded paper across hard shadows.
      if(sat<24){
        const originalLum=.299*r+.587*g+.114*b;
        const al=.299*grid[a]+.587*grid[a+1]+.114*grid[a+2],bl=.299*grid[bb]+.587*grid[bb+1]+.114*grid[bb+2],cl=.299*grid[cc]+.587*grid[cc+1]+.114*grid[cc+2],dl=.299*grid[dd]+.587*grid[dd+1]+.114*grid[dd+2];
        if(Math.max(al,bl,cl,dl)-Math.min(al,bl,cl,dl)>25){
          let choice=a,delta=Math.abs(al-originalLum);
          if(Math.abs(bl-originalLum)<delta){choice=bb;delta=Math.abs(bl-originalLum);}
          if(Math.abs(cl-originalLum)<delta){choice=cc;delta=Math.abs(cl-originalLum);}
          if(Math.abs(dl-originalLum)<delta){choice=dd;delta=Math.abs(dl-originalLum);}
          if(delta<15){lr=grid[choice];lg=grid[choice+1];lb=grid[choice+2];}
        }
      }
      const nr=clamp(r*Math.min(3.4,250/lr),0,255),ng=clamp(g*Math.min(3.4,250/lg),0,255),nb=clamp(b*Math.min(3.4,250/lb),0,255);
      const lum=.299*nr+.587*ng+.114*nb,chroma=Math.max(nr,ng,nb)-Math.min(nr,ng,nb),neutral=chroma<24&&sat<32;
      // Soft white point and contrast on neutral paper, preserve colored content.
      const target=neutral?clamp(255-(255-lum)*1.22,0,255):lum;
      const whiten=neutral?clamp((lum-224)/25,0,1)*.92:0;
      for(let c=0;c<3;c++){const v=(c===0?nr:c===1?ng:nb)+target-lum;const out=v+(255-v)*whiten;data[i+c]=clamp(data[i+c]+(out-data[i+c])*Math.min(1,strength),0,255);}
    }
  }
  return data;
}

