import { overview } from "../api/dashboard.js";
import { api } from "../api/client.js";

import {
    $,
    node,
    clear,
    fmtMoney,
    fmtNum,
    fmtDate,
    toast
} from "../utils/dom.js";

import { renderStatus } from "../components/status.js";
import { renderEvents } from "../components/notifications.js";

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

    const metrics = data.metrics || data.summary || {};

    const items = [
        [
            "Connector",
            data.connector?.status ||
            data.connectorStatus ||
            "Unknown"
        ],
        [
            "Backend",
            data.system?.status ||
            data.status ||
            "Unknown"
        ],
        [
            "Candidates",
            fmtNum(
                metrics.candidates ??
                data.candidateCount ??
                0,
                0
            )
        ],
        [
            "Open virtual positions",
            fmtNum(
                metrics.openPositions ??
                data.openPositions ??
                0,
                0
            )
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

function renderAccount(account) {
    const host = $("#account");

    if (!host) return;

    clear(host);

    const currency = account.currency || "USD";

    const items = [
        ["Balance", fmtMoney(account.balance, currency)],
        ["Equity", fmtMoney(account.equity, currency)],
        ["Realized P&L", fmtMoney(account.realizedPnl, currency)],
        ["Unrealized P&L", fmtMoney(account.unrealizedPnl, currency)]
    ];

    items.forEach(([label, value]) => {
        const item = node("div");

        item.append(
            node("span", label),
            node("strong", value)
        );

        host.append(item);
    });
}

function renderOverview(data) {
    renderMetrics(data);

    renderStatus(
        $("#system-status"),
        [
            [
                "Backend",
                data.system?.status || data.status || "Unknown"
            ],
            [
                "Connector",
                data.connector?.status ||
                data.connectorStatus ||
                "Unknown"
            ],
            [
                "Mode",
                data.mode || "PAPER"
            ],
            [
                "Last analysis",
                fmtDate(
                    data.lastAnalysisAt ||
                    data.system?.lastAnalysisAt
                )
            ]
        ]
    );

    renderEvents(
        $("#activity"),
        (
            data.recentActivity ||
            data.notifications ||
            []
        ).slice(0, 6)
    );
}

export async function init() {
    const [overviewResult, accountResult] =
        await Promise.allSettled([
            overview(),
            api.get("/account")
        ]);

    let overviewData = {};
    let accountData = {};

    if (overviewResult.status === "fulfilled") {
        overviewData = normalize(overviewResult.value);
        renderOverview(overviewData);
    } else {
        console.error(
            "Dashboard overview request failed:",
            overviewResult.reason
        );

        toast(
            `Dashboard overview: ${overviewResult.reason.message}`,
            "error"
        );
    }

    if (accountResult.status === "fulfilled") {
        accountData = normalize(accountResult.value);

        renderAccount(
            accountData.account || accountData
        );
    } else {
        console.error(
            "Virtual account request failed:",
            accountResult.reason
        );

        const host = $("#account");

        if (host) {
            clear(host);
            host.append(
                node(
                    "p",
                    accountResult.reason.message,
                    "empty"
                )
            );
        }

        toast(
            `Virtual account: ${accountResult.reason.message}`,
            "error"
        );
    }
}