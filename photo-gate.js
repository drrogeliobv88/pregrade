"use strict";
(function(){
function classifyPixels(d,w,h){
 const components=[];
 for(const threshold of [48,72,96]){
  const mask=new Uint8Array(w*h),queue=new Int32Array(w*h);
  for(let i=0;i<mask.length;i++){let k=i*4;mask[i]=(.299*d[k]+.587*d[k+1]+.114*d[k+2])>threshold?1:0}
  let list=[];
  for(let i=0;i<mask.length;i++){
   if(!mask[i])continue;let head=0,tail=1,x0=w,y0=h,x1=0,y1=0;queue[0]=i;mask[i]=0;
   while(head<tail){const z=queue[head++],x=z%w,y=(z/w)|0;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    if(x>0&&mask[z-1]){mask[z-1]=0;queue[tail++]=z-1}if(x<w-1&&mask[z+1]){mask[z+1]=0;queue[tail++]=z+1}if(y>0&&mask[z-w]){mask[z-w]=0;queue[tail++]=z-w}if(y<h-1&&mask[z+w]){mask[z+w]=0;queue[tail++]=z+w}
   }
   const bw=x1-x0+1,bh=y1-y0+1,ar=bw/bh;if(x0<3||y0<3||x1>=w-3||y1>=h-3||bw*bh<w*h*.065||tail/(bw*bh)<.53||!((ar>.55&&ar<.9)||(ar>1.12&&ar<1.82)))continue;
   list.push({x0,y0,x1,y1});
  }
  components.push(list);
 }
 const multiVotes=components.filter(list=>list.some((a,i)=>list.slice(i+1).some(b=>a.x1+3<b.x0||b.x1+3<a.x0||a.y1+3<b.y0||b.y1+3<a.y0))).length;
 let redRows=0;
 for(let y=Math.round(h*.04);y<Math.round(h*.24);y++){
  let red=0;for(let x=Math.round(w*.12);x<Math.round(w*.88);x++){const i=(y*w+x)*4,r=d[i],g=d[i+1],b=d[i+2];if(r>105&&r-g>38&&r-b>25)red++}
  if(red>w*.35)redRows++;
 }
 const possibleLabel=redRows>=Math.max(2,h*.008);
 return {suggestion:multiVotes>=2?'multiple_cards':possibleLabel?'slabbed_card':'unknown',multiVotes,possibleLabel};
}
function photoPolicy(type){switch(type){case 'single_raw_card':return {measure:true,condition:true,route:'pregrade'};case 'single_sleeved_card':return {measure:true,condition:false,route:'limited'};case 'slabbed_card':return {measure:false,condition:false,route:'slab'};case 'screenshot_or_reference':return {measure:false,condition:false,route:'identity'};case 'multiple_cards':case 'invalid_photo':return {measure:false,condition:false,route:'reject'};default:return {measure:false,condition:false,route:'review'}}}
window.pregradePhotoGate={policy:photoPolicy,scan(source){const c=document.createElement("canvas"),scale=Math.min(1,360/Math.max(source.width,source.height));c.width=Math.max(1,Math.round(source.width*scale));c.height=Math.max(1,Math.round(source.height*scale));const g=c.getContext("2d",{willReadFrequently:true});g.drawImage(source,0,0,c.width,c.height);return classifyPixels(g.getImageData(0,0,c.width,c.height).data,c.width,c.height)}};
})();