import { candidates } from "../api/candidates.js";

import {
 $,
 node,
 clear,
 list,
 fmtDate,
 fmtNum,
 toast
} from "../utils/dom.js";

function normalize(data) {
 let result = data;
 
 for (let i = 0; i < 2; i++) {
  if (
   result &&
   typeof result === "object" &&
   result.data &&
   !Array.isArray(result.data)
  ) {
   result = result.data;
  } else {
   break;
  }
 }
 
 return result || {};
}

function getRows(data) {
 const source =
  data.items ??
  data.decisions ??
  data.results ??
  data;
 
 return list(source);
}

function direction(row, timeframe) {
 return (
  row[`${timeframe.toLowerCase()}Direction`] ||
  row.timeframes?.[timeframe]?.direction ||
  row.timeframeResults?.[timeframe]?.direction ||
  "—"
 );
}

function agreement(row) {
 const value =
  row.agreement ??
  row.timeframeAgreement ??
  row.confirmed;
 
 if (value === true) return "Confirmed";
 if (value === false) return "Not confirmed";
 
 return value ?? "—";
}

function render(rows) {
 const host = $("#table");
 
 if (!host) return;
 
 clear(host);
 
 if (!rows.length) {
  host.append(
   node(
    "p",
    "No analysis decisions found.",
    "empty"
   )
  );
  
  return;
 }
 
 const table = node("table");
 const head = node("thead");
 const heading = node("tr");
 
 [
  "Time",
  "Symbol",
  "Outcome",
  "M5",
  "M15",
  "Agreement",
  "Confidence",
  "Reason"
 ].forEach(label => {
  heading.append(node("th", label));
 });
 
 head.append(heading);
 table.append(head);
 
 const body = node("tbody");
 
 rows.forEach(row => {
  const tr = node("tr");
  
  const values = [
   fmtDate(row.createdAt || row.timestamp),
   row.symbol || "—",
   row.outcome || row.status || "—",
   direction(row, "M5"),
   direction(row, "M15"),
   agreement(row),
   row.confidence == null ?
   "—" :
   fmtNum(row.confidence, 1),
   row.reason ||
   row.rejectionReason ||
   row.summary ||
   "—"
  ];
  
  values.forEach(value => {
   tr.append(
    node("td", String(value ?? "—"))
   );
  });
  
  body.append(tr);
 });
 
 table.append(body);
 
 host.className = "table-wrap";
 host.append(table);
}

export async function init() {
 const symbol = $("#symbol");
 const refresh = $("#refresh");
 
 if (!symbol || !refresh) {
  throw new Error(
   "Candidates page is missing its filter or refresh control."
  );
 }
 
 const load = async () => {
  refresh.disabled = true;
  
  try {
   const selectedSymbol = symbol.value;
   
   const query = selectedSymbol === "all" ?
    "" :
    `?symbol=${encodeURIComponent(selectedSymbol)}`;
   
   const response = await candidates(query);
   
   const data = normalize(response);
   
   render(getRows(data));
   
  } catch (error) {
   console.error(
    "Candidates request failed:",
    error
   );
   
   toast(
    error.message || "Unable to load candidates.",
    "error"
   );
   
  } finally {
   refresh.disabled = false;
  }
 };
 
 refresh.addEventListener("click", load);
 symbol.addEventListener("change", load);
 
 await load();
}