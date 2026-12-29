// ===============================================
// File: assets/js/pages/analytics.js
// Purpose: Render the analytics summary and any aggregate
//          fields actually returned by the backend.
// Existing HTML IDs and page hooks are preserved.
// ===============================================

import { analytics } from "../api/analytics.js";
import { lineChart } from "../components/charts.js";
import { $, node, clear, fmtMoney, fmtNum, toast, list } from "../utils/dom.js";

function normalize(data) {
    let result = data;
    let depth = 0;
    while (result && typeof result === "object" && !Array.isArray(result) && result.data && typeof result.data === "object" && depth < 3) {
        result = result.data;
        depth++;
    }
    return result || {};
}

function renderMetrics(data) {
    const host = $("#metrics");
    if (!host) return;
    clear(host);

    const summary = data.summary || {};
    const aggregate = data.aggregate || {};
    const source = Object.keys(summary).length ? summary : aggregate;
    const items = [
        ["Completed simulations", source.totalTrades ?? source.completedTrades ?? source.closedPositions ?? 0],
        ["Win rate", source.winRate == null ? "—" : `${fmtNum(source.winRate, 1)}%`],
        ["Net simulated P&L", fmtMoney(source.netPnl ?? source.realizedPnl ?? source.totalPnl, source.currency || "USD")],
        ["Max drawdown", source.maxDrawdownPercent == null ? "—" : `${fmtNum(source.maxDrawdownPercent, 2)}%`]
    ];

    items.forEach(([label, value]) => {
        const card = node("article", "", "metric");
        card.append(node("span", label), node("strong", String(value)));
        host.append(card);
    });
}

function renderBreakdown(data) {
    const host = $("#breakdown");
    if (!host) return;
    clear(host);

    const aggregate = data.aggregate || {};
    const rows = list(data.bySymbol || data.symbolBreakdown || aggregate.bySymbol || aggregate.symbolBreakdown || []);

    if (!rows.length) {
        host.append(node("p", "The current analytics API returns a performance summary and an optional period aggregate. An instrument breakdown will appear when the backend provides per-symbol aggregates.", "empty"));
        return;
    }

    rows.forEach(item => {
        const row = node("div", "", "status-row");
        const rate = item.winRate == null ? "—" : `${fmtNum(item.winRate, 1)}% win rate`;
        row.append(node("span", item.symbol || item.key || "Unknown"), node("strong", rate));
        host.append(row);
    });
}

export async function init() {
    const symbol = $("#symbol");
    const period = $("#period");
    const refresh = $("#refresh");
    if (!symbol || !period || !refresh) throw new Error("Analytics page is missing its filters or refresh button.");

    const load = async () => {
        refresh.disabled = true;
        try {
            const key = symbol.value === "all" ? "ALL" : symbol.value;
            const data = normalize(await analytics({ period: period.value, key }));
            renderMetrics(data);

            const aggregate = data.aggregate || {};
            const series = data.equityCurve || data.series || aggregate.equityCurve || aggregate.series || [];
            lineChart($("#chart"), list(series));
            renderBreakdown(data);
        } catch (error) {
            console.error("Analytics request failed:", error);
            const metrics = $("#metrics");
            const breakdown = $("#breakdown");
            if (metrics) {
                clear(metrics);
                metrics.append(node("p", error.message || "Unable to load analytics.", "empty"));
            }
            if (breakdown) {
                clear(breakdown);
                breakdown.append(node("p", "Analytics data could not be loaded.", "empty"));
            }
            toast(error.message || "Unable to load analytics.", "error");
        } finally {
            refresh.disabled = false;
        }
    };

    refresh.addEventListener("click", load);
    symbol.addEventListener("change", load);
    period.addEventListener("change", load);
    await load();
}
