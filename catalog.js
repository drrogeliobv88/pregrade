"use strict";
(function(){
function normalize(value){return String(value||"").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim()}
function normalizeNumber(value){return String(value||"").toUpperCase().trim().split("/")[0].replace(/\s/g,"").replace(/^0+(?=\d)/,"")}
function parseCardNumber(text){const hits=[...String(text).matchAll(/\b([A-Z]{0,4}\s*\d{1,4})\s*\/\s*(?:[A-Z]{0,4}\s*)?\d{1,4}\b/gi)];return hits.length?normalizeNumber(hits[0][1]):""}
function rankCards(cards,query,number,ocr){
 const q=normalize(query),n=normalizeNumber(number);
 if(!q&&!n)return [];
 const scored=[];
 for(const card of cards){
  const name=normalize(card.name),num=normalizeNumber(card.localId);
  if(!name||n&&num!==n)continue;
  let score=n?40:0;
  if(q){
   if(name===q)score+=100;
   else if(ocr&&(" "+q+" ").includes(" "+name+" "))score+=60+Math.min(25,name.length);
   else if(!ocr&&name.includes(q))score+=50;
   else if(!ocr)continue;
   else if(!n)continue;
  }
  scored.push({card,score});
 }
 return scored.sort((a,b)=>b.score-a.score||String(a.card.id).localeCompare(String(b.card.id))).map(x=>x.card);
}
const $=id=>document.getElementById(id);
const catalogCache=new Map();
let selected=null, request=0, busy=false, ocrScript=null;
const status=t=>$("catalogStatus").textContent=t;
const api="https://api.tcgdex.net/v2/";
const variantNames={normal:"Normal",reverse:"Reverse holo",holo:"Holo",firstEdition:"Primera edición",wPromo:"Promocional"};
async function getJSON(url){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
 try{const r=await fetch(url,{signal:controller.signal});if(!r.ok)throw Error("Catálogo HTTP "+r.status);return await r.json()}finally{clearTimeout(timer)}
}
async function catalog(lang){
 if(!catalogCache.has(lang)){
  const promise=getJSON(api+lang+"/cards").then(data=>{if(!Array.isArray(data)||!data.length)throw Error("Catálogo vacío");return data}).catch(e=>{catalogCache.delete(lang);throw e});
  catalogCache.set(lang,promise);
 }return catalogCache.get(lang);
}
function clearSelection(){selected=null;$("cardDetails").replaceChildren();$("variant").replaceChildren(new Option("Sin confirmar",""))}
function clearResults(){request++;clearSelection();$("catalogResults").replaceChildren()}
function imgURL(raw){try{const u=new URL(raw);if(u.protocol==="https:"&&u.hostname==="assets.tcgdex.net")return u.href+"/low.webp"}catch{}return ""}
function el(tag,value){let n=document.createElement(tag);if(value!==undefined)n.textContent=value;return n}
function variantOptions(d){
 if(Array.isArray(d.variants_detailed)&&d.variants_detailed.length){
  return d.variants_detailed.filter(v=>v.variantId).map(v=>({id:String(v.variantId),label:[variantNames[v.type]||v.type,v.subtype,v.foil,Array.isArray(v.stamp)?v.stamp.join(", "):""].filter(Boolean).join(" · ")||"Variante sin descripción"}));
 }
 return Object.entries(variantNames).filter(([key])=>d.variants?.[key]===true).map(([id,label])=>({id,label}));
}
async function choose(card,lang,token){
 if(busy||token!==request)return;
 const current=++request;clearSelection();status("Consultando edición y variantes…");
 try{
  const d=await getJSON(api+lang+"/cards/"+encodeURIComponent(card.id));
  if(current!==request)return;
  if(!d.id||!d.name||!d.set?.name)throw Error("Ficha incompleta");
  const count=d.set.cardCount?.official;
  const number=String(d.localId||card.localId||"")+(count?"/"+count:"");
  selected={id:d.id,language:lang,name:d.name,setId:d.set.id,setName:d.set.name,number,rarity:d.rarity||null};
  $("name").value=d.name;$("set").value=d.set.name+" · "+number;
  const details=$("cardDetails");details.replaceChildren(el("strong",d.name),el("p",d.set.name+" · "+number+" · Rareza: "+(d.rarity||"No disponible")));
  let src=imgURL(d.image||card.image);selected.referenceURL=src||null;if(src){const img=el("img");img.src=src;img.alt="Referencia de catálogo";img.loading="lazy";img.className="reference-card";img.onerror=()=>img.remove();details.append(img)}
  const variants=$("variant");variants.replaceChildren(new Option("Sin confirmar",""));
  for(const v of variantOptions(d))variants.append(new Option(v.label,v.id));
  $("catalogResults").replaceChildren();status("Ficha seleccionada. Confirma que coincide con tu carta y elige la variante si la conoces.");
 }catch(e){if(current===request)status("No se pudo obtener la ficha. Vuelve a buscar o escribe los datos manualmente.")}
}
async function search(query,number,ocr=false){
 const lang=$("catalogLanguage").value,token=++request;clearSelection();$("catalogResults").replaceChildren();
 if(!normalize(query)&&!normalizeNumber(number)){status("Escribe un nombre o número de carta.");return}
 status("Consultando catálogo de Pokémon…");
 try{
  const data=await catalog(lang);if(token!==request)return;
  const matches=rankCards(data,query,number,ocr);
  status(matches.length?matches.length+" coincidencias. Selecciona la carta exacta."+(matches.length>30?" Se muestran las primeras 30; afina el nombre o número.":""):"No hubo coincidencias. Corrige nombre, número o idioma.");
  for(const card of matches.slice(0,30)){
   const b=el("button");b.type="button";b.className="catalog-card";
   let src=imgURL(card.image);if(src){let img=el("img");img.src=src;img.alt="";img.loading="lazy";img.onerror=()=>img.remove();b.append(img)}
   b.append(el("strong",card.name),el("small",card.id+" · Nº "+card.localId));b.onclick=()=>choose(card,lang,token);$("catalogResults").append(b);
  }
 }catch(e){if(token===request)status("No se pudo consultar TCGdex. Comprueba tu conexión o continúa manualmente.")}
}
function loadOCR(){
 if(globalThis.Tesseract)return Promise.resolve(globalThis.Tesseract);
 if(!ocrScript)ocrScript=new Promise((resolve,reject)=>{
  const script=el("script");script.src="https://cdn.jsdelivr.net/npm/tesseract.js@6.0.1/dist/tesseract.min.js";
  script.onload=()=>globalThis.Tesseract?resolve(globalThis.Tesseract):reject(Error("OCR no disponible"));
  script.onerror=()=>{script.remove();reject(Error("No se pudo descargar OCR"))};document.head.append(script);
 }).catch(e=>{ocrScript=null;throw e});
 return ocrScript;
}
function crop(source,x,y,w,h){
 const c=el("canvas");c.width=Math.round(w*1.7);c.height=Math.round(h*1.7);c.getContext("2d").drawImage(source,x,y,w,h,0,0,c.width,c.height);return c;
}
async function recognize(){
 const source=window.pregradeFrontImage?.();
 if(!source){status("Carga el anverso y detecta o marca las cuatro esquinas primero.");return}
 if(busy)return;busy=true;clearResults();const token=request;$("ocrCard").disabled=true;$("searchCard").disabled=true;
 let worker,lang=$("catalogLanguage").value;
 try{
  status("Preparando reconocimiento local; la primera descarga puede ser grande…");
  const T=await loadOCR();
  worker=await T.createWorker(lang==="en"?"eng":"spa",1,{logger:m=>{if(token===request&&m.status==="recognizing text")status("Leyendo carta: "+Math.round(m.progress*100)+"%")}});
  const w=source.width,h=source.height;
  const top=await worker.recognize(crop(source,0,0,w,Math.round(h*.22)));
  const bottom=await worker.recognize(crop(source,0,Math.round(h*.76),w,Math.round(h*.24)));
  if(token!==request)return;
  const title=top.data.text.trim(),number=parseCardNumber(bottom.data.text);
  $("ocrText").textContent="Texto superior: "+(title||"No detectado")+" | Número: "+(number||"No detectado");
  if(number)$("catalogNumber").value=number;
  $("catalogQuery").value=title.replace(/\n/g," ").trim().slice(0,160);
  if(!title&&!number){status("No se pudo leer texto. Prueba mejor iluminación o búsqueda manual.");return}
  await search(title,number,true);
 }catch(e){if(token===request)status("No se completó el OCR. Prueba la búsqueda manual o vuelve a intentarlo.")}
 finally{if(worker)try{await worker.terminate()}catch{}busy=false;$("ocrCard").disabled=false;$("searchCard").disabled=false}
}
$("searchCard").onclick=()=>search($("catalogQuery").value,$("catalogNumber").value);
$("ocrCard").onclick=recognize;
$("catalogLanguage").onchange=()=>{clearResults();$("ocrText").textContent="";status("Idioma actualizado. Realiza una búsqueda nueva.")};
for(const id of ["name","set"])$(id).addEventListener("input",()=>{clearResults();status("Datos editados manualmente; ficha de catálogo desvinculada.")});
window.pregradeCatalogSelection=()=>{const option=$("variant").selectedOptions[0];return selected?{...selected,variant:option?.value||null,variantLabel:option?.value?option.textContent:null}:null};
window.pregradeResolveVariant=async function(item){
 if(!item?.variant)return null;
 if(variantNames[item.variant])return variantNames[item.variant];
 if(!["en","es","es-mx"].includes(item.language)||!item.id)return null;
 const d=await getJSON(api+item.language+"/cards/"+encodeURIComponent(item.id));
 return variantOptions(d).find(v=>v.id===item.variant)?.label||null;
};
window.pregradeReferenceURL=()=>selected?.referenceURL||null;
window.pregradeCatalogReset=()=>{clearResults();$("ocrText").textContent="";status("Nueva foto: confirma nuevamente la identidad.")};
})();