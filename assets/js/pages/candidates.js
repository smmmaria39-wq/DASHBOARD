// ===============================================
// File: assets/js/pages/candidates.js
// Purpose: Display persisted decision records from
//          GET /api/v1/decisions.
// Existing HTML IDs and page hooks are preserved.
// ===============================================

import { candidates } from "../api/candidates.js";
import { $, node, clear, list, fmtDate, fmtNum, toast } from "../utils/dom.js";

function normalize(data) {
    let result = data;
    let depth = 0;
    while (result && typeof result === "object" && !Array.isArray(result) && result.data && typeof result.data === "object" && depth < 3) {
        result = result.data;
        depth++;
    }
    return result || {};
}

function getRows(data) {
    if (Array.isArray(data)) return data;
    return list(data.items ?? data.decisions ?? data.results ?? data.records ?? []);
}

function timeframeDirection(row, timeframe) {
    const key = timeframe.toLowerCase();
    const value = row[`${key}Direction`] ??
        row[`${timeframe}Direction`] ??
        row.timeframes?.[timeframe]?.direction ??
        row.timeframeResults?.[timeframe]?.direction ??
        row.analysis?.[timeframe]?.direction ??
        row[timeframe]?.direction;
    return value ?? "—";
}

function confidenceValue(value) {
    if (value === undefined || value === null || value === "") return "—";
    const number = Number(value);
    if (!Number.isFinite(number)) return String(value);
    return `${fmtNum(number > 0 && number <= 1 ? number * 100 : number, 1)}%`;
}

function render(rows) {
    const host = $("#table");
    if (!host) return;
    clear(host);

    if (!rows.length) {
        host.append(node("p", "No decision records have been saved for this selection yet. Market candles arriving in MT5 do not automatically mean a strategy decision has been generated.", "empty"));
        return;
    }

    const table = node("table");
    const head = node("thead");
    const heading = node("tr");
    ["Recorded", "Symbol", "Decision", "M5", "M15", "Active", "Confidence", "Reason"].forEach(label => heading.append(node("th", label)));
    head.append(heading);
    table.append(head);

    const body = node("tbody");
    rows.forEach(row => {
        const tr = node("tr");
        const status = row.status || row.outcome || row.decision || "—";
        const active = row.active === true ? "Yes" : row.active === false ? "No" : "—";
        const values = [
            fmtDate(row.recordedAt || row.createdAt || row.timestamp),
            row.symbol || "—",
            status,
            timeframeDirection(row, "M5"),
            timeframeDirection(row, "M15"),
            active,
            confidenceValue(row.confidence ?? row.confidenceScore),
            row.reason || row.rejectionReason || row.summary || row.explanation || "—"
        ];
        values.forEach(value => tr.append(node("td", String(value ?? "—"))));
        body.append(tr);
    });

    table.append(body);
    host.className = "table-wrap";
    host.append(table);
}

export async function init() {
    const symbol = $("#symbol");
    const refresh = $("#refresh");
    if (!symbol || !refresh) throw new Error("Candidates page is missing its filter or refresh control.");

    const load = async () => {
        refresh.disabled = true;
        try {
            const selectedSymbol = symbol.value;
            const query = new URLSearchParams({ limit: "500" });
            if (selectedSymbol && selectedSymbol !== "all") query.set("symbol", selectedSymbol);
            const data = normalize(await candidates(`?${query.toString()}`));
            render(getRows(data));
        } catch (error) {
            console.error("Candidates request failed:", error);
            const host = $("#table");
            if (host) {
                clear(host);
                host.append(node("p", error.message || "Unable to load decisions.", "empty"));
            }
            toast(error.message || "Unable to load candidates.", "error");
        } finally {
            refresh.disabled = false;
        }
    };

    refresh.addEventListener("click", load);
    symbol.addEventListener("change", load);
    await load();
}
