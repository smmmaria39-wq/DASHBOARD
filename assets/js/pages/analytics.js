// ===============================================
// File: assets/js/pages/analytics.js
// Purpose: Render the analytics summary and any aggregate
//          fields actually returned by the backend.
// Existing HTML IDs and page hooks are preserved.
// ===============================================
import { analytics } from "../api/analytics.js";

import { lineChart } from "../components/charts.js";

import {
    $,
    node,
    clear,
    fmtMoney,
    fmtNum,
    toast,
    list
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

function renderMetrics(data) {
    const host = $("#metrics");

    if (!host) return;

    clear(host);

    const summary = data.summary || data;

    const items = [
        [
            "Completed simulations",
            fmtNum(
                summary.totalTrades ??
                summary.completedTrades ??
                0,
                0
            )
        ],
        [
            "Win rate",
            summary.winRate == null
                ? "—"
                : `${fmtNum(summary.winRate, 1)}%`
        ],
        [
            "Net simulated P&L",
            fmtMoney(
                summary.netPnl ?? summary.realizedPnl,
                summary.currency || "USD"
            )
        ],
        [
            "Max drawdown",
            summary.maxDrawdownPercent == null
                ? "—"
                : `${fmtNum(summary.maxDrawdownPercent, 2)}%`
        ]
    ];

    items.forEach(([label, value]) => {
        const card = node("article", "", "metric");

        card.append(
            node("span", label),
            node("strong", value)
        );

        host.append(card);
    });
}

function renderBreakdown(data) {
    const host = $("#breakdown");

    if (!host) return;

    clear(host);

    const rows = list(
        data.bySymbol ||
        data.symbolBreakdown ||
        []
    );

    if (!rows.length) {
        host.append(
            node(
                "p",
                "No instrument breakdown is available.",
                "empty"
            )
        );

        return;
    }

    rows.forEach(item => {
        const row = node("div", "", "status-row");

        const winRate = item.winRate == null
            ? "—"
            : `${fmtNum(item.winRate, 1)}% win rate`;

        row.append(
            node("span", item.symbol || "Unknown"),
            node("strong", winRate)
        );

        host.append(row);
    });
}

export async function init() {
    const symbol = $("#symbol");
    const period = $("#period");
    const refresh = $("#refresh");

    if (!symbol || !period || !refresh) {
        throw new Error(
            "Analytics page is missing its filters or refresh button."
        );
    }

    const load = async () => {
        refresh.disabled = true;

        try {
            const query = [
                `symbol=${encodeURIComponent(symbol.value)}`,
                `period=${encodeURIComponent(period.value)}`
            ].join("&");

            const response = await analytics(`?${query}`);

            const data = normalize(response);

            renderMetrics(data);

            lineChart(
                $("#chart"),
                data.equityCurve ||
                data.series ||
                []
            );

            renderBreakdown(data);

        } catch (error) {
            console.error(
                "Analytics request failed:",
                error
            );

            toast(
                error.message || "Unable to load analytics.",
                "error"
            );

        } finally {
            refresh.disabled = false;
        }
    };

    refresh.addEventListener("click", load);
    symbol.addEventListener("change", load);
    period.addEventListener("change", load);

    await load();
}
