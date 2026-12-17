import DayNestMascot from "./DayNestMascot";
export type EmptyKind = "cat" | "capybara" | "bunny" | "duck" | "reading";
export default function EmptyMascot({kind = "cat"}: {kind?: EmptyKind}) {
  if (kind === "cat" || kind === "capybara" || kind === "reading") return <span className={`dn-empty-art ${kind !== "reading" ? "dn-sleeping" : ""}`} aria-hidden="true"><DayNestMascot kind={kind === "capybara" ? "capybara" : "cat"} sparkles={false}/>{kind === "reading" ? <span className="dn-reading-book">▤</span> : <span className="dn-sleep-z">z Z</span>}</span>;
  return <svg className="dn-empty-svg" viewBox="0 0 120 112" aria-hidden="true" focusable="false">
    <ellipse cx="60" cy="99" rx="38" ry="5" fill="var(--accent)" opacity=".15"/>
    {kind === "bunny" ? <g stroke="#795b48" strokeWidth="2.4"><ellipse cx="43" cy="27" rx="10" ry="23" fill="#fff5e6" transform="rotate(-12 43 27)"/><ellipse cx="75" cy="27" rx="10" ry="23" fill="#fff5e6" transform="rotate(12 75 27)"/><ellipse cx="43" cy="25" rx="4" ry="15" fill="#f6b7c5" stroke="none"/><ellipse cx="75" cy="25" rx="4" ry="15" fill="#f6b7c5" stroke="none"/><ellipse cx="59" cy="65" rx="34" ry="31" fill="#fff5e6"/><circle cx="47" cy="56" r="2.5" fill="#795b48"/><circle cx="71" cy="56" r="2.5" fill="#795b48"/><path d="M55 64Q59 69 63 64" fill="none"/><rect x="45" y="73" width="35" height="23" rx="4" fill="var(--accent)"/><path d="M52 80H73M52 86H69" stroke="var(--accent-fg)"/></g> : <g stroke="#88683c" strokeWidth="2.4"><ellipse cx="65" cy="77" rx="37" ry="22" fill="#ffe3a0"/><circle cx="44" cy="46" r="24" fill="#fff0b7"/><path d="M23 48Q4 48 13 58L29 59" fill="#f5a34d"/><circle cx="37" cy="42" r="3" fill="#795b48"/><path d="M60 70Q86 61 88 77Q73 90 60 70" fill="#f8cf76"/><path d="M50 98H65M76 98H91" stroke="#e99b47" strokeWidth="5" strokeLinecap="round"/></g>}
    <path d="M98 19L101 26L108 29L101 32L98 39L95 32L88 29L95 26Z" fill="var(--accent)" opacity=".7"/>
  </svg>;
}
