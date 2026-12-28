import {fmtDate,fmtMoney,fmtNum} from "./dom.js";export {fmtDate,fmtMoney,fmtNum};export const fmtPercent=v=>Number.isFinite(Number(v))?`${Number(v).toFixed(2)}%`:"—";
