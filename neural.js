"use strict";
// Independent adapter for Cornelius 2.12 by HanClinto (AGPL-3.0).
// https://huggingface.co/HanClinto/cornelius — weights remain at upstream.
(function(){
const REV="42e9b8dca7ecb09edd13039332ef82620973d238";
const HASH="650da3cc3e9ac778c6951de631f824ec1e63bdabf3aaa39a35d7435af625612e";
const URLS=["https://huggingface.co/HanClinto/cornelius/resolve/"+REV+"/cornelius-2.12.onnx","https://huggingface.co/HanClinto/cornelius/resolve/main/cornelius-2.12.onnx"];
const CDN=["https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/","https://unpkg.com/onnxruntime-web@1.22.0/dist/"];
let loading=null,session=null,runtimeBase=null,ortLoading=null,queue=Promise.resolve();
function decodeCorners(values,sharp,w,h){
 if(values?.length!==8||!Number.isFinite(sharp)||sharp<=0.02)throw Error("Predicción neuronal insuficiente");
 const p=Array.from({length:4},(_,i)=>({x:Number(values[i*2]),y:Number(values[i*2+1])}));
 const cross=(a,b,c)=>(b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x);
 if(p.some(q=>!Number.isFinite(q.x+q.y)||q.x<.006||q.x>.994||q.y<.006||q.y>.994)||p.some((q,i)=>cross(q,p[(i+1)%4],p[(i+2)%4])<=.0001))throw Error("Contorno neuronal inválido o recortado");
 const area=p.reduce((n,q,i)=>n+q.x*p[(i+1)%4].y-q.y*p[(i+1)%4].x,0)/2;
 if(area<.035)throw Error("Carta demasiado pequeña");
 const pts=p.map(q=>({x:q.x*w,y:q.y*h}));
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const ratio=(dist(pts[0],pts[1])+dist(pts[2],pts[3]))/(dist(pts[0],pts[3])+dist(pts[1],pts[2]));
 if(ratio<.40||ratio>1.10)throw Error("Proporciones de carta no fiables");
 return pts;
}
function timeout(p,ms,label){let timer;return Promise.race([p,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error(label)),ms)})]).finally(()=>clearTimeout(timer))}
async function digest(b){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),v=>v.toString(16).padStart(2,"0")).join("")}
async function weights(){
 let cache;try{cache=await caches.open("pregrade-cornelius-212");const hit=await cache.match(URLS[0]);if(hit){const b=await hit.arrayBuffer();if(await digest(b)===HASH)return b;await cache.delete(URLS[0])}}catch{}
 let last;
 for(const url of URLS){const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),14000);try{
  const r=await fetch(url,{signal:controller.signal});if(!r.ok)throw Error("Modelo HTTP "+r.status);
  const b=await r.arrayBuffer();if(await digest(b)!==HASH)throw Error("La huella del modelo no coincide");
  if(cache)try{await cache.put(URLS[0],new Response(b))}catch{}return b;
 }catch(e){last=e}finally{clearTimeout(timer)}}
 throw last||Error("Modelo no disponible");
}
async function runtime(){
 if(globalThis.ort&&runtimeBase)return globalThis.ort;
 if(!ortLoading)ortLoading=(async()=>{let last;for(const base of CDN){try{
  await new Promise((resolve,reject)=>{const s=document.createElement("script"),timer=setTimeout(()=>{s.remove();reject(Error("Tiempo de carga ONNX agotado"))},9000);s.src=base+"ort.min.js";s.onload=()=>{clearTimeout(timer);resolve()};s.onerror=()=>{clearTimeout(timer);s.remove();reject(Error("No se pudo cargar ONNX"))};document.head.append(s)});
  if(!globalThis.ort)throw Error("Motor ONNX ausente");runtimeBase=base;return globalThis.ort;
 }catch(e){last=e}}throw last})().catch(e=>{ortLoading=null;throw e});
 return ortLoading;
}
async function init(){
 if(session)return session;
 if(!loading)loading=(async()=>{const [ort,b]=await Promise.all([runtime(),weights()]);ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.wasm.wasmPaths=runtimeBase;
  const next=await ort.InferenceSession.create(new Uint8Array(b),{executionProviders:["wasm"]});
  if(!next.inputNames.includes("image")||!["corners","sharpness"].every(n=>next.outputNames.includes(n))){await next.release();throw Error("Contrato ONNX incompatible")}
  session=next;return session;
 })().catch(e=>{loading=null;throw e});
 return loading;
}
async function infer(source){
 const model=await init(),c=document.createElement("canvas");c.width=c.height=384;
 const ctx=c.getContext("2d",{willReadFrequently:true});ctx.drawImage(source,0,0,384,384);
 const pixels=ctx.getImageData(0,0,384,384).data,n=384*384,data=new Float32Array(3*n),mean=[.485,.456,.406],sd=[.229,.224,.225];
 for(let i=0;i<n;i++)for(let k=0;k<3;k++)data[k*n+i]=(pixels[i*4+k]/255-mean[k])/sd[k];
 const result=await model.run({image:new globalThis.ort.Tensor("float32",data,[1,3,384,384])});
 const sharp=Number(result.sharpness.data[0]);return {points:decodeCorners(result.corners.data,sharp,source.width,source.height),sharpness:sharp,model:"Cornelius 2.12",sha256:HASH};
}
window.pregradeNeuralDetect=source=>{const task=queue.then(()=>infer(source));queue=task.catch(()=>{});return timeout(task,40000,"Tiempo de espera de IA agotado")};
})();