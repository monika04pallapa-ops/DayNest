import { useEffect, useState } from "react";
const KEY = "daynest.visual-effects";
export default function VisualEffects() {
 const [enabled,setEnabled]=useState(()=>{try{return localStorage.getItem(KEY)==="on";}catch{return false;}});
 useEffect(()=>{if(!enabled)return;const media=window.matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)");let last=0;const nodes=new Set<HTMLElement>();
 const emit=(x:number,y:number,symbol:string)=>{if(!media.matches||nodes.size>=18)return;const el=document.createElement("span");el.className="dn-pointer-particle";el.textContent=symbol;el.setAttribute("aria-hidden","true");el.style.left=`${x}px`;el.style.top=`${y}px`;document.body.appendChild(el);nodes.add(el);el.addEventListener("animationend",()=>{nodes.delete(el);el.remove();},{once:true});};
 const move=(e:PointerEvent)=>{if(e.pointerType!=="mouse"||performance.now()-last<110)return;last=performance.now();emit(e.clientX,e.clientY,"✦");};
 const click=(e:MouseEvent)=>{if(e.detail===0||!(e.target instanceof Element)||!e.target.closest("button.dn-btn-primary:not(:disabled)"))return;emit(e.clientX,e.clientY,"♡");};
 const clear=()=>{nodes.forEach(n=>n.remove());nodes.clear();};window.addEventListener("pointermove",move,{passive:true});window.addEventListener("click",click);media.addEventListener("change",clear);return()=>{window.removeEventListener("pointermove",move);window.removeEventListener("click",click);media.removeEventListener("change",clear);clear();};},[enabled]);
 return <button type="button" className="dn-effects-toggle" aria-pressed={enabled} title="Optional desktop cursor sparkles" onClick={()=>{const next=!enabled;setEnabled(next);try{localStorage.setItem(KEY,next?"on":"off");}catch{/* local preference only */}}}>✦ Effects {enabled?"on":"off"}</button>;
}
