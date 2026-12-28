"use strict";
// Snapshot of PreGrade AI v0.3.5, commit 61ba94c2c11472f2d69f8d97069e7d62eb729bb3.
window.pregradeBaseline=(()=>{
function median(xs){const a=[...xs].sort((x,y)=>x-y),m=Math.floor(a.length/2);return a.length%2?a[m]:(a[m-1]+a[m])/2}
function rgbDistance(d,a,b){return Math.hypot(d[a]-d[b],d[a+1]-d[b+1],d[a+2]-d[b+2])}
function robustLine(points){
 if(points.length<9)throw Error("Contorno insuficiente");
 const slopes=[];for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++)if(points[j][0]!==points[i][0])slopes.push((points[j][1]-points[i][1])/(points[j][0]-points[i][0]));
 const m=median(slopes),b=median(points.map(([x,y])=>y-m*x)),errors=points.map(([x,y])=>Math.abs(y-m*x-b)),good=points.filter((_,i)=>errors[i]<=Math.max(2,median(errors)*2.8));
 if(good.length<points.length*.75||median(errors)>3.5||Math.abs(m)>.55)throw Error("Contorno irregular o inclinado");
 return {m,b};
}
function detectOuterAtThreshold(d,w,h,thresholdMultiplier){
 if(w<50||h<50)throw Error("Imagen demasiado pequeña");
 const border=[];for(let i=0;i<20;i++){let x=Math.round((w-1)*i/19),y=Math.round((h-1)*i/19);border.push((x+w*2)*4,(x+w*(h-3))*4,(2+w*y)*4,(w-3+w*y)*4)}
 const bg=[0,1,2].map(c=>median(border.map(i=>d[i+c])));
 const noise=median(border.map(i=>Math.hypot(d[i]-bg[0],d[i+1]-bg[1],d[i+2]-bg[2])));
 if(noise>45)throw Error("Fondo demasiado irregular");
 const threshold=Math.max(28,noise*3+16)*thresholdMultiplier;
 function fg(x,y){let i=(y*w+x)*4;return Math.hypot(d[i]-bg[0],d[i+1]-bg[1],d[i+2]-bg[2])>threshold}
 function scan(fixed,vertical,reverse){
  let n=vertical?h:w,run=0;
  for(let k=3;k<n-3;k++){let v=reverse?n-1-k:k;if(vertical?fg(fixed,v):fg(v,fixed)){if(++run>=4)return reverse?v+3:v-3}else run=0}return null;
 }
 const lists=[[],[],[],[]];
 for(let k=0;k<21;k++){
  let y=Math.round(h*(.30+.40*k/20)),x=Math.round(w*(.30+.40*k/20));
  [scan(y,false,false),scan(y,false,true),scan(x,true,false),scan(x,true,true)].forEach((v,i)=>{if(v!==null)lists[i].push([i<2?y:x,v])})
 }
 const [l,r,t,b]=lists.map(robustLine);
 function intersect(a,c){const x=(a.m*c.b+a.b)/(1-a.m*c.m);return {x,y:c.m*x+c.b}}
 const p=[intersect(l,t),intersect(r,t),intersect(r,b),intersect(l,b)];
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const ww=(dist(p[0],p[1])+dist(p[2],p[3]))/2,hh=(dist(p[0],p[3])+dist(p[1],p[2]))/2;
 if(p.some(q=>!Number.isFinite(q.x+q.y)||q.x<5||q.y<5||q.x>w-6||q.y>h-6)||ww<w*.25||hh<h*.28||ww/hh<.53||ww/hh>.91)throw Error("No se encontró una carta vertical completa");
 if(lists.some(a=>a.length<16))throw Error("Contorno incompleto");
 const center={x:p.reduce((sum,q)=>sum+q.x,0)/4,y:p.reduce((sum,q)=>sum+q.y,0)/4};
 if(Math.abs(center.x-w/2)>w*.22||Math.abs(center.y-h/2)>h*.22)throw Error("Centra la carta en la foto");
 return p;
}

function detectOuterPixels(d,w,h){
 const candidates=[];
 for(const multiplier of [1,1.5,2,2.6,3.3,4]){
  try{candidates.push({p:detectOuterAtThreshold(d,w,h,multiplier),multiplier})}catch{}
 }
 if(!candidates.length)throw Error("No se encontró un contorno estable; usa un fondo mate contrastante");
 const distance=(a,b)=>Math.max(...a.map((q,i)=>Math.hypot(q.x-b[i].x,q.y-b[i].y)));
 const tolerance=Math.max(3,Math.min(w,h)*.012);
 const groups=candidates.map(c=>({c,matches:candidates.filter(k=>distance(c.p,k.p)<=tolerance)})).sort((a,b)=>b.matches.length-a.matches.length||a.c.multiplier-b.c.multiplier);
 const best=groups[0];
 if(best.matches.length<2)throw Error("El contorno cambia según el contraste; revisa manualmente");
 // Keep the lowest agreeing threshold to limit inward bias on the outer border.
 return best.matches.sort((a,b)=>a.multiplier-b.multiplier)[0].p;
}
function detectInnerPixels(d,w,h){
 function edge(vertical,reverse){
  const n=vertical?h:w,len=vertical?w:h,lo=Math.max(4,Math.round(n*.012)),hi=Math.round(n*.13),samples=25,delta=2;
  const profiles=[];
  for(let k=0;k<samples;k++){
   const fixed=Math.round(len*(.22+.56*k/(samples-1))),scores=[];
   for(let v=lo;v<=hi;v++){
    const q=reverse?n-1-v:v;
    const i=vertical?((q-delta)*w+fixed)*4:(fixed*w+q-delta)*4,j=vertical?((q+delta)*w+fixed)*4:(fixed*w+q+delta)*4;
    scores.push(rgbDistance(d,i,j));
   }profiles.push(scores);
  }
  const med=Array.from({length:hi-lo+1},(_,i)=>median(profiles.map(p=>p[i])));
  let best=med.reduce((a,v,i)=>v>med[a]?i:a,0),score=med[best],base=median(med);
  let left=best,right=best;while(left>0&&med[left-1]>=score*.96)left--;while(right<med.length-1&&med[right+1]>=score*.96)right++;best=Math.round((left+right)/2);
  const support=profiles.filter(p=>Math.max(...p.slice(Math.max(0,best-2),best+3))>=Math.max(18,score*.55)).length/samples;
  const competitor=Math.max(0,...med.filter((_,i)=>Math.abs(i-best)>5));
  if(score<24||score<base*2+8||support<.72||competitor>score*.88||left===0||right===med.length-1||right-left>8)throw Error("Marco interior no inequívoco");
  return reverse?n-1-(best+lo):best+lo;
 }
 return [{x:edge(false,false),y:h/2},{x:edge(false,true),y:h/2},{x:w/2,y:edge(true,false)},{x:w/2,y:edge(true,true)}];
}
function componentContour(d,w,h){
 const candidates=[];let nearEdge=false;
 const masks=[48,72,100,130,160].map(t=>({kind:'luma',t})).concat([25,45,65].map(t=>({kind:'gold',t})),[45,65,85,105,125,145,165,185].map(t=>({kind:'dark',t})));
 for(const {kind,t} of masks){
  const n=w*h,mask=new Uint8Array(n),queue=new Int32Array(n),labels=new Int32Array(n);let id=0;
  for(let i=0;i<n;i++){const r=d[4*i],g=d[4*i+1],b=d[4*i+2];mask[i]=kind==='luma'?(.299*r+.587*g+.114*b>t):kind==='dark'?(.299*r+.587*g+.114*b<t):(r-b>t&&g-b>t*.65&&r>=g*.88&&g>70)}
  for(let i=0;i<n;i++){
   if(!mask[i]||labels[i])continue;id++;let head=0,tail=1;queue[0]=i;labels[i]=id;let x0=w,y0=h,x1=0,y1=0;
   while(head<tail){const j=queue[head++],x=j%w,y=Math.floor(j/w);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const xx=x+dx,yy=y+dy;if(xx<0||xx>=w||yy<0||yy>=h)continue;const k=yy*w+xx;if(mask[k]&&!labels[k]){labels[k]=id;queue[tail++]=k}}
   }
   const bw=x1-x0+1,bh=y1-y0+1;
   if(tail<n*.12||bw<w*.25||bh<h*.20||bw/bh<.50||bw/bh>2.0||tail/(bw*bh)<.47)continue;
   if(Math.abs((x0+x1)/2-w/2)>w*.24||Math.abs((y0+y1)/2-h/2)>h*.24)continue;
   if(x0<4||y0<4||x1>w-5||y1>h-5){continue}
   const lists=[[],[],[],[]];
   for(let k=0;k<21;k++){
    const y=Math.round(y0+bh*(.22+.56*k/20)),x=Math.round(x0+bw*(.22+.56*k/20));
    let l=x0,r=x1,a=y0,b=y1;
    while(l<=x1&&labels[y*w+l]!==id)l++;while(r>=x0&&labels[y*w+r]!==id)r--;
    while(a<=y1&&labels[a*w+x]!==id)a++;while(b>=y0&&labels[b*w+x]!==id)b--;
    if(l<r){lists[0].push([y,l]);lists[1].push([y,r])}if(a<b){lists[2].push([x,a]);lists[3].push([x,b])}
   }
   try{
    if(lists.some(v=>v.length<17))continue;
    const [l,r,t,b]=lists.map(robustLine);
    const cross=(a,c)=>{const x=(a.m*c.b+a.b)/(1-a.m*c.m);return {x,y:c.m*x+c.b}};
    const p=[cross(l,t),cross(r,t),cross(r,b),cross(l,b)];
    const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),ww=(dist(p[0],p[1])+dist(p[2],p[3]))/2,hh=(dist(p[0],p[3])+dist(p[1],p[2]))/2;
    if(p.some(q=>!Number.isFinite(q.x+q.y)||q.x<4||q.y<4||q.x>w-5||q.y>h-5)){continue}
    if(!((ww/hh>=.53&&ww/hh<=.91)||(ww/hh>=1.1&&ww/hh<=1.89)))continue;
    candidates.push({p,kind,t,area:tail,landscape:ww/hh>1});
   }catch{}
  }
 }
 const tol=Math.max(3,Math.min(w,h)*.015),diff=(a,b)=>Math.max(...a.map((q,i)=>Math.hypot(q.x-b[i].x,q.y-b[i].y)));
 const groups=candidates.map(c=>({c,group:candidates.filter(k=>k.kind===c.kind&&diff(c.p,k.p)<=tol)})).sort((a,b)=>b.group.length-a.group.length||b.c.area-a.c.area);
 if(!groups.length||groups[0].group.length<2)throw Error(nearEdge?'La carta o la funda toca el borde de la imagen. Repite la foto con espacio alrededor y sin funda.':'No se encontró un contorno estable. Marca manualmente las esquinas.');
 const distinct=groups.filter(g=>g.group.length>=2),first=distinct[0].c;
 if(distinct.some(g=>diff(g.c.p,first.p)>Math.min(w,h)*.22&&Math.hypot(g.c.p.reduce((a,q)=>a+q.x,0)/4-first.p.reduce((a,q)=>a+q.x,0)/4,g.c.p.reduce((a,q)=>a+q.y,0)/4-first.p.reduce((a,q)=>a+q.y,0)/4)>Math.min(w,h)*.28))throw Error('Varias cartas detectadas. Carga una foto por carta.');
 if(first.landscape)throw Error('Carta horizontal. Gira la fotografía.');
 return groups[0].group[0].p;
}
function gradientContour(d,w,h){
 function side(vertical,reverse){
  const n=vertical?h:w,m=vertical?w:h,rows=[];
  const pix=(a,b)=>{let i=vertical?(a*w+b)*4:(b*w+a)*4;return [d[i],d[i+1],d[i+2]]};
  for(let k=0;k<25;k++){
   const fixed=Math.round(m*(.22+.56*k/24)),values=[];
   for(let v=5;v<=Math.round(n*.30);v++){
    const q=reverse?n-1-v:v,a=pix(q-3,fixed),b=pix(q+3,fixed),score=Math.hypot(...a.map((x,i)=>x-b[i]));
    values.push({q,score});
   }
   let peaks=values.filter((a,i)=>i>0&&i<values.length-1&&a.score>=values[i-1].score&&a.score>=values[i+1].score&&a.score>40).sort((a,b)=>b.score-a.score).slice(0,7);
   rows.push({fixed,peaks});
  }
  let best=null;
  for(let i=0;i<rows.length;i+=2)for(let j=i+8;j<rows.length;j+=2)for(const a of rows[i].peaks)for(const b of rows[j].peaks){
   const slope=(b.q-a.q)/(rows[j].fixed-rows[i].fixed);if(Math.abs(slope)>.30)continue;const intercept=a.q-slope*rows[i].fixed;
   let pts=[],score=0;for(const row of rows){let target=slope*row.fixed+intercept;let hit=row.peaks.filter(p=>Math.abs(p.q-target)<=2.5).sort((a,b)=>b.score-a.score)[0];if(hit){pts.push([row.fixed,hit.q]);score+=Math.min(140,hit.score)}}
   if(pts.length>=20&&(!best||score>best.score))best={pts,score};
  }
  if(!best)throw Error('Borde sin contraste continuo');return robustLine(best.pts);
 }
 const [l,r,t,b]=[side(false,false),side(false,true),side(true,false),side(true,true)],cross=(a,c)=>{const x=(a.m*c.b+a.b)/(1-a.m*c.m);return {x,y:c.m*x+c.b}},p=[cross(l,t),cross(r,t),cross(r,b),cross(l,b)],dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),ww=(dist(p[0],p[1])+dist(p[2],p[3]))/2,hh=(dist(p[0],p[3])+dist(p[1],p[2]))/2;
 if(p.some(q=>!Number.isFinite(q.x+q.y)||q.x<4||q.y<4||q.x>w-5||q.y>h-5)||ww/hh<.60||ww/hh>.82||ww<w*.55||hh<h*.55)throw Error('Geometría no fiable');return p;
}
function detectOuter(source,raw=false){
 const small=document.createElement("canvas"),scale=Math.min(1,480/Math.max(source.width,source.height));small.width=Math.round(source.width*scale);small.height=Math.round(source.height*scale);
 const c=small.getContext("2d");c.drawImage(source,0,0,small.width,small.height);
 const d=c.getImageData(0,0,small.width,small.height).data;let points;
 try{points=componentContour(d,small.width,small.height)}catch(err){if(/Varias cartas|horizontal/.test(err.message))throw err;try{points=detectOuterPixels(d,small.width,small.height)}catch(fail){if(!raw)throw fail;points=gradientContour(d,small.width,small.height)}}
 return points.map(p=>({x:p.x*source.width/small.width,y:p.y*source.height/small.height}));
}

return detectOuter;
})();