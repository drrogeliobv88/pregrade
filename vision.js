"use strict";
// Independent browser implementations inspired by Viridian (reference alignment and capture checks)
// and GemCheck (visual inspection and edge whitening). No upstream Python copied.
(function(){
function quality(d,w,h){
 let sum=0,sum2=0,white=0,dark=0,glare=0,n=0,lap=0,lap2=0;
 const l=i=>.299*d[i]+.587*d[i+1]+.114*d[i+2];
 for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){const i=(y*w+x)*4,v=l(i),z=4*v-l(i-4)-l(i+4)-l(i-w*4)-l(i+w*4);sum+=v;sum2+=v*v;lap+=z;lap2+=z*z;n++;if(v<25)dark++;if(v>245)white++;if(Math.min(d[i],d[i+1],d[i+2])>245)glare++}
 if(!n)throw Error("Imagen demasiado pequeña");
 const q={brightness:sum/n,contrast:Math.sqrt(Math.max(0,sum2/n-(sum/n)**2)),focus:Math.max(0,lap2/n-(lap/n)**2),darkPct:100*dark/n,brightPct:100*white/n,whitePct:100*glare/n};
 q.warnings=[];if(q.focus<45)q.warnings.push("Poco detalle o posible desenfoque");if(q.brightness<55||q.darkPct>40)q.warnings.push("Foto muy oscura o arte oscuro");if(q.whitePct>6)q.warnings.push("Áreas blancas intensas: posible reflejo o arte claro");if(q.contrast<22)q.warnings.push("Contraste bajo");return q;
}
function gradients(d,w,h){
 const l=new Float32Array(w*h),g=new Float32Array(w*h);for(let i=0;i<l.length;i++)l[i]=.299*d[i*4]+.587*d[i*4+1]+.114*d[i*4+2];
 for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){let i=y*w+x;g[i]=Math.min(100,Math.hypot(l[i+1]-l[i-1],l[i+w]-l[i-w]))}return g;
}
function align(a,b,w,h){
 // Match gradient structure of reference to photo, using a bounded affine grid. No claim of physical grading.
 const samples=[];for(let y=14;y<h-14;y+=3)for(let x=12;x<w-12;x+=3)samples.push([x,y,a[y*w+x]]);
 function score(dx,dy,sx,sy){let u=0,v=0,uu=0,vv=0,uv=0,n=0;for(const [x,y,z] of samples){const X=Math.round((x-w/2)*sx+w/2+dx),Y=Math.round((y-h/2)*sy+h/2+dy);if(X<1||X>=w-1||Y<1||Y>=h-1)continue;const q=b[Y*w+X];u+=z;v+=q;uu+=z*z;vv+=q*q;uv+=z*q;n++}const den=Math.sqrt(Math.max(0,(uu-u*u/n)*(vv-v*v/n)));return den>1e-6?(uv-u*v/n)/den:-1}
 let best={score:-2};const all=[];
 for(const sx of [.94,1,1.06])for(const sy of [.94,1,1.06])for(let dy=-8;dy<=8;dy+=2)for(let dx=-6;dx<=6;dx+=2){const r={dx,dy,sx,sy,score:score(dx,dy,sx,sy)};all.push(r);if(r.score>best.score)best=r}
 const coarse={...best};for(const sx of [coarse.sx-.025,coarse.sx,coarse.sx+.025])for(const sy of [coarse.sy-.025,coarse.sy,coarse.sy+.025])for(let dy=coarse.dy-1;dy<=coarse.dy+1;dy++)for(let dx=coarse.dx-1;dx<=coarse.dx+1;dx++){const r={dx,dy,sx,sy,score:score(dx,dy,sx,sy)};if(r.score>best.score)best=r}
 const alternative=Math.max(-1,...all.filter(r=>Math.hypot(r.dx-best.dx,r.dy-best.dy)>4).map(r=>r.score));
 return {...best,alternative,accepted:best.score>=.40&&best.score-alternative>=.035&&Math.abs(best.dx)<7&&Math.abs(best.dy)<9};
}
function edgeCandidates(d,w,h){
 const bands=[["Superior",Math.round(w*.08),2,Math.round(w*.92),Math.round(h*.023)],["Inferior",Math.round(w*.08),Math.round(h*.977),Math.round(w*.92),h-2],["Izquierdo",2,Math.round(h*.08),Math.round(w*.023),Math.round(h*.92)],["Derecho",Math.round(w*.977),Math.round(h*.08),w-2,Math.round(h*.92)]];
 return bands.map(([side,x0,y0,x1,y1])=>{let n=0,white=0;for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){let i=(y*w+x)*4,min=Math.min(d[i],d[i+1],d[i+2]),max=Math.max(d[i],d[i+1],d[i+2]);n++;if(min>170&&max-min<38)white++}return {side,pct:n?100*white/n:0}})
}
function pixels(canvas,w,h){const c=document.createElement("canvas");c.width=w;c.height=h;const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(canvas,0,0,w,h);return g.getImageData(0,0,w,h).data}
async function loadReference(url){const u=new URL(url);if(u.protocol!=="https:"||u.hostname!=="assets.tcgdex.net")throw Error("Referencia no permitida");const img=new Image();img.crossOrigin="anonymous";img.src=u.href;await new Promise((resolve,reject)=>{const t=setTimeout(()=>reject(Error("Tiempo de referencia agotado")),12000);img.onload=()=>{clearTimeout(t);resolve()};img.onerror=()=>{clearTimeout(t);reject(Error("Imagen de referencia inaccesible"))}});return img}
window.pregradeVision={
 quality(c){return quality(pixels(c,240,336),240,336)},
 edges(c){return edgeCandidates(pixels(c,600,838),600,838)},
 async reference(c,url,detectInner){
 const img=await loadReference(url),ref=document.createElement("canvas");ref.width=c.width;ref.height=c.height;ref.getContext("2d").drawImage(img,0,0,ref.width,ref.height);
 const inner=detectInner(ref),w=120,h=168,result=align(gradients(pixels(ref,w,h),w,h),gradients(pixels(c,w,h),w,h),w,h);
 if(!result.accepted)throw Error("Correspondencia visual insuficiente. Verifica que sea la edición exacta.");
 const points=inner.map(p=>({x:(p.x-c.width/2)*result.sx+c.width/2+result.dx*c.width/w,y:(p.y-c.height/2)*result.sy+c.height/2+result.dy*c.height/h}));
 if(points.some(p=>p.x<1||p.y<1||p.x>=c.width-1||p.y>=c.height-1))throw Error("Marco de referencia fuera de la carta");
 return {points,alignment:result};
 },
 crops(c,root){
 root.replaceChildren();const zones=[["Superior izquierda",0,0,.19,.14],["Superior derecha",.81,0,.19,.14],["Inferior izquierda",0,.86,.19,.14],["Inferior derecha",.81,.86,.19,.14],["Borde superior",.14,0,.72,.065],["Borde inferior",.14,.935,.72,.065],["Borde izquierdo",0,.14,.065,.72],["Borde derecho",.935,.14,.065,.72],["Superficie central",.12,.12,.76,.76]];
 for(const [label,x,y,w,h] of zones){const fig=document.createElement("figure"),cap=document.createElement("figcaption"),out=document.createElement("canvas");cap.textContent=label;out.width=Math.round(c.width*w);out.height=Math.round(c.height*h);out.getContext("2d").drawImage(c,c.width*x,c.height*y,c.width*w,c.height*h,0,0,out.width,out.height);fig.append(cap,out);root.append(fig)}
 }
};
})();