export const $ = (s, root=document) => root.querySelector(s);
export const clear = node => node?.replaceChildren();
export function node(tag, text="", cls=""){const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=text;return n;}
export function toast(message,type="info"){const host=$("#toast-region");if(!host)return;const item=node("div",message,`toast ${type}`);host.append(item);setTimeout(()=>item.remove(),4000);}
export function list(v){return Array.isArray(v)?v:(v&&typeof v==="object"?Object.values(v):[]);}
export function fmtDate(v){const d=new Date(v);return v&&Number.isFinite(d.getTime())?d.toLocaleString():"—";}
export function fmtMoney(v,c="USD"){const n=Number(v);return Number.isFinite(n)?new Intl.NumberFormat(undefined,{style:"currency",currency:c,maximumFractionDigits:2}).format(n):"—";}
export function fmtNum(v,d=2){const n=Number(v);return Number.isFinite(n)?n.toFixed(d):"—";}
export function badge(v){const x=String(v??"unknown").toLowerCase();const cls=["online","connected","running","active","completed","closed"].includes(x)?"good":["paused","pending","paper","degraded"].includes(x)?"warn":["offline","error","stopped","failed","rejected"].includes(x)?"bad":"";return node("span",x.replaceAll("_"," "),`badge ${cls}`);}
