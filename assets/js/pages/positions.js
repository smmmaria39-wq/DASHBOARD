import { positions } from "../api/positions.js";

import {
 $,
 node,
 clear,
 list,
 fmtMoney,
 fmtDate,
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
 return list(
  data.items ??
  data.positions ??
  data.trades ??
  data
 );
}

function isOpen(row) {
 return [
  "open",
  "active",
  "running"
 ].includes(
  String(row.status || "").toLowerCase()
 );
}

function renderTable(host, rows, emptyMessage) {
 if (!host) return;
 
 clear(host);
 
 if (!rows.length) {
  host.append(
   node("p", emptyMessage, "empty")
  );
  
  return;
 }
 
 const table = node("table");
 const head = node("thead");
 const heading = node("tr");
 
 [
  "Symbol",
  "Direction",
  "Virtual size",
  "Entry",
  "Exit",
  "P&L",
  "Status",
  "Opened"
 ].forEach(label => {
  heading.append(node("th", label));
 });
 
 head.append(heading);
 table.append(head);
 
 const body = node("tbody");
 
 rows.forEach(row => {
  const tr = node("tr");
  
  const values = [
   row.symbol,
   row.direction || row.type,
   row.size ?? row.volume,
   row.entryPrice,
   row.exitPrice ?? "—",
   fmtMoney(
    row.pnl ?? row.profit,
    row.currency || "USD"
   ),
   row.status,
   fmtDate(
    row.openedAt ||
    row.createdAt ||
    row.timestamp
   )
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

function renderMetrics(rows, open, closed) {
 const host = $("#metrics");
 
 if (!host) return;
 
 clear(host);
 
 [
  ["All positions", rows.length],
  ["Open virtual positions", open.length],
  ["Closed/history records", closed.length]
 ].forEach(([label, value]) => {
  const card = node("article", "", "metric");
  
  card.append(
   node("span", label),
   node("strong", String(value))
  );
  
  host.append(card);
 });
}

export async function init() {
 const refresh = $("#refresh");
 
 if (!refresh) {
  throw new Error(
   "Positions refresh button is missing."
  );
 }
 
 const load = async () => {
  refresh.disabled = true;
  
  try {
   const response = await positions();
   const data = normalize(response);
   
   const rows = getRows(data);
   
   const open = rows.filter(isOpen);
   const closed = rows.filter(row => !isOpen(row));
   
   renderMetrics(rows, open, closed);
   
   renderTable(
    $("#open"),
    open,
    "There are no open virtual positions."
   );
   
   renderTable(
    $("#closed"),
    closed,
    "There is no position history available."
   );
   
  } catch (error) {
   console.error(
    "Positions request failed:",
    error
   );
   
   toast(
    error.message || "Unable to load positions.",
    "error"
   );
   
  } finally {
   refresh.disabled = false;
  }
 };
 
 refresh.addEventListener("click", load);
 
 await load();
}