function area(p){return p.reduce((a,v,i)=>a+v.x*p[(i+1)%p.length].y-v.y*p[(i+1)%p.length].x,0)/2}
function cross(a,b,p){return (b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x)}
function valid(p){return p.length===4&&p.every((q,i)=>Number.isFinite(q.x+q.y)&&q.x>=0&&q.y>=0&&q.x<=1&&q.y<=1&&cross(q,p[(i+1)%4],p[(i+2)%4])>1e-6)&&area(p)>.015}
function iou(a,b){
 if(!valid(a)||!valid(b))return null;let p=a.slice();
 for(let i=0;i<4;i++){const u=b[i],v=b[(i+1)%4],out=[];if(!p.length)return 0;for(let j=0;j<p.length;j++){const x=p[j],y=p[(j+1)%p.length],cx=cross(u,v,x),cy=cross(u,v,y);if(cx>=0)out.push(x);if((cx>=0)!==(cy>=0)){const t=cx/(cx-cy);out.push({x:x.x+t*(y.x-x.x),y:x.y+t*(y.y-x.y)})}}p=out}
 const inter=Math.abs(area(p));return Math.max(0,Math.min(1,inter/(area(a)+area(b)-inter)));
}
function cornerError(a,b){if(!valid(a)||!valid(b))return null;return Math.min(...[0,1,2,3].map(k=>a.reduce((sum,p,i)=>sum+Math.hypot(p.x-b[(i+k)%4].x,p.y-b[(i+k)%4].y),0)/4/Math.SQRT2))}
function interpret(corners,sharp){const pts=Array.from({length:4},(_,i)=>({x:Number(corners[2*i]),y:Number(corners[2*i+1])}));if(!Number.isFinite(sharp)||sharp<=.02)return {points:null,reason:"Nitidez de predicción insuficiente",sharpness:sharp};if(!valid(pts))return {points:null,reason:"Geometría inválida",sharpness:sharp};if(pts.some(p=>Math.min(p.x,p.y,1-p.x,1-p.y)<.006))return {points:null,reason:"Contorno demasiado próximo al límite",sharpness:sharp};return {points:pts,sharpness:sharp}}
const $=id=>document.getElementById(id), canvas=$("preview"), ctx=canvas.getContext("2d");
let files=[],pos=0,source=null,session=null,modelInfo=null,busy=false,loadToken=0,ortPromise=null;
function current(){return files[pos]}
function message(s){$("status").textContent=s}
function setBusy(v){busy=v;for(const id of ["remote","model","photos","prev","next","kind","raw","undo","reset","run","batch","save"])$(id).disabled=v}
function format(x){return x===null||x===undefined?"—":(x*100).toFixed(1)+"%"}
function draw(){
 if(!source)return;canvas.width=source.width;canvas.height=source.height;ctx.drawImage(source,0,0);
 const r=current();for(const [points,color] of [[r.truth,"#68d9b5"],[r.base?.points,"#73b9ff"],[r.ai?.points,"#f5a65b"]]){
  if(!points?.length)continue;ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=Math.max(2,canvas.width/180);ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x*canvas.width,p.y*canvas.height):ctx.moveTo(p.x*canvas.width,p.y*canvas.height));if(points.length===4)ctx.closePath();ctx.stroke();points.forEach(p=>{ctx.beginPath();ctx.arc(p.x*canvas.width,p.y*canvas.height,Math.max(3,canvas.width/120),0,Math.PI*2);ctx.fill()});
 }
}
function metric(r,k){const p=r[k]?.points;if(r.kind!=="single"||!valid(r.truth)||!p)return {iou:null,cornerError:null};return {iou:iou(p,r.truth),cornerError:cornerError(p,r.truth)}}
function render(){
 const r=current();if(!r){$("position").textContent="Sin fotografías";$("results").textContent="";return}
 $("position").textContent=(pos+1)+" / "+files.length+" · "+r.file.name;$("kind").value=r.kind;$("raw").checked=r.raw;
 const lines=["Referencia: "+r.truth.length+"/4"+(r.truth.length===4&&!valid(r.truth)?" (orden o forma inválidos)":"")];
 for(const [key,label] of [["base","PreGrade 0.3.5"],["ai","Cornelius"]]){const p=r[key];if(!p){lines.push(label+": sin ejecutar");continue}const m=metric(r,key);lines.push(label+": "+(p.points?"Contorno propuesto":p.reason||"Rechazado")+(p.sharpness!==undefined?" · sharpness "+p.sharpness.toFixed(4):"")+" · IoU "+format(m.iou)+" · Error esquinas "+format(m.cornerError))}
 $("results").textContent=lines.join("\n");
 $("summary").textContent=["base","ai"].map(k=>{
 const eligible=files.filter(r=>r.kind==="single"&&valid(r.truth)&&r[k]),neg=files.filter(r=>["none","multi","cropped"].includes(r.kind)&&r[k]);
 const mean=eligible.length?eligible.reduce((sum,r)=>sum+(metric(r,k).iou??0),0)/eligible.length:null;
 return (k==="base"?"PreGrade":"Cornelius")+": IoU medio (rechazos=0) "+format(mean)+" · "+eligible.length+" referencias evaluadas · "+neg.filter(r=>r[k].points).length+"/"+neg.length+" aceptaciones en fotos no aptas";
 }).join(" | ");draw()
}
async function decode(file){
 const url=URL.createObjectURL(file);try{const img=new Image();img.src=url;await img.decode();const c=document.createElement("canvas"),scale=Math.min(1,1600/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));c.getContext("2d").drawImage(img,0,0,c.width,c.height);return c}finally{URL.revokeObjectURL(url)}
}
async function show(i){if(i<0||i>=files.length)return;const token=++loadToken;pos=i;source=null;try{const c=await decode(current().file);if(token!==loadToken)return;source=c;render()}catch{if(token===loadToken)message("No se pudo abrir la fotografía.")}}
$("photos").onchange=()=>{files=Array.from($("photos").files).map(file=>({file,kind:"unknown",raw:false,truth:[],base:null,ai:null}));if(files.length)show(0);else{loadToken++;source=null;ctx.clearRect(0,0,canvas.width,canvas.height);render()}};
$("prev").onclick=()=>show(pos-1);$("next").onclick=()=>show(pos+1);
$("kind").onchange=()=>{if(current()){current().kind=$("kind").value;render()}};
$("raw").onchange=()=>{if(current()){current().raw=$("raw").checked;current().base=null;render()}};
canvas.onclick=e=>{if(busy||!source||!current()||current().kind!=="single"||current().truth.length===4)return;const r=canvas.getBoundingClientRect(),z=Math.min(r.width/canvas.width,r.height/canvas.height),x=(e.clientX-r.left-(r.width-canvas.width*z)/2)/(canvas.width*z),y=(e.clientY-r.top-(r.height-canvas.height*z)/2)/(canvas.height*z);if(x<0||x>1||y<0||y>1)return;current().truth.push({x,y});render()};
$("undo").onclick=()=>{current()?.truth.pop();render()};$("reset").onclick=()=>{if(current()){current().truth=[];render()}};
async function runtime(){
 if(globalThis.ort)return globalThis.ort;
 if(!ortPromise)ortPromise=new Promise((resolve,reject)=>{const t=document.createElement("script");t.src="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/ort.min.js";t.onload=()=>globalThis.ort?resolve(globalThis.ort):reject(Error("ONNX Runtime no disponible"));t.onerror=()=>{t.remove();reject(Error("No se pudo descargar ONNX Runtime"))};document.head.append(t)}).catch(e=>{ortPromise=null;throw e});
 return ortPromise
}
async function loadModel(buffer){
 const ort=await runtime();ort.env.wasm.numThreads=1;ort.env.wasm.wasmPaths="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.22.0/dist/";
 const hash=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",buffer)),x=>x.toString(16).padStart(2,"0")).join("");
 const next=await ort.InferenceSession.create(new Uint8Array(buffer),{executionProviders:["wasm"]});
 if(!next.inputNames.includes("image")||!["corners","sharpness"].every(n=>next.outputNames.includes(n))){await next.release();throw Error("Modelo incompatible con el contrato Cornelius")}
 if(session)await session.release();session=next;modelInfo={name:"Cornelius 2.12 (contrato compatible)",sha256:hash};files.forEach(r=>r.ai=null);$("modelStatus").textContent="Modelo cargado · SHA-256 "+hash.slice(0,12)+"…";render()
}
async function initModel(get){if(busy)return;setBusy(true);$("modelStatus").textContent="Cargando modelo y motor WASM…";try{await loadModel(await get())}catch(e){$("modelStatus").textContent="No se completó la carga: "+e.message+". Prueba la descarga manual."}finally{setBusy(false)}}
$("remote").onclick=()=>initModel(async()=>{const r=await fetch("https://huggingface.co/HanClinto/cornelius/resolve/main/cornelius-2.12.onnx",{signal:AbortSignal.timeout(90000)});if(!r.ok)throw Error("Descarga HTTP "+r.status);return r.arrayBuffer()});
$("model").onchange=()=>{const f=$("model").files[0];if(f)initModel(()=>f.arrayBuffer())};
async function infer(c){
 const a=document.createElement("canvas");a.width=a.height=384;const g=a.getContext("2d");g.drawImage(c,0,0,384,384);const p=g.getImageData(0,0,384,384).data,n=384*384,data=new Float32Array(3*n),mean=[.485,.456,.406],sd=[.229,.224,.225];
 for(let i=0;i<n;i++)for(let k=0;k<3;k++)data[k*n+i]=(p[i*4+k]/255-mean[k])/sd[k];
 const result=await session.run({image:new ort.Tensor("float32",data,[1,3,384,384])});return interpret(result.corners.data,Number(result.sharpness.data[0]))
}
async function analyze(r,c){
 try{const p=window.pregradeBaseline(c,r.raw).map(q=>({x:q.x/c.width,y:q.y/c.height}));r.base=valid(p)?{points:p}:{points:null,reason:"Geometría inválida"}}catch(e){r.base={points:null,reason:e.message}}
 if(session)try{r.ai=await infer(c)}catch(e){r.ai={points:null,reason:e.message}}
}
async function run(all){if(busy||!files.length)return;setBusy(true);try{const target=all?files:[current()];for(let i=0;i<target.length;i++){message("Analizando "+(i+1)+"/"+target.length+"…");const r=target[i];try{await analyze(r,await decode(r.file))}catch(e){r.base={points:null,reason:e.message};if(session)r.ai={points:null,reason:e.message}}}render();message("Análisis terminado. "+(!session?"Solo detector clásico: carga Cornelius para comparar.":"Revisa los contornos y exporta los resultados."))}finally{setBusy(false)}}
$("run").onclick=()=>run(false);$("batch").onclick=()=>run(true);
$("save").onclick=()=>{const data={version:"0.4-lab",model:modelInfo,baseline:"0.3.5",records:files.map(r=>({filename:r.file.name,kind:r.kind,raw:r.raw,truth:r.truth,base:r.base,ai:r.ai,metrics:{base:metric(r,"base"),ai:metric(r,"ai")}}))};const u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=u;a.download="pregrade-lab.json";a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)};
