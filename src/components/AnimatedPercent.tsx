import { useEffect, useRef, useState } from "react";
export default function AnimatedPercent({value}: {value: number}) {
 const [shown,setShown] = useState(value); const previous = useRef(value);
 useEffect(() => { if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { previous.current=value;setShown(value);return; }
 const from=previous.current; let frame=0; const start=performance.now();
 const tick=(now:number)=>{const t=Math.min(1,(now-start)/500); const next=Math.round(from+(value-from)*(1-Math.pow(1-t,3))); previous.current=next;setShown(next);if(t<1)frame=requestAnimationFrame(tick);};frame=requestAnimationFrame(tick);return ()=>cancelAnimationFrame(frame); },[value]);
 return <span className={value===100?"dn-percent-complete":""}><span className="dn-sr-only">{value}%</span><span aria-hidden="true">{shown}%{value===100 && <span className="dn-complete-star"> ✦</span>}</span></span>;
}
